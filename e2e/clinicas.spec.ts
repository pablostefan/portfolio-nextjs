import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import content from '../content/clinicas.json';
import site from '../content/site.json';
import { dock, turnAngle } from '../components/clinicas/scene/dock';

// Nada de rede externa: o teste não depende de site de terceiros no ar.
test.beforeEach(async ({ page }) => {
  await page.route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
});

test.describe('clinicas', () => {
  test('abre sem erro, em português e com um título', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const response = await page.goto('/clinicas');
    expect(response?.status()).toBe(200);
    await expect(page).toHaveURL('/clinicas');
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
    await expect(page).toHaveTitle(content.meta.title);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText(content.chapters[0].title.join(' ').replaceAll('*', ''));
    expect(errors).toEqual([]);
  });

  test('a cena 3D inicia', async ({ page }) => {
    await page.goto('/clinicas');
    // Sem placa de vídeo, como no CI, a cena leva perto de 5 s para compilar.
    await expect(page.locator('canvas.stage')).toHaveAttribute('data-ready', '1', { timeout: 20_000 });
  });

  test('botões levam ao WhatsApp com a mensagem pronta', async ({ page }) => {
    await page.goto('/clinicas');
    const buttons = page.getByRole('link', { name: content.cta.label });
    await expect(buttons).toHaveCount(2);
    for (const button of await buttons.all()) {
      const url = new URL((await button.getAttribute('href')) ?? '');
      expect(url.origin + url.pathname).toBe(site.links.whatsapp);
      expect(url.searchParams.get('text')).toBe(content.cta.message);
      await expect(button).toHaveAttribute('rel', /noopener/);
    }
  });

  test('não tem formulário nem preço', async ({ page }) => {
    await page.goto('/clinicas');
    await expect(page.locator('form, input, textarea, select')).toHaveCount(0);
    await expect(page.locator('body')).not.toContainText(/R\$|grátis|gratuit|antes e depois/i);
  });

  test('links internos abrem', async ({ page, request }) => {
    await page.goto('/clinicas');
    const hrefs = await page.locator('a').evaluateAll((all) => all.map((a) => a.getAttribute('href') ?? ''));
    for (const href of hrefs) expect(href, 'link sem destino').toMatch(/^(#.+|\/|https:\/\/)/);
    for (const path of new Set(hrefs.filter((href) => href.startsWith('/')))) {
      expect((await request.get(path)).status(), path).toBe(200);
    }
  });

  test('todo depoimento tem autor com link do LinkedIn', async ({ page }) => {
    await page.goto('/clinicas');
    const quotes = page.locator('.cl .quotes figure');
    expect(await quotes.count()).toBeGreaterThan(0);
    for (const quote of await quotes.all()) {
      await expect(quote.locator('figcaption a')).toHaveAttribute('href', /^https:\/\/www\.linkedin\.com\//);
    }
  });

  test('acessibilidade (axe)', async ({ page }) => {
    await page.goto('/clinicas');
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
  });
});

test('mensagens da cena: planas em cada capítulo e sem salto no caminho', () => {
  for (const i of [0, 1, 2, 3]) {
    const at = (s: number) => dock({ s, i, changes: true, chapters: 5 });
    for (const s of [1, 2, 3, 4]) {
      const d = at(s);
      expect([d.gather, d.lift, Math.abs(turnAngle(d.turn))]).toEqual([1, 0, 0]);
    }
    for (let s = 0.005; s <= 4; s += 0.005) {
      const a = at(s - 0.005), b = at(s);
      expect(Math.abs(b.lift - a.lift)).toBeLessThan(0.05);
      expect(Math.abs(b.gather - a.gather)).toBeLessThan(0.05);
    }
  }
});

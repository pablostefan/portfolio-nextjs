import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import content from '../content/modelos.json';
import site from '../content/site.json';

const path = '/clinicas/modelos';
const siteOf = (id: string) => `${path}/${id}/site`;

// Nada de rede externa: o teste não depende de site de terceiros no ar.
test.beforeEach(async ({ page }) => {
  await page.route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
});

test.describe('catálogo de modelos', () => {
  test('abre sem erro, com um título e os cinco modelos', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    expect((await page.goto(path))?.status()).toBe(200);
    await expect(page).toHaveTitle(content.meta.title);
    await expect(page.locator('h1')).toHaveCount(1);
    for (const { id, name } of content.models) {
      await expect(page.getByRole('link', { name: `${content.open}: ${name}` })).toHaveAttribute('href', siteOf(id));
    }
    expect(errors).toEqual([]);
  });

  test('o botão leva ao WhatsApp e não há preço', async ({ page }) => {
    await page.goto(path);
    const url = new URL((await page.getByRole('link', { name: content.cta.label }).getAttribute('href')) ?? '');
    expect(url.origin + url.pathname).toBe(site.links.whatsapp);
    expect(url.searchParams.get('text')).toBe(content.cta.message);
    await expect(page.locator('body')).not.toContainText(/R\$|grátis|gratuit|antes e depois/i);
  });

  test('prévias, letras e links internos existem', async ({ page, request }) => {
    await page.goto(path);
    const files = await page.locator('main [src], a[href^="/"]').evaluateAll((all) =>
      all.map((el) => el.getAttribute('src') ?? el.getAttribute('href') ?? ''));
    const letters = content.models.map(({ id }) => `${path}/letras/${id}.woff2`);
    for (const file of new Set([...files, ...letters])) expect((await request.get(file)).status(), file).toBe(200);
  });

  test('a página de clínicas leva ao catálogo', async ({ page }) => {
    await page.goto('/clinicas');
    await page.getByRole('link', { name: content.onClinics.link }).click();
    await expect(page).toHaveURL(path);
  });

  test('os vídeos tocam na tela e param no botão', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(path);
    const playing = () => page.locator('video[data-film]').evaluateAll((all) =>
      all.filter((v) => !(v as HTMLVideoElement).paused).length);
    await expect.poll(playing).toBeGreaterThan(0);
    await page.getByRole('button', { name: content.nav.pause }).click();
    await expect.poll(playing).toBe(0);
  });

  test('acessibilidade (axe)', async ({ page }) => {
    await page.goto(path);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
  });
});

for (const { id, name } of content.models) {
  test(`modelo ${name}: abre inteiro, fora do Google, e o contato leva ao Pablo`, async ({ page }) => {
    const broken: string[] = [];
    page.on('pageerror', (error) => broken.push(error.message));
    page.on('response', (r) => { if (r.status() >= 400) broken.push(r.url()); });
    await page.goto(siteOf(id));
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
    await expect(page.getByRole('link', { name: 'Ver os outros modelos' })).toHaveAttribute('href', path);

    const dialog = page.getByRole('dialog', { name: 'Este site é um modelo' });
    const contacts = page.locator('[data-demo], [data-demo2]');
    expect(await contacts.count()).toBeGreaterThan(0);
    // Evento direto: alguns botões só aparecem em certo ponto da rolagem.
    for (const contact of await contacts.all()) {
      await contact.dispatchEvent('click');
      await expect(dialog).toBeVisible();
      const url = new URL((await dialog.getByRole('link', { name: /WhatsApp/ }).getAttribute('href')) ?? '');
      expect(url.origin + url.pathname).toBe(site.links.whatsapp);
      expect(url.searchParams.get('text')).toContain(`modelo ${name} `);
      await dialog.getByRole('button').click();
      await expect(dialog).toBeHidden();
    }
    expect(broken).toEqual([]);
  });
}

import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Nada de rede externa: o teste não depende de site de terceiros no ar.
test.beforeEach(async ({ page }) => {
  await page.route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
});

const pages = [
  { locale: 'pt', lang: 'pt-BR', other: 'en' },
  { locale: 'en', lang: 'en', other: 'pt' },
];

async function open(page: Page, path: string) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const response = await page.goto(path);
  expect(response?.status()).toBe(200);
  await expect(page.locator('h1')).toHaveCount(1);
  return errors;
}

for (const { locale, lang, other } of pages) {
  test.describe(locale, () => {
    test('abre sem erro', async ({ page }) => {
      const errors = await open(page, `/${locale}`);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.locator('h1')).toBeVisible();
      expect(errors).toEqual([]);
    });

    test('troca de idioma', async ({ page }) => {
      await open(page, `/${locale}`);
      await page.locator(`header a[hreflang="${other}"]`).click();
      await expect(page).toHaveURL(`/${other}`);
      await expect(page.locator(`header a[hreflang="${locale}"]`)).toBeVisible();
    });

    test('links apontam para o lugar certo', async ({ page, request }) => {
      await open(page, `/${locale}`);
      const links = await page.locator('a').evaluateAll((all) =>
        all.map((a) => ({ href: a.getAttribute('href') ?? '', target: a.getAttribute('target'), rel: a.getAttribute('rel') ?? '' })),
      );
      for (const { href, target, rel } of links) {
        expect(href, 'link sem destino').toMatch(/^(#.+|\/|https:\/\/|mailto:)/);
        if (href.startsWith('#') && href !== '#top') await expect(page.locator(`[id="${href.slice(1)}"]`), href).toHaveCount(1);
        if (target === '_blank') expect(rel, href).toContain('noopener');
      }
      for (const path of new Set(links.map((l) => l.href).filter((href) => href.startsWith('/')))) {
        expect((await request.get(path)).status(), path).toBe(200);
      }
    });

    test('acessibilidade (axe)', async ({ page }) => {
      await open(page, `/${locale}`);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
    });
  });
}

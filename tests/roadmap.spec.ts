import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { LARGURAS, vigiarErros } from './apoio';

// Roadmap: /roadmap/ (português) e /en/roadmap/ (inglês).
const ORIGEM = 'https://padilhai.github.io/ppvfx-motion/';
const VERSOES = [
  { rota: 'roadmap/', lang: 'pt-BR', h1: 'De editor de vídeo a criador das próprias ferramentas.', contagem: ['Já faço: 3', 'Em andamento: 2', 'Depois: 1'], trocar: 'View in English', destino: 'en/roadmap/', dev: 'dev/' },
  { rota: 'en/roadmap/', lang: 'en', h1: 'From video editor to building my own tools.', contagem: ['Already doing: 3', 'In progress: 2', 'Next: 1'], trocar: 'Ver em português', destino: 'roadmap/', dev: 'en/dev/' },
];

for (const v of VERSOES) {
  test.describe(v.rota, () => {
    test('mostra as 6 etapas e abre os detalhes no clique, sem erro no console', async ({ page }) => {
      const erros = vigiarErros(page);
      await page.goto(v.rota);
      await expect(page.locator('html')).toHaveAttribute('lang', v.lang);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(v.h1);
      await expect(page.locator('.legenda li')).toHaveText(v.contagem);
      const etapas = page.locator('.etapa details');
      await expect(etapas).toHaveCount(6);
      await expect(page.locator('.etapa details[open]')).toHaveCount(2);
      await expect(etapas.first().locator('.itens')).toBeHidden();
      await etapas.first().locator('summary').click();
      await expect(etapas.first().locator('.itens')).toBeVisible();
      expect(erros).toEqual([]);
    });

    test('canônico, troca de idioma e link a partir da página de projetos', async ({ page }) => {
      await page.goto(v.rota);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${ORIGEM}${v.rota}`);
      await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute('href', `${ORIGEM}en/roadmap/`);
      await expect(page.locator('link[rel="alternate"][hreflang="pt-BR"]')).toHaveAttribute('href', `${ORIGEM}roadmap/`);
      await page.getByRole('link', { name: v.trocar }).click();
      await expect(page).toHaveURL(new RegExp(`/ppvfx-motion/${v.destino}$`));
      await page.goto(v.dev);
      await page.locator('#how-i-build').getByRole('link', { name: 'roadmap' }).click();
      await expect(page).toHaveURL(new RegExp(`/ppvfx-motion/${v.rota}$`));
    });

    test('acessível com tudo aberto e sem rolagem lateral', async ({ page }) => {
      await page.goto(v.rota);
      await page.locator('.etapa details').evaluateAll((ds) => ds.forEach((d) => ((d as HTMLDetailsElement).open = true)));
      expect((await new AxeBuilder({ page }).analyze()).violations.map((x) => x.id)).toEqual([]);
      for (const width of LARGURAS) {
        await page.setViewportSize({ width, height: 900 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width}px`).toBeLessThanOrEqual(width);
      }
    });
  });
}

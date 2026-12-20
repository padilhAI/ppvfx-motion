import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { LARGURAS, rolarTudo, vigiarErros } from './apoio';

// Estudo de caso do Pad Cut AI: /pad-cut-ai/ (português) e /en/pad-cut-ai/ (inglês).
const ORIGEM = 'https://padilhai.github.io/ppvfx-motion/';
const GITHUB = 'https://github.com/padilhAI';
const MOTOR = `${GITHUB}/padcut-core`;
const LINKEDIN = 'https://www.linkedin.com/in/paulopadilhai/';
const ENTREVISTA = 'https://www.youtube.com/watch?v=d_0J2LR7DU8';
const CORTES = ['7710356522370452757', '7710361905746955540', '7710360137956953365', '7712685868481252629', '7712682725810998548', '7710358117724294420']
  .map((id) => `https://www.tiktok.com/@cortesalfredo01/video/${id}`);
const HOSTS = ['github.com', 'www.linkedin.com', 'www.tiktok.com', 'www.youtube.com', 'wa.me', 'www.instagram.com', 'www.behance.net'];

const PAGINAS = [
  {
    rota: 'en/pad-cut-ai/', lang: 'en', trocar: 'Ver em português', voltar: 'View in English',
    titulo: 'Pad Cut AI: software by Paulo Padilha', h1: 'I built the tool my clips are cut with.',
    secoes: ['In production', 'How it works', 'Under the hood', 'More software', 'Open to remote roles with international teams.'],
    tiktok: 'Watch on TikTok', primeiroCorte: /36 s\s*472K views/, numeros: ['849K', '540K', '472K'],
    ingles: 'Advanced English (C1)', rotuloNumeros: 'TikTok Studio counts on 9 Dec 2026', fonte: 'an interview published by Alfredo Soares on YouTube',
  },
  {
    rota: 'pad-cut-ai/', lang: 'pt-BR', trocar: 'View in English', voltar: 'Ver em português',
    titulo: 'Pad Cut AI: software de Paulo Padilha', h1: 'Construí a ferramenta que corta os meus vídeos.',
    secoes: ['Em produção', 'Como funciona', 'Por dentro', 'Mais software', 'Aberto a vagas remotas em times internacionais.'],
    tiktok: 'Ver no TikTok', primeiroCorte: /36 s\s*472 mil visualizações/, numeros: ['849 mil', '540 mil', '472 mil'],
    ingles: 'Inglês avançado (C1)', rotuloNumeros: 'Números do TikTok Studio em 09/12/2026', fonte: 'entrevista publicada por Alfredo Soares no YouTube',
  },
];

for (const p of PAGINAS) {
  test.describe(`Pad Cut AI: ${p.rota}`, () => {
    test('carrega com título, h1, seções, canonical e hreflang recíproco', async ({ page }) => {
      const erros = vigiarErros(page);
      const resposta = await page.goto(p.rota);
      expect(resposta?.status()).toBe(200);
      await expect(page.locator('html')).toHaveAttribute('lang', p.lang);
      await expect(page).toHaveTitle(p.titulo);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('h1')).toHaveText(p.h1);
      expect(await page.locator('main h2').allTextContents()).toEqual(p.secoes);
      const descricao = await page.locator('meta[name="description"]').getAttribute('content');
      expect(descricao!.length).toBeGreaterThanOrEqual(50);
      expect(descricao!.length).toBeLessThanOrEqual(160);

      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', ORIGEM + p.rota);
      await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute('href', `${ORIGEM}en/pad-cut-ai/`);
      await expect(page.locator('link[rel="alternate"][hreflang="pt-BR"]')).toHaveAttribute('href', `${ORIGEM}pad-cut-ai/`);
      await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute('href', `${ORIGEM}pad-cut-ai/`);
      // Imagem social própria da página (scripts/gerar-og.mjs), 1200×630, servida como PNG.
      const og = p.lang === 'en' ? 'og-pad-cut-ai-en.png' : 'og-pad-cut-ai.png';
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', `${ORIGEM}${og}`);
      await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute('content', /^Pad Cut AI, /);
      expect((await page.request.get(og)).headers()['content-type']).toContain('image/png');
      const csp = await page.locator('meta[http-equiv="content-security-policy"]').getAttribute('content');
      expect(csp).toContain("default-src 'self'");
      expect(csp).not.toMatch(/unsafe-eval|unsafe-inline/);

      // O seletor de idioma leva à mesma página na outra língua e volta.
      await page.getByRole('link', { name: p.trocar }).click();
      await expect(page.locator('html')).toHaveAttribute('lang', p.lang === 'en' ? 'pt-BR' : 'en');
      await expect(page).toHaveURL(/pad-cut-ai\/$/);
      await expect(page.locator('h1')).toBeVisible();
      await page.getByRole('link', { name: p.voltar }).click();
      await expect(page).toHaveURL(new RegExp(`/ppvfx-motion/${p.rota}$`));
      await expect(page.locator('h1')).toHaveText(p.h1);
      await rolarTudo(page);
      expect(erros).toEqual([]);
    });

    test('conteúdo conferido: números, nota de honestidade e inglês avançado', async ({ page }) => {
      await page.goto(p.rota);
      const main = page.locator('main');
      await expect(main.getByText(p.rotuloNumeros)).toBeVisible();
      expect(await main.locator('.numero strong').allTextContents()).toEqual(p.numeros);
      await expect(main.locator('.etapa')).toHaveCount(7);
      await expect(main.locator('.pilha li')).toHaveCount(7);
      await expect(main.locator('.outros li')).toHaveCount(3);
      await expect(main.getByRole('link', { name: p.fonte })).toHaveAttribute('href', ENTREVISTA);
      await expect(main.getByText(p.ingles)).toBeVisible();
      const texto = await main.innerText();
      expect(texto).not.toMatch(/conversational|conversacional/i);
      expect(texto, 'sem travessão no texto da página').not.toContain('—');
    });

    test('cortes do TikTok: capa, duração, números e link; nenhum embed nem recurso externo', async ({ page }) => {
      const externos: string[] = [];
      page.on('request', (r) => { if (!r.url().startsWith('http://127.0.0.1')) externos.push(r.url()); });
      await page.goto(p.rota);
      await rolarTudo(page);
      const cortes = page.locator('.corte');
      await expect(cortes).toHaveCount(6);
      const links = cortes.getByRole('link', { name: new RegExp(`^${p.tiktok}`) });
      expect(await links.evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href))).toEqual(CORTES);
      await expect(cortes.first().locator('h4')).toHaveText('Quanto vai custar o ingresso do Cacau Park?');
      await expect(cortes.first().locator('.corte-dados')).toHaveText(p.primeiroCorte);
      // A capa aparece inteira: a moldura tem a mesma proporção 9:16 da imagem.
      const capas = await cortes.locator('img').evaluateAll(async (imgs) => {
        await Promise.all(imgs.map((i) => (i as HTMLImageElement).decode().catch(() => {})));
        return imgs.map((i) => { const img = i as HTMLImageElement; return { natural: img.naturalWidth / img.naturalHeight, caixa: img.clientWidth / img.clientHeight, carregou: img.naturalWidth > 0 }; });
      });
      expect(capas).toHaveLength(6);
      for (const c of capas) {
        expect(c.carregou).toBe(true);
        expect(Math.abs(c.natural - 9 / 16)).toBeLessThan(0.01);
        expect(Math.abs(c.caixa - c.natural)).toBeLessThan(0.02);
      }
      await expect(page.locator('iframe, video, embed, object')).toHaveCount(0);
      expect(externos).toEqual([]);
    });

    test('links externos: nova aba, noopener noreferrer e só destinos previstos', async ({ page }) => {
      await page.goto(p.rota);
      const links = await page.locator('a[href^="http"]').evaluateAll((as) =>
        as.map((a) => ({ href: (a as HTMLAnchorElement).href, host: new URL((a as HTMLAnchorElement).href).host, rel: a.getAttribute('rel') ?? '', alvo: a.getAttribute('target') })),
      );
      for (const l of links) {
        expect(HOSTS, l.href).toContain(l.host);
        expect(l.alvo, l.href).toBe('_blank');
        expect(l.rel.split(' '), l.href).toEqual(expect.arrayContaining(['noopener', 'noreferrer']));
      }
      const doMain = await page.locator('main a[href^="http"]').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href));
      // Topo e fecho repetem os três links; o motor aparece mais uma vez no texto.
      expect(doMain.filter((h) => h === MOTOR)).toHaveLength(3);
      expect(doMain.filter((h) => h === GITHUB)).toHaveLength(2);
      expect(doMain.filter((h) => h === LINKEDIN)).toHaveLength(2);
      expect(doMain.filter((h) => h === ENTREVISTA)).toHaveLength(1);
      expect(doMain.filter((h) => h.startsWith('https://www.tiktok.com/'))).toEqual(CORTES);
      // Só o motor aberto e o perfil: nada do repositório privado nem do de releases.
      expect(doMain.filter((h) => h.includes('github.com') && h !== MOTOR && h !== GITHUB)).toEqual([]);
    });

    test('acessibilidade (axe, WCAG 2.2 AA) sem violações', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(p.rota);
      await rolarTudo(page);
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
      expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`)).toEqual([]);
    });

    test('imagens com dimensões explícitas e sem deslocamento de layout', async ({ page }) => {
      // Onde o navegador expõe "layout-shift" (Chromium), mede o deslocamento acumulado.
      await page.addInitScript(() => {
        const w = window as unknown as { __cls: number | null };
        w.__cls = null;
        if (!PerformanceObserver.supportedEntryTypes?.includes('layout-shift')) return;
        w.__cls = 0;
        new PerformanceObserver((lista) => {
          for (const e of lista.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) w.__cls! += e.value;
        }).observe({ type: 'layout-shift', buffered: true });
      });
      await page.goto(p.rota);
      await rolarTudo(page);
      const semDimensao = await page.locator('img').evaluateAll((imgs) => imgs.filter((i) => !i.getAttribute('width') || !i.getAttribute('height')).length);
      expect(semDimensao).toBe(0);
      const quebradas = await page.locator('main img').evaluateAll(async (imgs) => {
        await Promise.all(imgs.map((i) => (i as HTMLImageElement).decode().catch(() => {})));
        return imgs.filter((i) => !(i as HTMLImageElement).naturalWidth).map((i) => (i as HTMLImageElement).currentSrc);
      });
      expect(quebradas).toEqual([]);
      const cls = await page.evaluate(() => (window as unknown as { __cls: number | null }).__cls);
      if (cls !== null) expect(cls).toBeLessThan(0.05);
    });

    for (const largura of LARGURAS) {
      test(`sem rolagem horizontal em ${largura}px`, async ({ page }) => {
        await page.setViewportSize({ width: largura, height: 900 });
        await page.goto(p.rota);
        await rolarTudo(page);
        const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
        expect(sw, `${p.rota} em ${largura}px`).toBeLessThanOrEqual(cw);
        // Nenhum texto sai da tela: títulos e parágrafos cabem na largura da página.
        const cortados = await page.locator('main :is(h1, h2, h3, h4, p, li, a, figcaption)').evaluateAll((els, largura) =>
          els.filter((e) => !e.closest('.diagrama-rolagem') && !e.closest('.sr-only')).filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.left < -0.5 || r.right > largura + 0.5); }).map((e) => e.textContent!.trim().slice(0, 40)),
        largura);
        expect(cortados).toEqual([]);
      });
    }

    test('celular: alvos de toque com 44 px e texto com 12 px ou mais', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(p.rota);
      await rolarTudo(page);
      const pequenos = await page.locator('main a[href], main button').evaluateAll((els) =>
        els.map((e) => {
          const partes = [...e.getClientRects()].filter((r) => r.width > 0);
          const caixa = e.getBoundingClientRect();
          return { nome: e.textContent!.trim().slice(0, 40), altura: Math.min(...partes.map((r) => r.height)), largura: caixa.width };
        }).filter((m) => m.altura < 44 || m.largura < 44),
      );
      expect(pequenos).toEqual([]);
      const miudos = await page.locator('main :is(h1, h2, h3, h4, p, li, a, span, strong, figcaption)').evaluateAll((els) =>
        els.filter((e) => e.textContent!.trim() && !e.closest('.sr-only') && parseFloat(getComputedStyle(e).fontSize) < 12).map((e) => e.textContent!.trim().slice(0, 40)),
      );
      expect(miudos).toEqual([]);
    });

    test('diagrama: SVG local carrega sem violar a CSP e, no celular, rola dentro da própria área', async ({ page }) => {
      const erros = vigiarErros(page);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(p.rota);
      const area = page.locator('.diagrama-rolagem');
      await area.scrollIntoViewIfNeeded();
      const img = area.locator('img');
      await expect(img).toHaveAttribute('src', /\/ppvfx-motion\/_astro\/padcut-core-timeline\.[\w.-]+\.svg$/);
      await expect.poll(() => img.evaluate((i) => (i as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
      // O SVG tem um <style> próprio: carregado como imagem, não pode gerar violação de CSP.
      await page.waitForTimeout(300);
      expect(erros).toEqual([]);
      expect((await img.getAttribute('alt'))!.length).toBeGreaterThan(40);
      await expect(area).toHaveAttribute('tabindex', '0');
      const celular = await area.evaluate((a) => ({ sw: a.scrollWidth, cw: a.clientWidth }));
      expect(celular.sw).toBeGreaterThan(celular.cw);
      // O texto do diagrama não encolhe: a imagem mantém pelo menos 1152 px de largura.
      expect(await img.evaluate((i) => i.getBoundingClientRect().width)).toBeGreaterThanOrEqual(1152);

      await page.setViewportSize({ width: 1440, height: 900 });
      const desktop = await area.evaluate((a) => ({ sw: a.scrollWidth, cw: a.clientWidth }));
      expect(desktop.sw).toBeLessThanOrEqual(desktop.cw);
    });
  });
}

test.describe('Pad Cut AI sem JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  for (const p of PAGINAS) {
    test(`conteúdo e links continuam visíveis: ${p.rota}`, async ({ page }) => {
      await page.goto(p.rota);
      await rolarTudo(page);
      await expect(page.locator('h1')).toHaveText(p.h1);
      const invisiveis = await page.locator('main *').evaluateAll((els) => els.filter((e) => getComputedStyle(e).opacity === '0' && !e.closest('[aria-hidden="true"]')).length);
      expect(invisiveis).toBe(0);
      await expect(page.locator('.corte').getByRole('link')).toHaveCount(6);
      await expect(page.locator('main').getByRole('link', { name: 'padcut-core' })).toHaveAttribute('href', MOTOR);
    });
  }
});

test('página inicial em inglês: seção, menu e inglês avançado levam ao estudo de caso', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('en/');
  await page.locator('#menu-principal').getByRole('link', { name: 'Software', exact: true }).click();
  await expect(page).toHaveURL(/en\/#software$/);
  const secao = page.locator('main > section#software');
  await expect(secao.getByRole('heading', { name: 'Pad Cut AI' })).toBeInViewport();
  await expect(secao.getByText('Software I built')).toBeVisible();
  await expect(page.locator('#contact').getByText('Portuguese · Advanced English (C1)')).toBeVisible();
  expect(await page.locator('body').innerText()).not.toMatch(/conversational/i);
  await secao.getByRole('link', { name: /Read the case study/ }).click();
  await expect(page).toHaveURL(/\/ppvfx-motion\/en\/pad-cut-ai\/$/);
  await expect(page.locator('h1')).toHaveText('I built the tool my clips are cut with.');
});

test('menu inglês no celular: Software cabe no menu e leva à seção', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('en/');
  await page.getByRole('button', { name: 'Menu' }).click();
  const item = page.locator('#menu-principal').getByRole('link', { name: 'Software', exact: true });
  await expect(item).toBeVisible();
  expect((await item.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await item.click();
  await expect(page).toHaveURL(/en\/#software$/);
  await expect(page.locator('#menu-principal')).toBeHidden();
});

test('página inicial em português: card "Software que eu construí" leva ao estudo de caso', async ({ page }) => {
  await page.goto('./');
  await rolarTudo(page);
  const bloco = page.locator('#about #software');
  await expect(bloco.getByRole('heading', { name: 'Software que eu construí' })).toBeVisible();
  const card = bloco.getByRole('link', { name: /Pad Cut AI/ });
  await card.scrollIntoViewIfNeeded();
  expect((await card.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await card.click();
  await expect(page).toHaveURL(/\/ppvfx-motion\/pad-cut-ai\/$/);
  await expect(page.locator('h1')).toHaveText('Construí a ferramenta que corta os meus vídeos.');
});

test('sitemap lista as duas páginas do Pad Cut AI', async ({ request }) => {
  const sitemap = await (await request.get('sitemap.xml')).text();
  expect(sitemap).toContain(`<loc>${ORIGEM}pad-cut-ai/</loc>`);
  expect(sitemap).toContain(`<loc>${ORIGEM}en/pad-cut-ai/</loc>`);
});

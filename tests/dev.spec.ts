import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { LARGURAS, rolarTudo, vigiarErros } from './apoio';

// Página de desenvolvedor: /dev/ (português) e /en/dev/ (inglês).
const ORIGEM = 'https://padilhai.github.io/ppvfx-motion/';
const GITHUB = 'https://github.com/padilhAI';
const MOTOR = `${GITHUB}/padcut-core`;
const SITE = `${GITHUB}/ppvfx-motion`;
const LINKEDIN = 'https://www.linkedin.com/in/paulopadilhai/';
const EMAIL = 'mailto:contato.pdlh@gmail.com';
// www.youtube.com: link de reserva do player, presente em todas as páginas (fica oculto aqui).
const HOSTS = ['github.com', 'www.linkedin.com', 'wa.me', 'www.instagram.com', 'www.youtube.com', 'www.behance.net'];

const PAGINAS = [
  {
    rota: 'en/dev/', lang: 'en', trocar: 'Ver em português', voltar: 'View in English',
    titulo: 'Paulo Padilha: the video tools I build', h1: 'I build the tools I edit with.',
    secoes: ['In numbers', 'What I’m looking for', 'Projects', 'How I build', 'Experience', 'Open to remote roles with international teams.'],
    numeros: ['500+', '26', '849K', '472K'], verCodigo: 'View code on GitHub', privado: 'Private code',
    estudo: 'Read the case study', rotaEstudo: /\/ppvfx-motion\/en\/pad-cut-ai\/$/, ingles: 'Advanced English (C1)', whatsapp: 'projects page',
    og: 'og-dev-en.png', ogAlt: 'Paulo Padilha, Video Editor & Motion Designer. I build the tools I edit with.',
  },
  {
    rota: 'dev/', lang: 'pt-BR', trocar: 'View in English', voltar: 'Ver em português',
    titulo: 'Paulo Padilha: as ferramentas de vídeo que eu crio', h1: 'Crio as ferramentas que uso para editar.',
    secoes: ['Em números', 'O que eu procuro', 'Projetos', 'Como eu construo', 'Experiência', 'Aberto a vagas remotas em times internacionais.'],
    numeros: ['500+', '26', '849 mil', '472 mil'], verCodigo: 'Ver o código no GitHub', privado: 'Código privado',
    estudo: 'Ler o estudo de caso', rotaEstudo: /\/ppvfx-motion\/pad-cut-ai\/$/, ingles: 'Inglês avançado (C1)', whatsapp: 'página de projetos',
    og: 'og-dev.png', ogAlt: 'Paulo Padilha, Editor de Vídeo e Motion Designer. Crio as ferramentas que uso para editar.',
  },
];

for (const p of PAGINAS) {
  test.describe(`Dev: ${p.rota}`, () => {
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
      await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute('href', `${ORIGEM}en/dev/`);
      await expect(page.locator('link[rel="alternate"][hreflang="pt-BR"]')).toHaveAttribute('href', `${ORIGEM}dev/`);
      await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute('href', `${ORIGEM}dev/`);
      // Imagem social própria da página (scripts/gerar-og.mjs), 1200×630, servida como PNG.
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', ORIGEM + p.og);
      await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute('content', p.ogAlt);
      expect((await page.request.get(p.og)).headers()['content-type']).toContain('image/png');
      const csp = await page.locator('meta[http-equiv="content-security-policy"]').getAttribute('content');
      expect(csp).toContain("default-src 'self'");
      expect(csp).not.toMatch(/unsafe-eval|unsafe-inline/);

      // O seletor de idioma leva à mesma página na outra língua e volta.
      await page.getByRole('link', { name: p.trocar }).click();
      await expect(page.locator('html')).toHaveAttribute('lang', p.lang === 'en' ? 'pt-BR' : 'en');
      await expect(page).toHaveURL(/\/dev\/$/);
      await expect(page.locator('h1')).toBeVisible();
      await page.getByRole('link', { name: p.voltar }).click();
      await expect(page).toHaveURL(new RegExp(`/ppvfx-motion/${p.rota}$`));
      await expect(page.locator('h1')).toHaveText(p.h1);
      await rolarTudo(page);
      expect(erros).toEqual([]);
    });

    test('conteúdo conferido: números, projetos, código público e privado', async ({ page }) => {
      await page.goto(p.rota);
      const main = page.locator('main');
      expect(await main.locator('.numero strong').allTextContents()).toEqual(p.numeros);
      const projetos = main.locator('.projeto');
      await expect(projetos).toHaveCount(6);
      // Só o motor e este site têm código público; os outros quatro dizem que o código é privado.
      const codigo = projetos.getByRole('link', { name: new RegExp(`^${p.verCodigo}`) });
      expect(await codigo.evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href))).toEqual([MOTOR, SITE]);
      await expect(projetos.getByText(p.privado, { exact: true })).toHaveCount(4);
      await expect(main.locator('.como li')).toHaveCount(4);
      await expect(main.locator('.linha-do-tempo li')).toHaveCount(3);
      await expect(main.locator('.ficha div')).toHaveCount(4);
      // E-mail de contato só no fecho: o endereço escrito e o botão.
      expect(await main.locator('a[href^="mailto:"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')))).toEqual([EMAIL, EMAIL]);
      // Decisão de 04/12/2026: nenhum número de produção do empregador na página.
      // A exceção, pedida no mesmo dia, é o teste do agente de edição (32 minutos, 3 reels, cerca de 17 minutos),
      // que mede a ferramenta e aparece uma vez, no cartão dela.
      expect(await main.innerText()).not.toMatch(/70\+|20\+|71 v[ií]deos|90 (posts|publica)/);
      await expect(projetos.filter({ hasText: /17 min/ })).toHaveCount(1);
      expect((await main.innerText()).match(/17 min/g)).toHaveLength(1);
      // Segunda exceção, de 06/12/2026: o antes e depois do trabalho (mais de 1 hora à mão, 20 a 30 minutos
      // com o agente, cerca de 40 com a revisão), uma vez, no mesmo cartão.
      await expect(projetos.filter({ hasText: /about 40|cerca de 40 minutos/ })).toHaveCount(1);
      expect((await main.innerText()).match(/about 40|cerca de 40 minutos/g)).toHaveLength(1);
      const texto = await main.innerText();
      expect(texto).toContain(p.ingles);
      expect(texto).not.toMatch(/conversational|conversacional/i);
      expect(texto, 'sem travessão no texto da página').not.toContain('—');
      // Nenhum recurso de terceiros na carga, nenhum embed.
      await expect(page.locator('iframe, video, embed, object')).toHaveCount(0);

      await projetos.first().getByRole('link', { name: new RegExp(`^${p.estudo}`) }).click();
      await expect(page).toHaveURL(p.rotaEstudo);
    });

    test('links externos: nova aba, noopener noreferrer e só destinos previstos', async ({ page }) => {
      const externos: string[] = [];
      page.on('request', (r) => { if (!r.url().startsWith('http://127.0.0.1')) externos.push(r.url()); });
      await page.goto(p.rota);
      await rolarTudo(page);
      expect(externos).toEqual([]);
      const links = await page.locator('a[href^="http"]').evaluateAll((as) =>
        as.map((a) => ({ href: (a as HTMLAnchorElement).href, host: new URL((a as HTMLAnchorElement).href).host, rel: a.getAttribute('rel') ?? '', alvo: a.getAttribute('target') })),
      );
      for (const l of links) {
        expect(HOSTS, l.href).toContain(l.host);
        expect(l.alvo, l.href).toBe('_blank');
        expect(l.rel.split(' '), l.href).toEqual(expect.arrayContaining(['noopener', 'noreferrer']));
      }
      const doMain = await page.locator('main a[href^="http"]').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href));
      // Topo e fecho repetem o perfil e o LinkedIn; o motor e o site aparecem uma vez, nos projetos.
      expect(doMain.filter((h) => h === GITHUB)).toHaveLength(2);
      expect(doMain.filter((h) => h === LINKEDIN)).toHaveLength(2);
      expect(doMain.filter((h) => h === MOTOR)).toHaveLength(1);
      expect(doMain.filter((h) => h === SITE)).toHaveLength(1);
      // Nada do repositório privado nem do de releases.
      expect(doMain.filter((h) => h.includes('github.com') && ![GITHUB, MOTOR, SITE].includes(h))).toEqual([]);
      // O WhatsApp do cabeçalho fala de vaga de dev, não de edição de vídeo.
      const wa = await page.locator('header a[href*="wa.me"]').getAttribute('href');
      expect(new URL(wa!).searchParams.get('text')).toContain(p.whatsapp);
    });

    test('acessibilidade (axe, WCAG 2.2 AA) sem violações', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(p.rota);
      await rolarTudo(page);
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
      expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`)).toEqual([]);
    });

    for (const largura of LARGURAS) {
      test(`sem rolagem horizontal em ${largura}px`, async ({ page }) => {
        await page.setViewportSize({ width: largura, height: 900 });
        await page.goto(p.rota);
        await rolarTudo(page);
        const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
        expect(sw, `${p.rota} em ${largura}px`).toBeLessThanOrEqual(cw);
        const cortados = await page.locator('main :is(h1, h2, h3, p, li, a, dt, dd)').evaluateAll((els, largura) =>
          els.filter((e) => !e.closest('.sr-only')).filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.left < -0.5 || r.right > largura + 0.5); }).map((e) => e.textContent!.trim().slice(0, 40)),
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
      const miudos = await page.locator('main :is(h1, h2, h3, p, li, a, span, strong, dt, dd)').evaluateAll((els) =>
        els.filter((e) => e.textContent!.trim() && !e.closest('.sr-only') && parseFloat(getComputedStyle(e).fontSize) < 12).map((e) => e.textContent!.trim().slice(0, 40)),
      );
      expect(miudos).toEqual([]);
    });
  });
}

test.describe('Dev sem JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  for (const p of PAGINAS) {
    test(`conteúdo e links continuam visíveis: ${p.rota}`, async ({ page }) => {
      await page.goto(p.rota);
      await rolarTudo(page);
      await expect(page.locator('h1')).toHaveText(p.h1);
      const invisiveis = await page.locator('main *').evaluateAll((els) => els.filter((e) => getComputedStyle(e).opacity === '0' && !e.closest('[aria-hidden="true"]')).length);
      expect(invisiveis).toBe(0);
      await expect(page.locator('.projeto').getByRole('link', { name: new RegExp(`^${p.verCodigo}`) })).toHaveCount(2);
    });
  }
});

test('página inicial em inglês e rodapé levam à página de dev', async ({ page }) => {
  await page.goto('en/');
  await page.locator('#software').getByRole('link', { name: /Developer profile/ }).click();
  await expect(page).toHaveURL(/\/ppvfx-motion\/en\/dev\/$/);
  await page.goto('en/pad-cut-ai/');
  await page.locator('footer').getByRole('link', { name: 'Projects', exact: true }).click();
  await expect(page).toHaveURL(/\/ppvfx-motion\/en\/dev\/$/);
  await page.goto('./');
  await page.locator('footer').getByRole('link', { name: 'Projetos', exact: true }).click();
  await expect(page).toHaveURL(/\/ppvfx-motion\/dev\/$/);
  await expect(page.locator('h1')).toHaveText('Crio as ferramentas que uso para editar.');
});

test('sitemap lista as duas páginas de dev', async ({ request }) => {
  const sitemap = await (await request.get('sitemap.xml')).text();
  expect(sitemap).toContain(`<loc>${ORIGEM}dev/</loc>`);
  expect(sitemap).toContain(`<loc>${ORIGEM}en/dev/</loc>`);
});

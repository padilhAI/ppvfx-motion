// Gera as imagens sociais próprias (public/og*.png, 1200×630) com as fontes da marca.
// Não depende de thumbnail de nenhum projeto. Uso: npm run og
// Requer o Chromium do Playwright (ver README: PLAYWRIGHT_BROWSERS_PATH).
// og.png e og-en.png valem para o site todo; as outras são das páginas de dev e do Pad Cut AI
// (04/12/2026), no mesmo molde, com uma etiqueta no canto, e são as mesmas capas dos
// Destaques do LinkedIn.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const fonte = async (pacote, arquivo) =>
  (await readFile(`${raiz}node_modules/@fontsource/${pacote}/files/${arquivo}`)).toString('base64');
const syne = await fonte('syne', 'syne-latin-800-normal.woff2');
const grotesk = await fonte('space-grotesk', 'space-grotesk-latin-500-normal.woff2');

const IMAGENS = [
  { arquivo: 'og.png', linha1: 'Paulo', linha2: 'Padilha', sub: 'Motion Design &amp; Edição de Vídeo · Belém, PA' },
  { arquivo: 'og-en.png', linha1: 'Paulo', linha2: 'Padilha', sub: 'Video Editor &amp; Motion Designer · Brazil' },
  { arquivo: 'og-dev.png', etiqueta: 'Editor de Vídeo e Motion Designer', linha1: 'Paulo', linha2: 'Padilha', sub: 'Crio as ferramentas que uso para editar' },
  { arquivo: 'og-dev-en.png', etiqueta: 'Video Editor &amp; Motion Designer', linha1: 'Paulo', linha2: 'Padilha', sub: 'I build the tools I edit with' },
  { arquivo: 'og-pad-cut-ai.png', etiqueta: 'Estudo de caso', linha1: 'Pad Cut', linha2: 'AI', sub: 'App desktop · Vídeos longos em cortes verticais' },
  { arquivo: 'og-pad-cut-ai-en.png', etiqueta: 'Case study', linha1: 'Pad Cut', linha2: 'AI', sub: 'Desktop app · Long videos into vertical clips' },
];

const html = (i) => `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: Syne; font-weight: 800; src: url(data:font/woff2;base64,${syne}) format('woff2'); }
@font-face { font-family: 'Space Grotesk'; font-weight: 500; src: url(data:font/woff2;base64,${grotesk}) format('woff2'); }
* { margin: 0; padding: 0; box-sizing: border-box; }
body { width: 1200px; height: 630px; overflow: hidden; background: #0e1016; color: #ece7e1; font-family: 'Space Grotesk'; position: relative; }
.a { position: absolute; border-radius: 50%; }
.a1 { width: 900px; height: 900px; left: -260px; top: -380px; background: radial-gradient(circle, rgba(59,7,100,.75), transparent 65%); }
.a2 { width: 700px; height: 700px; right: -220px; bottom: -330px; background: radial-gradient(circle, rgba(168,85,247,.28), transparent 65%); }
.conteudo { position: absolute; inset: 72px 80px; display: flex; flex-direction: column; justify-content: space-between; }
.topo { display: flex; justify-content: space-between; align-items: center; }
.logo { font-family: Syne; font-size: 34px; letter-spacing: -0.02em; }
.ponto, .grad { background: linear-gradient(90deg, #ffaa40, #a855f7); -webkit-background-clip: text; background-clip: text; color: transparent; }
.etiqueta { font-size: 24px; letter-spacing: .14em; text-transform: uppercase; padding: 12px 24px; border: 2px solid #2f3546; border-radius: 999px; background: rgba(27,31,42,.7); display: flex; align-items: center; gap: 14px; }
.etiqueta i { width: 12px; height: 12px; border-radius: 50%; background: linear-gradient(90deg, #ffaa40, #a855f7); display: block; }
h1 { font-family: Syne; font-weight: 800; font-size: 132px; line-height: .95; letter-spacing: -0.03em; text-transform: uppercase; white-space: nowrap; }
h1 .grad { display: inline-block; padding-right: .06em; }
.sub { font-size: 30px; color: #a9abb2; letter-spacing: .02em; display: flex; align-items: center; gap: 20px; white-space: nowrap; }
.linha { width: 64px; height: 4px; border-radius: 4px; background: linear-gradient(90deg, #ffaa40, #a855f7); flex: none; }
</style></head><body>
<div class="a a1"></div><div class="a a2"></div>
<div class="conteudo">
  <div class="topo"><div class="logo">ppvfx<span class="ponto">.</span></div>${i.etiqueta ? `<div class="etiqueta"><i></i>${i.etiqueta}</div>` : ''}</div>
  <h1>${i.linha1}<br><span class="grad">${i.linha2}</span></h1>
  <div class="sub"><span class="linha"></span>${i.sub}</div>
</div></body></html>`;

const navegador = await chromium.launch();
const pagina = await navegador.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
for (const i of IMAGENS) {
  await pagina.setContent(html(i), { waitUntil: 'load' });
  await pagina.evaluate(() => document.fonts.ready);
  // Nenhum texto pode passar da margem: título e linha de baixo cabem na largura útil.
  const estouro = await pagina.evaluate(() => {
    const max = document.querySelector('.conteudo').clientWidth;
    return ['h1', '.sub'].filter((s) => document.querySelector(s).scrollWidth > max);
  });
  if (estouro.length) throw new Error(`${i.arquivo}: texto passou da margem em ${estouro.join(', ')}`);
  await pagina.screenshot({ path: `${raiz}public/${i.arquivo}`, type: 'png' });
  console.log(`og: public/${i.arquivo} (1200×630)`);
}
await navegador.close();

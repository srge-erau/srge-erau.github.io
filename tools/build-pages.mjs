// Makes the published website in _site/ from index.html and data/*.json.
// Every page gets its own file (team/index.html, news/<id>/index.html, ...), so search engines and shared links can find it.
// GitHub runs this on every publish. To try it: cd tools && npm ci && npm run build, then serve the _site folder.
import { chromium } from 'playwright-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, '_site');
const WEB = 'https://srge-erau.github.io/';
const SKIP = new Set(['.git', '.github', '.gitignore', 'node_modules', '_site', 'tools', 'package.json', 'package-lock.json', 'HOW_TO_EDIT.md']);
// Old addresses such as /team.html. A file team.html next to the folder team/ can be served in place of the real page,
// so these files are not published. The 'page not found' page sends their visitors to the new address.
const OLD_PAGES = ['team', 'news', 'publications', 'research'];
const hash = (x) => crypto.createHash('sha256').update(x).digest('hex').slice(0, 10);
const attr = (x) => String(x).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const write = (file, data) => { const f = path.join(OUT, file); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, data); };

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT);
for (const f of fs.readdirSync(ROOT)) if (!SKIP.has(f)) fs.cpSync(path.join(ROOT, f), path.join(OUT, f), { recursive: true });

// 1. Split index.html into a small page frame, one style file and one script file that all pages share.
let src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
src = src.replace(/data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]{2000,})/g, (_, type, b64) => {
  const bytes = Buffer.from(b64, 'base64'), file = `media/embedded-${hash(bytes)}.${type}`;
  write(file, bytes);
  return file;
});
let css = '';
src = src.replace(/<style[^>]*>([\s\S]*?)<\/style>/g, (_, c) => { css += c + '\n'; return ''; });
const start = src.lastIndexOf('<script>'), end = src.lastIndexOf('</script>');
const js = src.slice(start + 8, end);
if (css.length < 10000 || js.length < 50000) throw new Error('index.html does not have the expected style and script blocks');
write('app.css', css);
write('app.js', js);
const OLD_LINKS = `<script>if(location.hash.startsWith('#/')){var p=location.hash.slice(2).split('?'),r=p[0].replace(/\\/$/,'').replace(/^archive(?=\\/|$)/,'publications');location.replace('/'+(r?r+'/':'')+(p[1]?'?'+p[1]:''))}</script>`;
const frame = (src.slice(0, start) + src.slice(end + 9))
  .replace(/<meta name="description"[^>]*>/, '').replace(/<title>[\s\S]*?<\/title>/, '').replace(/<meta (property="og:|name="twitter:)[^>]*>/g, '')
  .replace('<meta charset="utf-8">', '<meta charset="utf-8"><base href="/" data-site><!--INFO-->')
  .replace('</head>', `${OLD_LINKS}<link rel="stylesheet" href="app.css?v=${hash(css)}"><script src="app.js?v=${hash(js)}" defer></script></head>`);
for (const x of ['<!--INFO-->', '<main id="main" tabindex="-1"></main>', 'app.js?v=']) if (!frame.includes(x)) throw new Error('Page frame is missing ' + x);

// 2. Open the site in Chrome and save what each address shows.
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', woff2: 'font/woff2' };
const server = http.createServer((q, r) => {
  const f = path.join(OUT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  const ok = f.startsWith(OUT) && fs.existsSync(f) && fs.statSync(f).isFile();
  if (!ok && path.extname(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': ok ? TYPES[path.extname(f).slice(1)] || 'application/octet-stream' : 'text/html' });
  r.end(ok ? fs.readFileSync(f) : frame);
});
fs.rmSync(path.join(OUT, 'index.html'));
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1280, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.route((u) => !u.href.startsWith(base), (r) => r.abort());
await page.goto(base, { waitUntil: 'networkidle' }); // networkidle: the lists in data/*.json have been read
const routes = await page.evaluate(() => ['', 'space-robotics', 'about', 'facilities', 'join', 'search', ...routes.slice(1).map((r) => r.toLowerCase()),
  ...research.map((x) => 'research/' + x.id), ...projects.map((x) => 'projects/' + x.id), ...papers.map((x) => 'publications/' + x.id),
  ...team.map((x) => 'team/' + x.id), ...news.map((x) => 'news/' + x.id)]);

const capture = (route) => page.evaluate((route) => {
  history.replaceState(null, '', path(route));
  heroPlayed = false;
  const main = document.querySelector('#main'), keep = {};
  render();
  for (const id of ['projectList', 'paperList', 'paperCount', 'teamLead', 'teamList', 'galleryGrid', 'galleryCount']) { const e = document.getElementById(id); if (e) keep[id] = e.innerHTML; }
  // the page as written, before any script has touched it
  const real = bind; let html; bind = () => { html = main.innerHTML; }; render(); bind = real;
  const t = document.createElement('template'); t.innerHTML = html;
  for (const [id, h] of Object.entries(keep)) t.content.getElementById(id).innerHTML = h;
  for (const e of t.content.querySelectorAll('[data-rv],[data-l]')) { delete e.dataset.rv; delete e.dataset.l; }
  const d = document.createElement('div'); d.append(t.content);
  return { html: d.innerHTML, nav: document.querySelector('#navlinks').innerHTML, foot: document.querySelector('#footer').innerHTML, logo: document.querySelector('#logo').getAttribute('src'), info: pageInfo(route) };
}, route);

const build = (route, c) => {
  const i = c.info, url = WEB + (route ? route + '/' : ''), img = i.image || WEB + 'media/og-image.jpg';
  const data = (i.data || []).map((x) => ({ '@context': 'https://schema.org', ...x }));
  const head = `<title>${attr(i.title)}</title><meta name="description" content="${attr(i.description)}">`
    + (i.hide ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${attr(url)}">`)
    + `<meta property="og:site_name" content="SRGE Lab"><meta property="og:type" content="${i.type || 'website'}"><meta property="og:url" content="${attr(url)}"><meta property="og:title" content="${attr(i.title.replace(/ \| SRGE Lab$/, ''))}"><meta property="og:description" content="${attr(i.description)}"><meta property="og:image" content="${attr(img)}"><meta name="twitter:card" content="${i.type === 'profile' ? 'summary' : 'summary_large_image'}">`
    + (i.meta || []).map(([n, c]) => `<meta name="${attr(n)}" content="${attr(c)}">`).join('') // tags that Google Scholar reads on paper pages
    + data.map((x) => `<script type="application/ld+json">${JSON.stringify(x).replace(/</g, '\\u003c')}</script>`).join('');
  const own = route === '404' || route === 'search' ? '' : ` data-page="${attr(route || 'home')}"`; // tells app.js that the page is already drawn
  return frame.replace('<!--INFO-->', () => head)
    .replace('<main id="main" tabindex="-1"></main>', () => `<main id="main" tabindex="-1"${own}>${c.html}</main>`)
    .replace(/(id="navlinks"[^>]*>)/, (_, a) => a + c.nav).replace(/(id="footer">)/, (_, a) => a + c.foot)
    .replace('<a class="brand" href="#/"', '<a class="brand" href="/"').replace('<img id="logo"', `<img id="logo" src="${attr(c.logo)}"`);
};

const listed = [];
for (const route of routes) {
  const c = await capture(route);
  if (/^Page not found/.test(c.info.title) || !/<h1/.test(c.html)) throw new Error('Nothing to show at ' + route);
  write(path.join(route, 'index.html'), build(route, c));
  if (!c.info.hide) listed.push([route, c.info.date]);
}
const lost = await capture('404');
for (const r of OLD_PAGES) fs.rmSync(path.join(OUT, r + '.html'), { force: true });
write('404.html', build('404', lost).replace('</head>', () => `<script>var m=location.pathname.match(/^\\/(${OLD_PAGES.join('|')})\\.html$/);if(m)location.replace('/'+m[1]+'/')</script></head>`));
await browser.close();
server.close();
if (errors.length) throw new Error('The page reported errors: ' + errors.join('; '));

// 3. Page list for search engines, and forwarding from the old .html addresses.
write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
  + listed.map(([r, d]) => `<url><loc>${attr(encodeURI(WEB + (r ? r + '/' : '')))}</loc>${/^\d{4}-\d\d-\d\d$/.test(d || '') ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('\n') + '\n</urlset>\n');
write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${WEB}sitemap.xml\n`);
for (const r of routes) if (r && !r.includes('/') && fs.existsSync(path.join(OUT, r + '.html'))) throw new Error(`${r}.html would hide the page /${r}/`);

// 4. Check that every link inside the site leads to a page or file that exists.
const bad = new Set();
for (const r of [...routes, '404']) {
  const h = fs.readFileSync(path.join(OUT, r === '404' ? '404.html' : path.join(r, 'index.html')), 'utf8');
  for (const [, u] of h.replace(/<script[\s\S]*?<\/script>/g, '').matchAll(/\s(?:href|src)="([^"]*)"/g)) {
    if (/^(https?:|mailto:|data:|#main$)/.test(u) || !u) continue;
    if (u.startsWith('#')) { bad.add(`${r}: ${u}`); continue; }
    const p = path.join(OUT, decodeURIComponent(u.replace(/&amp;/g, '&').split(/[?#]/)[0]));
    if (!fs.existsSync(p) || (fs.statSync(p).isDirectory() && !fs.existsSync(path.join(p, 'index.html')))) bad.add(`${r}: ${u}`);
  }
}
if (bad.size) throw new Error('Broken links:\n' + [...bad].slice(0, 30).join('\n'));
console.log(`${routes.length} pages, ${listed.length} in the sitemap`);

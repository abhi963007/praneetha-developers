/**
 * Runs after `vite build`. Search engines and AI crawlers that do not run JavaScript
 * otherwise see an empty page, so every route is written out as a complete HTML file.
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const server = path.resolve('dist-server/entry-server.js');
const { ROUTES, notFoundHead, renderPage, sitemapXml, robotsTxt, llmsTxt } = await import(pathToFileURL(server));
const shell = fs.readFileSync('dist/index.html', 'utf8');

const HEAD = /<!--seo-->[\s\S]*?<!--\/seo-->/;
const ROOT = '<div id="root" class="page-wrapper"></div>';
if (!HEAD.test(shell) || !shell.includes(ROOT)) throw new Error('index.html is missing the SEO markers or #root');

const page = (head, body, extra = '') =>
  shell.replace(HEAD, () => head + extra).replace(ROOT, () => `<div id="root" class="page-wrapper">${body}</div>`);
const write = (file, text) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
};

// The hero is the largest thing on the home page, so the browser is told about it at once.
const PORTRAIT = '(max-width: 767px), (max-width: 1100px) and (orientation: portrait)';
const HERO = `
    <link rel="preload" as="image" href="/video/hero-lakshmi-launch-portrait.webp" media="${PORTRAIT}">
    <link rel="preload" as="image" href="/video/hero-lakshmi-launch.webp" media="(min-width: 1101px), (min-width: 768px) and (orientation: landscape)">`;

for (const route of ROUTES) {
  const { head, body } = renderPage(route);
  if (!/<h1[\s>]/.test(body)) throw new Error(`${route} rendered without a heading`);
  write(path.join('dist', route, 'index.html'), page(head, body, route === '/' ? HERO : ''));
}

// Unknown addresses: a real "not found" status, while the app still takes the visitor to the home page.
write('dist/404.html', page(notFoundHead(), ''));
write('dist/sitemap.xml', sitemapXml());
write('dist/robots.txt', robotsTxt());
write('dist/llms.txt', llmsTxt());
fs.rmSync('dist-server', { recursive: true, force: true });
console.log(`Pre-rendered ${ROUTES.length} pages`);

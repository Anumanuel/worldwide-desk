/**
 * Optional helper — NOT required to run the site.
 *
 * The header and footer markup is repeated in every page (so the site works as
 * plain static files). To change it once and update all pages:
 *   1. Edit partials/header.html or partials/footer.html
 *   2. Run:  node tools/sync-partials.mjs
 *
 * It replaces everything between the <!-- @header --> / <!-- /@header --> and
 * <!-- @footer --> / <!-- /@footer --> markers and marks the active nav link
 * with aria-current="page" based on the page's <body data-page="…">.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const header = readFileSync(join(root, 'partials/header.html'), 'utf8').trim();
const footer = readFileSync(join(root, 'partials/footer.html'), 'utf8').trim();
const pages = ['index.html', 'about.html', 'services.html', 'industries.html', 'contact.html'];

for (const file of pages) {
  const path = join(root, file);
  let html;
  try { html = readFileSync(path, 'utf8'); } catch { console.warn(`skip ${file} (not found)`); continue; }
  const page = (html.match(/<body[^>]*data-page="([^"]+)"/) || [])[1];
  const activeHeader = page
    ? header.replaceAll(`data-nav="${page}"`, `data-nav="${page}" aria-current="page"`)
    : header;
  html = html
    .replace(/<!-- @header -->[\s\S]*?<!-- \/@header -->/, `<!-- @header -->\n${activeHeader}\n<!-- /@header -->`)
    .replace(/<!-- @footer -->[\s\S]*?<!-- \/@footer -->/, `<!-- @footer -->\n${footer}\n<!-- /@footer -->`);
  writeFileSync(path, html);
  console.log(`synced ${file}${page ? ` (active: ${page})` : ''}`);
}

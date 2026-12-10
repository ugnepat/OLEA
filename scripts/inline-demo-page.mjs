/**
 * Turns the Vite build in dist-demo/ into ONE self-contained HTML file
 * (dist-demo/olea-demo.html): CSS and JavaScript inlined, so the
 * page works where it can't load its own script files (sandboxed previews).
 *   npm run build:demo-page
 */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const dir = 'dist-demo';
let html = readFileSync(join(dir, 'index.html'), 'utf8');
const read = (href) => readFileSync(join(dir, href.replace(/^\.\//, '')), 'utf8');

const scripts = [...html.matchAll(/<script type="module" crossorigin src="([^"]+)"><\/script>/g)];
const styles = [...html.matchAll(/<link rel="stylesheet" crossorigin href="([^"]+)">/g)];
if (scripts.length !== 1) throw new Error(`Expected one module script in index.html, found ${scripts.length}`);
const extraChunks = readdirSync(join(dir, 'assets')).filter((f) => f.endsWith('.js'));
if (extraChunks.length !== 1) throw new Error(`Expected a single JS chunk, found: ${extraChunks.join(', ')}`);

for (const [tag, href] of styles) html = html.replace(tag, () => `<style>\n${read(href)}\n</style>`);
const js = read(scripts[0][1]).replace(/<\/script/gi, '<\\/script');
html = html.replace(scripts[0][0], '');
html = html.replace('</body>', () => `<script type="module">\n${js}\n</script>\n</body>`);
html = html.replace(
  '</title>',
  '</title>\n    <meta name="claude:search" content="A clickable demo of OLEA, a calm marketing assistant for young companies: a landing page, then sign up, complete a three-step company onboarding, then explore a dashboard with Competitor Spy, Hook Feed, Lemonade events and Mentor Matching tabs. All data is sample or example data kept in the browser." />',
);

const out = join(dir, 'olea-demo.html');
writeFileSync(out, html);
console.log(`Wrote ${out} (${(Buffer.byteLength(html) / 1024).toFixed(0)} KB)`);

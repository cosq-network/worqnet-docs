// Builds user-manual/ into the package the WorqNET app ships (see Dockerfile).
//
//   node build.mjs [--source <user-manual>] [--out <dist>] [--version 1.2.3] [--commit <sha>]
//
// Package layout (formatVersion 1; raise it for any change the app would have to follow):
//   manifest.json                       modules and articles, with title, path, headings and sha256
//   chunks.json                         one entry per heading, for search
//   articles/index.html                 the manual's front page (user-manual/README.md)
//   articles/<module>/index.html        a module's front page (its README.md)
//   articles/<module>/<slug>.html       HTML fragments, no <html> or styling
//   images/<module>/<name>-<hash>.webp  safe to cache forever: a changed image gets a new name
//
// Links in the fragments start with /Help (articles) and /Help/images (images).
// Problems are reported by file and line. Errors stop the build; warnings do not.

import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import MarkdownIt from 'markdown-it';
import sharp from 'sharp';

export const FORMAT_VERSION = 1;
const BASE = '/Help';
const MAX_IMAGE_WIDTH = 1920;
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const ALERT = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/;

const posix = path.posix;
const sha256 = (data) => createHash('sha256').update(data).digest('hex');
const byName = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** GitHub's heading anchors, so links that work in the repository work in the app. */
function anchorFor(text, used) {
  const base = text.trim().toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s_-]/gu, '').replace(/\s/g, '-') || 'section';
  let anchor = base;
  for (let n = 1; used.has(anchor); n++) anchor = `${base}-${n}`;
  used.add(anchor);
  return anchor;
}

function plainText(inline) {
  return (inline.children ?? []).map((t) => {
    if (t.type === 'softbreak' || t.type === 'hardbreak') return ' ';
    if (t.type === 'image') return t.content;
    return t.type === 'text' || t.type === 'code_inline' ? t.content : '';
  }).join('').replace(/\s+/g, ' ').trim();
}

function createRenderer() {
  // html is on only so raw HTML can be found and refused; readPage() lets none through but <br> and comments.
  const md = new MarkdownIt({ html: true, linkify: false });
  md.renderer.rules.html_block = () => '';
  md.renderer.rules.html_inline = (tokens, i) => (/^<br/i.test(tokens[i].content) ? '<br>' : '');
  md.renderer.rules.table_open = () => '<div class="help-table"><table>\n';
  md.renderer.rules.table_close = () => '</table></div>\n';
  return md;
}

async function listFiles(root) {
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  return entries.filter((e) => e.isFile())
    .map((e) => path.relative(root, path.join(e.parentPath, e.name)).split(path.sep).join('/'))
    .sort(byName);
}

/** user-manual/people/staff-list.md -> people/staff-list; a README is its folder's front page. */
function pageId(file) {
  const withoutExtension = file.replace(/\.md$/, '');
  if (withoutExtension === 'README') return '';
  return withoutExtension.replace(/\/README$/, '');
}

function readPage(md, file, source, report) {
  const id = pageId(file);
  const isIndex = posix.basename(file) === 'README.md';
  if (/^\uFEFF?---\r?\n/.test(source)) report.error(file, 1, 'front matter is not supported');

  const env = {};
  const tokens = md.parse(source.replace(/^\uFEFF/, ''), env);
  const used = new Set();
  const page = { id, file, isIndex, title: '', headings: [], sections: [], links: [], images: [], tokens, env };
  let section = null;
  let line = 1;

  tokens.forEach((token, i) => {
    if (token.map) line = token.map[0] + 1;

    if (token.type === 'heading_open') {
      const level = Number(token.tag.slice(1));
      const text = plainText(tokens[i + 1]);
      const anchor = anchorFor(text, used);
      token.attrSet('id', anchor);
      if (!text) report.error(file, line, 'empty heading');
      if (level === 1) {
        if (page.title) report.error(file, line, 'more than one level 1 heading');
        else page.title = text;
      }
      page.headings.push({ level, text, anchor });
      section = { heading: text, anchor, level, text: [] };
      page.sections.push(section);
    }

    if (token.type === 'html_block' && !/^\s*<!--[\s\S]*-->\s*$/.test(token.content)) report.error(file, line, 'raw HTML is not supported');
    if (token.type === 'fence' || token.type === 'code_block') section?.text.push(token.content.trim());
    if (token.type !== 'inline') return;

    // GitHub alerts: "> [!NOTE]"
    if (tokens[i - 1]?.type === 'paragraph_open' && tokens[i - 2]?.type === 'blockquote_open') {
      const first = token.children[0];
      const alert = first?.type === 'text' && ALERT.exec(first.content);
      if (alert) {
        tokens[i - 2].attrSet('class', `help-${alert[1].toLowerCase()}`);
        first.content = first.content.slice(alert[0].length);
        if (!first.content && token.children[1]?.type === 'softbreak') token.children.splice(0, 2);
      }
    }

    for (const child of token.children) {
      if (child.type === 'link_open') page.links.push({ token: child, line });
      if (child.type === 'image') {
        if (!child.content.trim()) report.warn(file, line, 'image has no alt text');
        page.images.push({ token: child, line });
      }
      if (child.type === 'html_inline' && !/^(<br\s*\/?>|<!--[\s\S]*-->)$/i.test(child.content)) {
        report.error(file, line, 'raw HTML is not supported');
      }
    }
    if (section && tokens[i - 1]?.type !== 'heading_open') section.text.push(plainText(token));
  });

  if (!page.title) {
    if (isIndex) report.warn(file, 1, 'front page has no level 1 heading');
    else report.error(file, 1, 'no level 1 heading (it is the article title)');
  }
  if (!isIndex) {
    if (id.split('/').length !== 2) report.error(file, 1, 'articles belong directly in a module folder');
    if (!id.split('/').every((part) => SLUG.test(part))) report.error(file, 1, 'use lower-case-with-hyphens file and folder names');
  }
  return page;
}

/** Target of a relative link: { file, anchor }, both decoded; file is relative to the manual's root. */
function resolveTarget(fromFile, href) {
  const hash = href.indexOf('#');
  const target = decodeURIComponent(hash < 0 ? href : href.slice(0, hash));
  const anchor = hash < 0 ? '' : decodeURIComponent(href.slice(hash + 1));
  return { file: target ? posix.normalize(posix.join(posix.dirname(fromFile), target)) : fromFile, anchor };
}

function linkPages(pages, report) {
  const byFile = new Map(pages.map((p) => [p.file, p]));
  for (const page of pages) {
    page.linksTo = [];
    for (const { token, line } of page.links) {
      const href = token.attrGet('href') ?? '';
      if (/^(https|mailto):/i.test(href)) {
        if (/^https:/i.test(href)) { token.attrSet('target', '_blank'); token.attrSet('rel', 'noopener noreferrer'); }
        continue;
      }
      if (/^[a-z][a-z0-9+.-]*:|^\//i.test(href)) { report.error(page.file, line, `link must be relative or https: ${href}`); continue; }

      let target;
      try { target = resolveTarget(page.file, href); } catch { report.error(page.file, line, `malformed link: ${href}`); continue; }
      const to = byFile.get(target.file) ?? byFile.get(posix.join(target.file, 'README.md'));
      if (!to) { report.error(page.file, line, `link to a page that does not exist: ${href}`); continue; }
      if (target.anchor && !to.headings.some((h) => h.anchor === target.anchor)) {
        report.error(page.file, line, `link to a heading that does not exist: ${href}`);
        continue;
      }
      if (to !== page && !page.linksTo.includes(to.id)) page.linksTo.push(to.id);
      const hash = target.anchor ? `#${encodeURIComponent(target.anchor)}` : '';
      token.attrSet('href', to === page && hash ? hash : `${BASE}${to.id ? `/${to.id}` : ''}${hash}`);
    }
  }
}

async function convertImages(source, out, pages, imageFiles, report) {
  const known = new Set(imageFiles);
  const uses = new Map();
  for (const page of pages) {
    for (const { token, line } of page.images) {
      const src = token.attrGet('src') ?? '';
      let file;
      try { file = resolveTarget(page.file, src).file; } catch { file = ''; }
      // Compared with the listing, not the disk, so a wrong upper/lower case fails on Windows as it would on Linux.
      if (/^[a-z][a-z0-9+.-]*:|^\//i.test(src) || !known.has(file)) { report.error(page.file, line, `image does not exist: ${src}`); continue; }
      if (!uses.has(file)) uses.set(file, []);
      uses.get(file).push({ page, token });
    }
  }
  for (const file of imageFiles) if (!uses.has(file)) report.warn(file, 0, 'image is not used by any article');

  const queue = [...uses].sort((a, b) => byName(a[0], b[0]));
  const worker = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [file, places] = next;
      try {
        // sharp leaves out EXIF and other metadata unless asked to keep it.
        const { data, info } = await sharp(path.join(source, file))
          .rotate().resize({ width: MAX_IMAGE_WIDTH, withoutEnlargement: true })
          .webp({ quality: 85 }).toBuffer({ resolveWithObject: true });
        const module = file.split('/')[0];
        const name = `images/${module}/${posix.basename(file, posix.extname(file))}-${sha256(data).slice(0, 10)}.webp`;
        await mkdir(path.join(out, 'images', module), { recursive: true });
        await writeFile(path.join(out, name), data);
        for (const { page, token } of places) {
          token.attrSet('src', `${BASE}/${name}`);
          token.attrSet('width', String(info.width));
          token.attrSet('height', String(info.height));
          token.attrSet('loading', 'lazy');
          (page.imagePaths ??= []).push(name);
        }
      } catch {
        report.error(file, 0, 'image could not be read');
      }
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));
}

export async function buildManual({ source, out, version = '0.0.0-dev', commit = 'unknown' }) {
  const problems = [];
  const report = {
    error: (file, line, message) => problems.push({ severity: 'error', file, line, message }),
    warn: (file, line, message) => problems.push({ severity: 'warning', file, line, message }),
  };

  const files = await listFiles(source);
  const md = createRenderer();
  const pages = [];
  for (const file of files.filter((f) => f.endsWith('.md'))) {
    pages.push(readPage(md, file, await readFile(path.join(source, file), 'utf8'), report));
  }
  if (!pages.some((p) => !p.isIndex)) report.error('.', 0, 'no articles found');
  linkPages(pages, report);

  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  await convertImages(source, out, pages, files.filter((f) => /\.(png|jpe?g|webp|gif)$/i.test(f)), report);

  problems.sort((a, b) => byName(a.file, b.file) || a.line - b.line);
  const result = { problems, pages: pages.length, ok: !problems.some((p) => p.severity === 'error') };
  if (!result.ok) { await rm(out, { recursive: true, force: true }); return result; }

  const articles = [];
  const chunks = [];
  for (const page of pages) {
    const html = md.renderer.render(page.tokens, md.options, page.env);
    const htmlPath = `articles/${page.isIndex ? posix.join(page.id, 'index') : page.id}.html`;
    await mkdir(path.dirname(path.join(out, htmlPath)), { recursive: true });
    await writeFile(path.join(out, htmlPath), html);
    page.entry = { id: page.id, title: page.title, path: htmlPath, sha256: sha256(html) };
    if (page.isIndex) continue;

    articles.push({
      ...page.entry, module: page.id.split('/')[0], headings: page.headings,
      images: [...new Set(page.imagePaths ?? [])].sort(byName),
      linksTo: page.linksTo,
    });
    for (const section of page.sections) {
      const text = section.text.filter(Boolean).join('\n');
      if (text) chunks.push({ id: `${page.id}#${section.anchor}`, article: page.id, title: page.title, heading: section.heading, anchor: section.anchor, text });
    }
  }

  const moduleKeys = [...new Set(articles.map((a) => a.module))].sort(byName);
  const modules = moduleKeys.map((key) => {
    const index = pages.find((p) => p.isIndex && p.id === key);
    // The module's README decides the order; articles it does not link to follow by name.
    const ids = articles.filter((a) => a.module === key).map((a) => a.id);
    const listed = (index?.linksTo ?? []).filter((id) => ids.includes(id));
    return {
      key, title: index?.title || key[0].toUpperCase() + key.slice(1).replaceAll('-', ' '),
      path: index?.entry.path ?? null, articles: [...listed, ...ids.filter((id) => !listed.includes(id))],
    };
  });
  const home = pages.find((p) => p.id === '');
  const manifest = { formatVersion: FORMAT_VERSION, version, commit, home: home?.entry.path ?? null, modules, articles };
  await writeFile(path.join(out, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  await writeFile(path.join(out, 'chunks.json'), JSON.stringify(chunks, null, 2) + '\n');
  return { ...result, manifest, chunks };
}

async function main() {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const { values } = parseArgs({
    options: {
      source: { type: 'string', default: path.join(here, '../../user-manual') },
      out: { type: 'string', default: path.join(here, 'dist') },
      version: { type: 'string' },
      commit: { type: 'string' },
    },
  });
  const result = await buildManual({ ...values, source: path.resolve(values.source), out: path.resolve(values.out) });
  for (const p of result.problems) {
    console.log(`${p.severity}: ${p.file}${p.line ? `:${p.line}` : ''}: ${p.message}`);
  }
  const errors = result.problems.filter((p) => p.severity === 'error').length;
  console.log(`${result.pages} pages, ${errors} errors, ${result.problems.length - errors} warnings`);
  if (!result.ok) process.exit(1);
  console.log(`Package ${result.manifest.version}: ${result.manifest.articles.length} articles, ${result.chunks.length} search sections -> ${path.resolve(values.out)}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();

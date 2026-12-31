import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import sharp from 'sharp';
import { buildManual } from './build.mjs';

async function build(t, files) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'manual-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const source = path.join(root, 'src');
  const out = path.join(root, 'out');
  for (const [name, content] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(source, name)), { recursive: true });
    await writeFile(path.join(source, name), content);
  }
  const result = await buildManual({ source, out, version: '1.2.3', commit: 'abc' });
  return { ...result, out, read: (name) => readFile(path.join(out, name), 'utf8') };
}

const png = (width = 40) => sharp({ create: { width, height: 20, channels: 3, background: '#4338CA' } })
  .withExif({ IFD0: { Artist: 'Someone Private' } }).png().toBuffer();
const errors = (result) => result.problems.filter((p) => p.severity === 'error').map((p) => `${p.file}:${p.line} ${p.message}`);

test('builds articles, front pages, links, manifest and search sections', async (t) => {
  const r = await build(t, {
    'README.md': '# Manual\n\n[People](people/README.md)\n',
    'people/README.md': '# People module\n\n- [Teams](team-list.md)\n- [Staff](staff-list.md)\n',
    'people/staff-list.md': '# Staff list\n\nIntro.\n\n## Add & edit\n\nPress **Add**.\n\n![The list](images/a.png)\n\n[Teams](./team-list.md#find-a-team) [here](#add--edit)\n\n| A | B |\n|---|---|\n| 1 | 2 |\n',
    'people/team-list.md': '# Team list\n\n## Find a team\n\nSearch.\n',
    'people/zebra.md': '# Zebra\n\nNot in the README.\n',
    'people/images/a.png': await png(),
  });
  assert.deepEqual(errors(r), []);
  assert.equal(r.manifest.version, '1.2.3');
  assert.equal(r.manifest.home, 'articles/index.html');
  assert.deepEqual(r.manifest.modules, [{ key: 'people', title: 'People module', path: 'articles/people/index.html', articles: ['people/team-list', 'people/staff-list', 'people/zebra'] }]);

  const html = await r.read('articles/people/staff-list.html');
  assert.match(html, /<h2 id="add--edit">/);
  assert.match(html, /href="\/Help\/people\/team-list#find-a-team"/);
  assert.match(html, /href="#add--edit"/);
  assert.match(html, /<div class="help-table"><table>/);
  const image = /src="\/Help\/(images\/people\/a-[0-9a-f]{10}\.webp)" alt="The list" width="40" height="20" loading="lazy"/.exec(html);
  assert.ok(image, html);
  assert.match(await r.read('articles/people/index.html'), /href="\/Help\/people\/team-list"/);
  assert.match(await r.read('articles/index.html'), /href="\/Help\/people"/);

  const staff = r.chunks.filter((c) => c.article === 'people/staff-list');
  assert.deepEqual(staff.map((c) => c.id), ['people/staff-list#staff-list', 'people/staff-list#add--edit']);
  assert.match(staff[1].text, /Press Add\./);
});

test('images lose their metadata and are never wider than 1920', async (t) => {
  const r = await build(t, { 'people/a.md': '# A\n\n![x](images/a.png)\n', 'people/images/a.png': await png(3000) });
  const [name] = await readdir(path.join(r.out, 'images/people'));
  const meta = await sharp(await readFile(path.join(r.out, 'images/people', name))).metadata();
  assert.equal(meta.width, 1920);
  assert.equal(meta.exif, undefined);
});

test('the same input gives the same package', async (t) => {
  const files = { 'people/a.md': '# A\n\n![x](images/a.png)\n', 'people/images/a.png': await png() };
  const [one, two] = [await build(t, files), await build(t, files)];
  assert.equal(await one.read('manifest.json'), await two.read('manifest.json'));
});

test('reports broken content by file and line and writes no package', async (t) => {
  const r = await build(t, {
    'people/a.md': '# A\n\n[x](gone.md)\n\n[x](b.md#gone)\n\n![x](images/Pic.png)\n\n<script>alert(1)</script>\n\nhi <b>bold</b>\n\n[x](http://example.com)\n',
    'people/b.md': 'No title\n',
    'people/Bad Name.md': '# Bad\n',
    'people/images/pic.png': await png(),
  });
  assert.equal(r.ok, false);
  const found = errors(r);
  for (const expected of [
    'people/a.md:3 link to a page', 'people/a.md:5 link to a heading', 'people/a.md:7 image does not exist',
    'people/a.md:9 raw HTML', 'people/a.md:11 raw HTML', 'people/a.md:13 link must be relative or https',
    'people/b.md:1 no level 1 heading', 'people/Bad Name.md:1 use lower-case',
  ]) assert.ok(found.some((e) => e.startsWith(expected)), `${expected} in ${found.join('\n')}`);
  await assert.rejects(readdir(r.out));
});

test('comments are dropped, <br> is kept, script links stay text, alerts get a class', async (t) => {
  const r = await build(t, { 'people/a.md': '# A\n\n<!-- secret -->\n\none<br/>two\n\n[x](javascript:alert(1))\n\n> [!WARNING]\n> Careful.\n' });
  assert.deepEqual(errors(r), []);
  const html = await r.read('articles/people/a.html');
  assert.doesNotMatch(html, /secret|href="javascript|\[!WARNING\]/);
  assert.match(html, /one<br>two/);
  assert.match(html, /<blockquote class="help-warning">\s*<p>Careful\./);
});

test('an empty manual is an error', async (t) => {
  const r = await build(t, { 'README.md': '# Manual\n' });
  assert.equal(r.ok, false);
});

test('a front page without a title is a warning and the folder names the module', async (t) => {
  const r = await build(t, { 'people/README.md': 'Hello\n', 'people/a.md': '# A\n' });
  assert.equal(r.ok, true);
  assert.equal(r.problems.length, 1);
  assert.equal(r.manifest.modules[0].title, 'People');
});

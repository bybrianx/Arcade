import test from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdir, mkdtemp, readFile, realpath, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { build } from '../scripts/build.mjs';

async function fixture(t) {
  const temp = await realpath(tmpdir());
  const root = await mkdtemp(join(temp, 'arcade-test-'));
  t.after(async () => {
    assert.equal(await realpath(root), root);
    await rm(root, { recursive: true });
  });
  await mkdir(join(root, 'games'));
  await cp(new URL('../index.html', import.meta.url), join(root, 'index.html'));
  await cp(new URL('../assets/', import.meta.url), join(root, 'assets'), { recursive: true });
  return root;
}

async function addGame(root, folder, fields = {}) {
  const dir = join(root, 'games', folder);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, 'index.html'), '<title>Test</title>');
  const data = { name: folder, description: 'A test game', ...fields };
  await writeFile(join(dir, 'game.json'), JSON.stringify(data));
  return dir;
}

test('an empty catalog works and draft games stay out of the output', async t => {
  const root = await fixture(t);
  const draft = join(root, 'games', 'draft');
  await mkdir(draft);
  await writeFile(join(draft, 'index.html'), 'draft');
  assert.deepEqual(await build(root), []);
  await assert.rejects(readFile(join(root, 'dist', 'games', 'draft', 'index.html')), { code: 'ENOENT' });
});

test('discovers independent games, encodes URLs and removes unpublished games on rebuild', async t => {
  const root = await fixture(t);
  const dir = await addGame(root, 'B #2', {
    entry: 'app/play.html', icon: 'app/my icon.svg', categories: ['Puzzle', 'Speed', 'Puzzle']
  });
  await mkdir(join(dir, 'app'));
  await writeFile(join(dir, 'app/play.html'), '<title>Standalone</title>');
  await writeFile(join(dir, 'app/my icon.svg'), '<svg/>');
  await writeFile(join(dir, '.env'), 'excluded');
  await addGame(root, 'A');
  const games = await build(root);
  assert.deepEqual(games.map(game => game.name), ['A', 'B #2']);
  assert.equal(games[0].url, './games/A/index.html');
  assert.equal(games[0].icon, 'controller');
  assert.equal(games[1].url, './games/B%20%232/app/play.html');
  assert.equal(games[1].image, './games/B%20%232/app/my%20icon.svg');
  assert.deepEqual(games[1].categories, ['Puzzle', 'Speed']);
  const copy = join(root, 'dist', 'games', 'B #2');
  assert.equal(await readFile(join(copy, 'app/play.html'), 'utf8'), '<title>Standalone</title>');
  await assert.rejects(readFile(join(copy, '.env')), { code: 'ENOENT' });
  await rename(join(dir, 'game.json'), join(dir, 'draft.json'));
  assert.equal((await build(root)).length, 1);
  await assert.rejects(readFile(join(copy, 'app/play.html')), { code: 'ENOENT' });
});

test('catalog text survives HTML and replacement syntax unchanged', async t => {
  const root = await fixture(t);
  const description = '</script><script>hello</script> $& $$';
  await addGame(root, 'sample', { description });
  await build(root);
  const html = await readFile(join(root, 'dist/index.html'), 'utf8');
  const json = html.match(/<script id="catalog" type="application\/json">([\s\S]*?)<\/script>/)[1];
  assert.equal(JSON.parse(json)[0].description, description);
});

test('invalid manifests fail with the game folder and preserve the previous build', async t => {
  const root = await fixture(t);
  await build(root);
  const before = await readFile(join(root, 'dist/index.html'), 'utf8');
  for (const bad of [{ entry: '../index.html' }, { entry: 'Index.html' }, { icon: 'missing.svg' },
                     { name: '' }, { color: 'unknown' }, { categories: 'Puzzle' }]) {
    await addGame(root, 'invalid', bad);
    await assert.rejects(build(root), /games\/invalid\/game.json/);
  }
  assert.equal(await readFile(join(root, 'dist/index.html'), 'utf8'), before);
});

test('does not overwrite an unrelated dist directory', async t => {
  const root = await fixture(t);
  await mkdir(join(root, 'dist'));
  await assert.rejects(build(root), /unrecognized dist/);
});

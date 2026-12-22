const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const tar = require('tar');

test('Metro reads dimensions from an image asset', async () => {
  const { getAssetData } = require('metro/src/Assets');
  const asset = await getAssetData(path.resolve('assets/icon.png'), 'assets/icon.png', [], 'ios', '/assets');
  assert.ok(asset.width > 0);
  assert.ok(asset.height > 0);
});

test('simple-plist can read and write XML property lists', () => {
  const plist = require('simple-plist');
  const data = { name: 'sample', enabled: true, count: 42 };
  assert.deepEqual(plist.parse(plist.stringify(data)), data);
});

test('Expo CLI extracts npm tarballs using the upgraded tar package', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'expo-tar-test-'));
  try {
    const source = path.join(root, 'source');
    const output = path.join(root, 'output');
    const archive = path.join(root, 'sample.tgz');
    await fs.mkdir(path.join(source, 'package'), { recursive: true });
    await fs.writeFile(path.join(source, 'package', 'HelloWorld.txt'), 'Hello App Display Name');
    await fs.writeFile(path.join(source, 'package', 'gitignore'), 'ignored');
    await fs.writeFile(path.join(source, 'package', 'image.png'), Buffer.from([0, 255, 42]));
    await tar.create({ cwd: source, file: archive, gzip: true }, ['package']);
    const { extractLocalNpmTarballAsync } = require('@expo/cli/build/src/utils/npm');
    await extractLocalNpmTarballAsync(archive, { cwd: output, name: 'Example App' });
    assert.equal(await fs.readFile(path.join(output, 'ExampleApp.txt'), 'utf8'), 'Example App');
    assert.equal(await fs.readFile(path.join(output, '.gitignore'), 'utf8'), 'ignored');
    assert.deepEqual(await fs.readFile(path.join(output, 'image.png')), Buffer.from([0, 255, 42]));
    const fallbackOutput = path.join(root, 'fallback');
    await fs.mkdir(fallbackOutput);
    const platform = process.platform;
    try {
      Object.defineProperty(process, 'platform', { value: 'win32' });
      await require('@expo/cli/build/src/utils/tar').extractAsync(archive, fallbackOutput);
    } finally {
      Object.defineProperty(process, 'platform', { value: platform });
    }
    assert.equal(await fs.readFile(path.join(fallbackOutput, 'package', 'HelloWorld.txt'), 'utf8'), 'Hello App Display Name');
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

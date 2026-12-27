import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { inflateSync } from 'node:zlib';
import { PNG_ICONS, renderIconPng } from './iconPng';

const root = new URL('../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8');

const manifest = JSON.parse(read('public/manifest.webmanifest')) as {
  name: string;
  start_url: string;
  scope: string;
  display: string;
  theme_color: string;
  background_color: string;
  icons: { src: string; sizes: string; type: string }[];
};

test('the icon SVG renders to a valid opaque PNG with the game colors', () => {
  const size = 512;
  const png = renderIconPng(read('public/icons/icon.svg'), size);
  assert.equal(png.subarray(1, 4).toString('latin1'), 'PNG');
  assert.equal(png.readUInt32BE(16), size);
  assert.equal(png.readUInt32BE(20), size);

  // The signature (8 bytes) and IHDR (25) come first, then the single IDAT chunk.
  const idatLength = png.readUInt32BE(33);
  assert.equal(png.subarray(37, 41).toString('latin1'), 'IDAT');
  const rows = inflateSync(png.subarray(41, 41 + idatLength));
  assert.equal(rows.length, size * (1 + size * 3));
  const pixel = (x: number, y: number) => {
    const offset = y * (1 + size * 3) + 1 + x * 3;
    return rows.subarray(offset, offset + 3).toString('hex');
  };
  assert.equal(pixel(0, 0), '0d221c');
  assert.equal(pixel(511, 511), '0d221c');
  assert.equal(pixel(256, 150), 'e5a93c');
});

test('an SVG feature the renderer does not know is an error, not a broken icon', () => {
  const svg = '<svg viewBox="0 0 8 8"><path d="M0 0" fill="#000000" /></svg>';
  assert.throws(() => renderIconPng(svg, 8), /Unsupported icon element/);
});

test('the manifest works under a subpath and every icon it lists is published', () => {
  assert.equal(manifest.name, 'Atlas das Águas');
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.equal(manifest.display, 'fullscreen');
  for (const icon of manifest.icons) {
    const generated = PNG_ICONS.find((png) => png.fileName === icon.src);
    if (generated) assert.equal(icon.sizes, `${generated.size}x${generated.size}`);
    else assert.ok(existsSync(new URL(`public/${icon.src}`, root)), icon.src);
  }
});

test('index.html links the manifest, the touch icon and the same theme color', () => {
  const html = read('index.html');
  assert.match(html, /rel="manifest" href="\/manifest\.webmanifest"/);
  assert.match(html, /viewport-fit=cover/);
  assert.ok(html.includes(`name="theme-color" content="${manifest.theme_color}"`));
  const touchIcon = html.match(/rel="apple-touch-icon" href="\.\/([^"]+)"/)?.[1];
  assert.ok(PNG_ICONS.some((png) => png.fileName === touchIcon));
});

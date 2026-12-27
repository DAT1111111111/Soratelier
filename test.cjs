'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ipv = require('./studio/ipv.js');
const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const version = require('./windows/package.json').version;

assert.equal(ipv.crc(ipv.bytes('123456789')), 0xcbf43926);
assert.throws(() => ipv.parse(new Uint8Array()), /nonempty/);
assert.throws(() => ipv.parse(new Uint8Array(32)), /uncompressed/);
assert.equal(require('./windows/package-lock.json').version, version);
assert.equal(require('./windows/package.json').license, 'MIT');
assert.ok(read('android/AndroidManifest.xml').includes('android:versionName="' + version + '"'));

for (const name of ['Soratelier.html', 'android/build/index.html', 'windows/app/index.html']) {
  const page = read('out/' + name);
  assert(!page.includes('/* CODE */') && !page.includes('/* STYLE */') && !page.includes('/* APPEARANCE */'));
  const start = page.indexOf('const Appearance =');
  assert(start > 0 && start < page.indexOf('<style>'), name + ' must apply the theme before paint');
  assert(page.includes(':root[data-theme=dark]') && page.includes('Soratelier.appearance'));
  assert(!/@(plane|harbour|bloom|pond|lantern)@/.test(page));
  const scripts = [...page.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)];
  assert(scripts.some(m => m[1].length > 500000));
  for (const m of scripts) new vm.Script(m[1], {filename: name});
  for (const feature of ['StudioKit', 'LayerFX', 'Gradients', 'ColorStudio', 'Lantern']) {
    assert(page.includes(feature), name + ' missing ' + feature);
  }
  if (name.startsWith('windows')) assert(page.includes('connectDesktop()'));
  assert.equal(page.includes('<html lang="en" data-mobile>'), name.startsWith('android'));
  console.log('OK', version, name);
}

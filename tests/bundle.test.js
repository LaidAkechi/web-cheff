// tests/bundle.test.js — mini-bundler import contract + syntax check of the generated bundles. Owner: devops.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';
import { bundle, parseModule, BundleError } from '../src/core/bundle.js';
import { buildTo, tmp, FIXTURE, SITE, ROOT } from './_helpers.js';

function project(files) {
  const dir = tmp('web-bundle-');
  for (const [name, src] of Object.entries(files)) {
    mkdirSync(join(dir, name, '..'), { recursive: true });
    writeFileSync(join(dir, name), src);
  }
  return dir;
}
const BOOT = "export function define(n, f) { (globalThis.__defs ||= []).push(n); }\nexport function start() { globalThis.__started = true; }\n";

describe('contrato de imports', () => {
  it('acepta import { a, b } relativos, ordena dependencias primero y añade start()', () => {
    const dir = project({
      'boot.js': BOOT,
      'lib/x.js': 'export function sum(a, b) { return a + b; }\nexport const K = 2;\n',
      'modules/m.js': "import { define } from '../boot.js';\nimport {\n  sum,\n  K\n} from '../lib/x.js';\ndefine('m', () => sum(1, K));\nglobalThis.__sum = sum(1, K);\n",
    });
    const { code, files } = bundle([join(dir, 'boot.js'), join(dir, 'modules/m.js')], { root: dir });
    assert.deepEqual(files, ['boot.js', 'lib/x.js', 'modules/m.js']);
    assert.doesNotMatch(code, /^\s*(import|export)\b/m);
    assert.match(code, /^\(function \(\) \{\n'use strict';/);
    assert.match(code, /start\(\);\n\}\)\(\);\n$/);
    const ctx = vm.createContext({});
    new vm.Script(code).runInContext(ctx);
    assert.equal(ctx.__sum, 3);
    assert.equal(ctx.__started, true);
    assert.deepEqual([...ctx.__defs], ['m']);
  });

  const bad = [
    ['default import', "import x from './boot.js';"],
    ['namespace import', "import * as b from './boot.js';"],
    ['alias con as', "import { define as d } from './boot.js';"],
    ['bare specifier', "import { x } from 'lodash';"],
    ['sin .js', "import { define } from './boot';"],
    ['side-effect import', "import './boot.js';"],
    ['import dinámico', "const m = import('./boot.js');"],
    ['export default', 'export default function () {}'],
    ['export { }', 'const a = 1;\nexport { a };'],
    ['export * from', "export * from './boot.js';"],
    ['require()', "const fs = require('fs');"],
    ['import.meta', 'const u = import.meta.url;'],
    ['nombre no exportado', "import { nope } from './boot.js';"],
    ['fichero inexistente', "import { a } from './ghost.js';"],
  ];
  for (const [name, src] of bad) {
    it(`rechaza: ${name}`, () => {
      const dir = project({ 'boot.js': BOOT, 'm.js': src + '\n' });
      assert.throws(() => bundle([join(dir, 'boot.js'), join(dir, 'm.js')], { root: dir }), BundleError);
    });
  }

  it('rechaza nombres de nivel superior duplicados entre ficheros', () => {
    const dir = project({ 'boot.js': BOOT, 'a.js': 'function helper() {}\n', 'b.js': 'const helper = 1;\n' });
    assert.throws(() => bundle([join(dir, 'boot.js'), join(dir, 'a.js'), join(dir, 'b.js')], { root: dir }), /duplicado "helper"/);
  });

  it('rechaza ciclos de imports', () => {
    const dir = project({ 'boot.js': BOOT, 'a.js': "import { b } from './b.js';\nexport function a() {}\n", 'b.js': "import { a } from './a.js';\nexport function b() {}\n" });
    assert.throws(() => bundle([join(dir, 'boot.js'), join(dir, 'a.js')], { root: dir }), /ciclo/);
  });

  it('los comentarios con "import" no cuentan y las URLs con // sobreviven', () => {
    const dir = project({ 'boot.js': BOOT, 'm.js': "// import x from 'y'\n/* export default */\nconst url = 'https://wa.me/34';\nglobalThis.__u = url;\n" });
    const { code } = bundle([join(dir, 'boot.js'), join(dir, 'm.js')], { root: dir });
    const ctx = vm.createContext({});
    new vm.Script(code).runInContext(ctx);
    assert.equal(ctx.__u, 'https://wa.me/34');
  });
});

describe('src/lib: puro (sin imports) y compatible con el bundler', () => {
  const dir = join(ROOT, 'src', 'lib');
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.js'))) {
    it(`src/lib/${f}`, () => {
      const m = parseModule(join(dir, f), ROOT);
      assert.deepEqual(m.imports, [], 'src/lib no puede importar nada');
      assert.ok(!/\b(document|window|process|require)\b/.test(readFileSync(join(dir, f), 'utf8').replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, '')), 'sin DOM ni APIs de Node');
    });
  }
});

for (const [name, siteDir] of [['fixture mini-site', FIXTURE], ['sites/mazicheff', SITE]]) {
  it(`bundle de ${name}: vm.Script y node --check`, async () => {
    const r = await buildTo(siteDir);
    for (const f of [r.assets.js, r.assets.theme]) {
      const file = join(r.outDir, f);
      const code = readFileSync(file, 'utf8');
      assert.doesNotThrow(() => new vm.Script(code, { filename: f }), f);
      const chk = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
      assert.equal(chk.status, 0, chk.stderr);
      assert.doesNotMatch(code, /^\s*(import|export)\s/m, `${f} conserva import/export`);
    }
    const js = readFileSync(join(r.outDir, r.assets.js), 'utf8');
    assert.match(js, /'use strict'/);
    assert.match(js, /\nstart\(\);\n\}\)\(\);\n$/);
  });
}

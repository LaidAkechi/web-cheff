// src/core/bundle.js — mini-bundler: static ESM sources → one classic 'use strict' IIFE.
// Owner: devops.
//
// Contract (DECISIONS §3):
//   - only `import { a, b } from './rel.js'` (static, relative, named, no `as`, no default, no `* as`)
//   - no dynamic import(), no `export default`, no `export { … }`, no `export * from`
//   - top-level names must be unique across all bundled files (they share one scope)
// Files are ordered topologically (dependencies first, otherwise entry order), imports are removed,
// the `export ` keyword is stripped, everything is wrapped in an IIFE and `start();` is appended.
import { existsSync } from 'node:fs';
import { dirname, resolve, relative, sep } from 'node:path';
import { readText } from './assets.js';

const IMPORT_RE = /^[ \t]*import\s*\{([^}]*)\}\s*from\s*(['"])([^'"]+)\2\s*;?[ \t]*$/gm;
const TOP_DECL_RE = /^(?:export\s+)?(?:async\s+)?(?:function\s*\*?|class|const|let|var)\s+([A-Za-z_$][\w$]*)/gm;
const EXPORT_DECL_RE = /^export\s+(?=(?:async\s+)?function|class|const|let|var)/gm;

export class BundleError extends Error {}

function rel(root, file) {
  return relative(root, file).split(sep).join('/');
}

/** Parse one source file → { imports:[{names, spec, file}], exports:Set, decls:[name], body } */
export function parseModule(file, root = process.cwd()) {
  const src = readText(file);
  const where = rel(root, file);
  const imports = [];
  for (const m of src.matchAll(IMPORT_RE)) {
    const names = m[1].split(',').map((s) => s.trim()).filter(Boolean);
    for (const n of names) {
      if (!/^[A-Za-z_$][\w$]*$/.test(n)) throw new BundleError(`${where}: import no permitido "{ ${m[1].trim()} }" (sin "as"; solo nombres)`);
    }
    const spec = m[3];
    if (!spec.startsWith('./') && !spec.startsWith('../')) throw new BundleError(`${where}: import no relativo "${spec}" (solo './x.js' o '../x.js')`);
    if (!spec.endsWith('.js')) throw new BundleError(`${where}: import "${spec}" debe terminar en .js`);
    const target = resolve(dirname(file), spec);
    if (!existsSync(target)) throw new BundleError(`${where}: no existe el import "${spec}"`);
    imports.push({ names, spec, file: target });
  }
  let body = src.replace(IMPORT_RE, '');
  const strippedComments = stripComments(body);
  // Anything import-like that survived is forbidden.
  const bad = [
    [/^[ \t]*import\b(?!\s*\()/m, 'import con forma no permitida (default, * as, side-effect o multilínea con "as")'],
    [/\bimport\s*\(/, 'import() dinámico'],
    [/^[ \t]*export\s+default\b/m, 'export default'],
    [/^[ \t]*export\s*\{/m, 'export { … }'],
    [/^[ \t]*export\s*\*/m, 'export * from'],
    [/\bimport\.meta\b/, 'import.meta'],
    [/\brequire\s*\(/, 'require()'],
  ];
  for (const [re, what] of bad) {
    if (re.test(strippedComments)) throw new BundleError(`${where}: ${what} no está permitido en el código de cliente`);
  }
  const exports = new Set();
  for (const m of body.matchAll(/^export\s+(?:async\s+)?(?:function\s*\*?|class|const|let|var)\s+([A-Za-z_$][\w$]*)/gm)) exports.add(m[1]);
  const decls = [...body.matchAll(TOP_DECL_RE)].map((m) => m[1]);
  body = stripComments(body.replace(EXPORT_DECL_RE, ''));
  return { file, where, imports, exports, decls, body };
}

/** Remove whole-line // comments and block comments that start a line. Conservative on purpose. */
function stripComments(src) {
  return src
    .replace(/^[ \t]*\/\*[\s\S]*?\*\/[ \t]*\n?/gm, '')
    .replace(/^[ \t]*\/\/.*\n?/gm, '')
    .replace(/\n{3,}/g, '\n\n');
}

/**
 * Bundle entry files (absolute paths, boot.js first). Returns { code, files:[relative paths] }.
 * Throws BundleError on any contract violation.
 */
export function bundle(entries, { root = process.cwd() } = {}) {
  const mods = new Map();
  const order = [];
  const visiting = new Set();
  function visit(file, chain) {
    const key = resolve(file);
    if (mods.has(key) && !visiting.has(key)) return;
    if (visiting.has(key)) throw new BundleError(`ciclo de imports: ${[...chain, key].map((f) => rel(root, f)).join(' → ')}`);
    if (!existsSync(key)) throw new BundleError(`no existe ${rel(root, key)}`);
    visiting.add(key);
    const m = parseModule(key, root);
    mods.set(key, m);
    for (const imp of m.imports) visit(imp.file, [...chain, key]);
    visiting.delete(key);
    order.push(m);
  }
  for (const e of entries) visit(e, []);

  // Imported names must be exported by the target.
  for (const m of order) {
    for (const imp of m.imports) {
      const target = mods.get(resolve(imp.file));
      for (const n of imp.names) {
        if (!target.exports.has(n)) throw new BundleError(`${m.where}: "${n}" no se exporta en ${target.where}`);
      }
    }
  }
  // Unique top-level names across the shared IIFE scope.
  const owner = new Map();
  for (const m of order) {
    for (const n of m.decls) {
      if (owner.has(n) && owner.get(n) !== m.where) throw new BundleError(`nombre de nivel superior duplicado "${n}" en ${owner.get(n)} y ${m.where}`);
      owner.set(n, m.where);
    }
  }
  const parts = order.map((m) => `// ${m.where}\n${m.body.trim()}\n`);
  const code = `(function () {\n'use strict';\n${parts.join('\n')}\nstart();\n})();\n`;
  return { code, files: order.map((m) => m.where) };
}

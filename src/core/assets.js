// src/core/assets.js — content hashing, deterministic copies, sizes. Owner: devops.
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { readdirSync, statSync, mkdirSync, copyFileSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { join, dirname, relative, sep } from 'node:path';

export function sha256(content) {
  return createHash('sha256').update(content).digest('hex');
}

export function gzipSize(content) {
  return gzipSync(Buffer.isBuffer(content) ? content : Buffer.from(content), { level: 9 }).length;
}

export function writeFile(file, content) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}

/** Write `assets/<name>.<hash8><ext>` and return its dist-relative POSIX path. */
export function writeHashed(outDir, name, ext, content) {
  const path = `assets/${name}.${sha256(content).slice(0, 8)}${ext}`;
  writeFile(join(outDir, path), content);
  return path;
}

/** All files under dir, sorted, as POSIX paths relative to dir. */
export function walk(dir, base = dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir).sort()) {
    if (name.startsWith('.')) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, base, out);
    else out.push(relative(base, p).split(sep).join('/'));
  }
  return out;
}

/** Copy a directory tree (sorted, skips dotfiles). filter(relPath) → boolean. Returns copied rel paths. */
export function copyTree(src, dest, filter = () => true) {
  const copied = [];
  for (const rel of walk(src)) {
    if (!filter(rel)) continue;
    const to = join(dest, rel);
    mkdirSync(dirname(to), { recursive: true });
    copyFileSync(join(src, rel), to);
    copied.push(rel);
  }
  return copied;
}

export function readText(file) {
  return readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
}

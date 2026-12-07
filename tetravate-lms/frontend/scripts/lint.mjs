import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { transform } from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const srcRoot = path.resolve(__dirname, '../src');

const disallowedTsFiles = [];
const jsFiles = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      disallowedTsFiles.push(path.relative(srcRoot, full));
    } else if (/\.(js|jsx)$/.test(entry.name)) {
      jsFiles.push(full);
    }
  }
}

walk(srcRoot);

if (disallowedTsFiles.length > 0) {
  console.error('Disallowed TypeScript files found in plain-JS frontend:', disallowedTsFiles);
  process.exit(1);
}

for (const file of jsFiles) {
  const code = fs.readFileSync(file, 'utf8');
  const loader = file.endsWith('.jsx') ? 'jsx' : 'js';
  await transform(code, { loader, sourcefile: file });
}

console.log(`Frontend static & JSX syntax check passed (${jsFiles.length} files verified, 0 TS files).`);

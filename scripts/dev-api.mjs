import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(root, 'public');

const phpCandidates = [
  process.env.PHP_BIN,
  'C:\\xampp\\php\\php.exe',
  'C:\\php\\php.exe',
  'php',
].filter(Boolean);

let phpBin = null;
for (const c of phpCandidates) {
  if (c === 'php') {
    phpBin = c;
    break;
  }
  if (existsSync(c)) {
    phpBin = c;
    break;
  }
}

if (!phpBin) {
  console.error('PHP が見つかりません。PATH に php を通すか、環境変数 PHP_BIN を設定してください。');
  process.exit(1);
}

console.log(`API: http://127.0.0.1:8080 （document root: public）`);
console.log(`PHP: ${phpBin}`);

const child = spawn(phpBin, ['-S', '127.0.0.1:8080', '-t', publicDir], {
  cwd: root,
  stdio: 'inherit',
  shell: false,
});

child.on('exit', (code) => process.exit(code ?? 1));
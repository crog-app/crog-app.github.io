// 새 주소(https://puzzle.crogapp.com)에 올릴 파일을 dist/에 모은다.
//
// site/는 앱 코드의 tool/site.py가 만든 것을 그대로 받아 둔 것이라 여기서 고치지 않는다. 그림은
// 예전 주소와 같은 것을 쓰므로 저장소 맨 위의 i/, h/, d/에서 가져온다.
import { cpSync, existsSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const out = join(import.meta.dirname, 'dist');

rmSync(out, { recursive: true, force: true });
for (const d of ['i', 'h', 'd']) {
  cpSync(join(root, d), join(out, d), { recursive: true, filter: (f) => !f.endsWith('.json') });
}
cpSync(join(import.meta.dirname, 'site', 'public'), out, { recursive: true });

// 올리면 바로 공개되므로, 빠진 그림이 있으면 여기서 멈춘다. 그러면 전에 올린 것이 그대로 남는다.
const missing = new Set();
const need = (path) => existsSync(join(out, path)) || missing.add(path);
const read = (d) => readdirSync(join(out, d)).filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(readFileSync(join(out, d, f))));
for (const list of read('links')) {
  for (const { id } of Object.values(list.pictures)) {
    need(`i/${id}.jpg`);
    need(`h/${id}.webp`);
  }
}
for (const list of read('d')) {
  for (const [, id] of list.pictures) {
    need(`d/${id}.webp`);
    need(`d/t_${id}.webp`);
  }
}
if (missing.size) {
  console.error(`없는 그림 ${missing.size}개:`, [...missing].slice(0, 10).join(' '));
  process.exit(1);
}
console.log('파일', readdirSync(out, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).length, '개');

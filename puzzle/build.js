// 새 주소(https://puzzle.crogapp.com)에 올릴 파일을 dist/에 모은다.
//
// site/는 앱 코드의 tool/site.py가 만든 것을 그대로 받아 둔 것이라 여기서 고치지 않는다. 그림은
// 예전 주소와 같은 것을 쓰므로 저장소 맨 위의 i/, h/, d/에서 가져온다.
import { appendFileSync, cpSync, existsSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = join(import.meta.dirname, '..');
const out = join(import.meta.dirname, 'dist');

rmSync(out, { recursive: true, force: true });
for (const d of ['i', 'h', 'd']) {
  cpSync(join(root, d), join(out, d), { recursive: true, filter: (f) => !f.endsWith('.json') });
}
cpSync(join(import.meta.dirname, 'site', 'public'), out, { recursive: true });

// 파일로 있는 페이지에 Cloudflare가 방문 통계 코드를 끼워 넣지 못하게 한다. (main.js)
const pages = ['/', '/404', '/:page/', '/privacy/:language/'];
const cache = 'Cache-Control: public, max-age=0, must-revalidate, no-transform';
appendFileSync(join(out, '_headers'), pages.map((page) => `\n${page}\n  ${cache}\n`).join(''));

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
const rows = [
  ...read('d').flatMap((list) => list.pictures),
  ...read('d/seasons').flatMap((list) => Object.values(list.seasons).flat()),
];
for (const [, id] of rows) {
  need(`d/${id}.webp`);
  need(`d/t_${id}.webp`);
}
if (missing.size) {
  console.error(`없는 그림 ${missing.size}개:`, [...missing].slice(0, 10).join(' '));
  process.exit(1);
}

const files = readdirSync(out, { recursive: true, withFileTypes: true }).filter((f) => f.isFile())
  .map((f) => `/${relative(out, join(f.parentPath, f.name))}`);
const covered = new RegExp(`^(${pages.join('|').replace(/:\w+/g, '[^/]+')})$`);
const open = files.filter((f) => f.endsWith('.html'))
  .filter((f) => !covered.test(f.replace(/(index)?\.html$/, '')));
if (open.length) {
  console.error(`방문 통계 코드가 붙을 페이지 ${open.length}개:`, open.slice(0, 10).join(' '));
  process.exit(1);
}
console.log('파일', files.length, '개');

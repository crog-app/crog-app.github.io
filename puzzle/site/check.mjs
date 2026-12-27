// 퍼즐 링크 페이지가 제대로 나오는지 살핀다. (README.md)
//
//   node tool/site/check.mjs <site.py가 만든 폴더>        worker.js를 이 컴퓨터에서 돌려 본다
//   node tool/site/check.mjs https://puzzle.crogapp.com   올라간 것을 그대로 받아 본다
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const where = process.argv[2];
const online = where.startsWith('https://');
const base = online ? where : 'https://puzzle.crogapp.com';

const files = {
  async fetch(request) {
    const path = decodeURIComponent(new URL(request.url || request).pathname);
    const file = join(where, path.endsWith('/') ? `${path}index.html` : path);
    return existsSync(file) && statSync(file).isFile()
      ? new Response(readFileSync(file))
      : new Response(readFileSync(join(where, '404.html')), { status: 404 });
  },
};
const code = readFileSync(join(here, 'worker.js'), 'base64');
const { default: worker } = await import(`data:text/javascript;base64,${code}`);
const get = (path) => {
  const request = new Request(`${base}/${path}`);
  return online ? fetch(request) : worker.fetch(request, { ASSETS: files });
};

const problems = [];
const check = (ok, ...what) => ok || problems.push(what.join(' '));
const clock = (s) => (s < 3600
  ? [Math.floor(s / 60), s % 60]
  : [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60])
  .map((n, i) => (i ? String(n).padStart(2, '0') : n)).join(':');

// 앱(test/links_test.dart)과 같은 예로 본다.
const examples = JSON.parse(readFileSync(join(here, 'examples.json')));
for (const { link, id, pieces, turn, seconds, round } of examples) {
  const r = await get(link);
  const page = await r.text();
  check(r.status === 200, link, r.status);
  check(/^text\/html/.test(r.headers.get('content-type')), link, '종류');
  check(!/\{\{|undefined|NaN/.test(page), link, '채우지 못한 자리');
  check(page.includes(`data-path="${link}"`), link, '앱으로 여는 주소');
  const typed = [`${id}-${pieces}${turn ? 'r' : ''}`, seconds, round].filter(Boolean).join('-')
    .toUpperCase();
  check(page.includes(`<b id="code">${typed}</b>`), link, '코드', typed);
  check(page.includes('class="beat"') === !!seconds, link, '친구 기록');
  const [, lead] = /property="og:description" content="([^"]*)"/.exec(page) || [, ''];
  check(!seconds || lead.includes(clock(seconds)), link, '미리 보기 글:', lead);
  for (const image of [`i/${id}.jpg`, `h/${id}.webp`]) {
    check(page.includes(`/${image}"`), link, image);
    check((await get(image)).status === 200, image);
  }
}

// 메신저가 꼬리표를 붙여도 열리고, 없는 퍼즐은 없다고 한다.
check((await (await get('ko4d?239&fbclid=x')).text()).includes('>VENICE-12-32<'), '꼬리표');
check((await (await get('ko4d?239.5&fbclid=x')).text()).includes('>VENICE-12-32-3<'), '꼬리표, 판');
check((await (await get('ko4d?239.')).text()).includes('>VENICE-12-32<'), '마침표');
check((await (await get('ko4d?fbclid=x')).text()).includes('>VENICE-35<'), '낯선 꼬리표');
for (const path of ['kozzz?239', 'xx4d', 'nothing']) {
  check((await get(path)).status === 404, path, '404가 아님');
}
for (const path of ['', 'ko/', 'privacy/', 'privacy/ko/', 'd/ko.json', 's.js', 's.css',
  '.well-known/apple-app-site-association']) {
  check((await get(path)).status === 200, `/${path}`);
}

// 모든 언어에서 그림을 두루 본다. 올라간 것은 몇 장씩만 본다.
const [, table] = /fromEntries\('([^']+)'/.exec(await (await get('s.js')).text());
const tags = table.split(' ').map((s) => s.split(':')[1]);
let pages = 0;
for (const language of tags) {
  const list = await (await get(`links/${language}.json`)).json();
  const numbers = Object.keys(list.pictures);
  const step = online ? 97 : language === 'ko' ? 1 : 23;
  for (let i = 0; i < numbers.length; i += step) {
    const page = await (await get(`${language}${numbers[i]}?239`)).text();
    check(!/\{\{|undefined|NaN/.test(page) && page.includes('class="beat"'), language, numbers[i]);
    pages += 1;
  }
}

console.log(problems.length ? problems.join('\n') : `이상 없음 (언어 ${tags.length}개, 링크 페이지 ${pages}장)`);
process.exitCode = problems.length ? 1 : 0;

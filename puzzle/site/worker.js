// 퍼즐 링크(/ko4d?239)로 오면 그 퍼즐의 페이지를 만들어 보낸다. 나머지 주소는 파일을 그대로 준다.
//
// 메신저의 미리 보기는 스크립트를 실행하지 않으므로 제목, 그림, 친구 기록이 처음부터 들어 있어야
// 한다. 페이지의 틀과 그림 목록은 tool/site.py가 links/<언어 두 글자>.json에 만들어 둔다.
//
// 주소의 규칙은 앱의 lib/links.dart와 같다. 물음표 뒤의 첫 글자는 조각 수와 조각 돌리기, 나머지는
// 친구 기록(초)이고, 점 뒤는 몇 번째 판의 기록인지다. 예: ?9376.3 → 108조각, 조각 돌리기, 754초,
// 1번 판(처음이 0번)
const LINK = /^\/([a-z]{2})([2-9b-z]{2,3})$/;
const SETTING = /^\?([2-9b-z]{1,7})(?:\.([2-9b-z]{1,3}))?(?!\w)(=\w)?/;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const [, language, number] = LINK.exec(url.pathname) || [];
    const list = language && await env.ASSETS.fetch(new URL(`/links/${language}.json`, url));
    const page = list && list.ok && fill(await list.json(), language, number, url.search);
    if (!page) return env.ASSETS.fetch(request);
    return new Response(page, {
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'public, max-age=600',
      },
    });
  },
};

function fill(site, language, number, query) {
  const picture = site.pictures[number];
  if (!picture) return null;

  const digits = (s) => [...s].map((c) => site.digits.indexOf(c));
  const value = (v) => (v.includes(-1) ? 0 : v.reduce((a, d) => a * site.digits.length + d, 0));
  const m = SETTING.exec(query);
  const v = m && !m[3] ? digits(m[1]) : [-1];
  const known = !v.includes(-1) && v[0] < site.counts.length * 2;
  const count = known ? site.counts[v[0] >> 1] : 35;
  const turn = known && v[0] % 2 === 1;
  const seconds = known ? value(v.slice(1)) : 0;
  const round = seconds ? value(digits(m[2] || '')) : 0;

  const rows = Math.max(2, Math.round(Math.sqrt(count / picture.aspect)));
  const cols = Math.max(2, Math.round(count / rows));
  const beat = seconds ? site.beat.replace('{t}', `\u2066${clock(seconds)}\u2069`) : '';
  const words = {
    ...picture,
    number,
    path: `${language}${number}${known ? `?${m[1]}` : ''}${round ? `.${m[2]}` : ''}`,
    pieces: site.pieces.replace('{n}', rows * cols) + (turn ? ` · ${site.turn}` : ''),
    lead: beat || site.line,
    beat: beat && `<p class="beat">${beat}</p>`,
    code: [`${picture.id}-${count}${turn ? 'r' : ''}`, seconds, round].filter(Boolean).join('-')
      .toUpperCase(),
  };
  return site.page.replace(/\{\{(\w+)\}\}/g, (_, name) => words[name]);
}

function clock(seconds) {
  const two = (n) => String(n).padStart(2, '0');
  const minutes = Math.floor(seconds / 60);
  return minutes < 60
    ? `${minutes}:${two(seconds % 60)}`
    : `${Math.floor(minutes / 60)}:${two(minutes % 60)}:${two(seconds % 60)}`;
}

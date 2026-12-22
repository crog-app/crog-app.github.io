// site/worker.js가 만든 답에 no-transform을 붙인다. Cloudflare는 브라우저로 연 페이지에 방문 통계
// 코드를 저절로 끼워 넣는데, 개인정보처리방침에 없는 것이라 막아야 한다. 이 표시가 있으면 페이지를
// 손대지 않고 그대로 보낸다. 파일로 있는 페이지에는 build.js가 _headers로 붙인다.
import site from './site/worker.js';

export default {
  async fetch(request, env, ctx) {
    const made = await site.fetch(request, env, ctx);
    const response = new Response(made.body, made);
    const cache = [made.headers.get('cache-control'), 'no-transform'].filter(Boolean).join(', ');
    response.headers.set('cache-control', cache);
    return response;
  },
};

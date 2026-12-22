// 보는 사람의 언어로 바꾸고, 주소에 든 조각 수와 친구 기록을 화면에 옮긴다.
(() => {
  const d = document;
  const b = d.body.dataset;
  const $ = (id) => d.getElementById(id);

  // 기기 언어를 순서대로 보고, 페이지가 있는 첫 언어를 고른다. (앱의 L10n.pick과 같은 규칙)
  const british = ('GB IE AU NZ CA ZA IN SG HK MY PK BD LK NG GH KE UG TZ ZM ZW JM TT MT CY '
    + '001 150').split(' ');
  const pick = (have) => {
    for (const w of navigator.languages || [navigator.language]) {
      const [c, ...rest] = w.split('-');
      const tail = rest.map((s) => s.toUpperCase());
      let t = { iw: 'he', in: 'id', nb: 'no', nn: 'no' }[c.toLowerCase()] || c.toLowerCase();
      if (t === 'zh') {
        const hant = tail.includes('HANT') ||
          (!tail.includes('HANS') && ['TW', 'HK', 'MO'].some((r) => tail.includes(r)));
        t = hant ? 'zh-Hant' : 'zh-Hans';
      }
      if (t === 'pt') t = tail.length && !tail.includes('BR') ? 'pt-PT' : 'pt-BR';
      const land = tail.find((s) => /^([A-Z]{2}|\d{3})$/.test(s));
      let local = t;
      if (t === 'en' && british.includes(land)) local = 'en-GB';
      if (t === 'es' && land && land !== 'ES') local = 'es-419';
      if (t === 'fr' && land === 'CA') local = 'fr-CA';
      if (have.includes(local)) return local;
      if (have.includes(t)) return t;
    }
    return 'en';
  };
  const mine = pick('ar bn ca cs da de el en en-GB es es-419 fi fr fr-CA gu he hi hr hu id it ja kn ko ml mr ms nl no or pa pl pt-BR pt-PT ro ru sk sl sv ta te th tr uk ur vi zh-Hans zh-Hant'.split(' '));
  if (mine !== b.tag && b.to && !(b.keep && location.hash === '#keep')) {
    location.replace(b.to.replace('*', mine) + location.search);
    return;
  }

  const menu = $('lang');
  if (menu) {
    menu.onchange = () => { location.href = b.to.replace('*', menu.value) + '#keep'; };
    return;
  }
  if (!b.id) return;

  // 예: ?108r-754 → 108조각, 조각 돌리기, 친구 기록 754초
  const m = /^\??(\d{2,3})(r?)(?:-(\d{1,6}))?/i.exec(location.search);
  const n = m ? +m[1] : 35;
  const turn = !!(m && m[2]);
  const sec = m && m[3] ? +m[3] : 0;
  const rows = Math.max(2, Math.round(Math.sqrt(n / +b.aspect)));
  const cols = Math.max(2, Math.round(n / rows));
  $('pieces').textContent = [b.pieces.replace('{n}', rows * cols), turn && b.turn]
    .filter(Boolean).join(' · ');
  if (sec) {
    const p = (v) => String(v).padStart(2, '0');
    const h = Math.floor(sec / 3600);
    const min = Math.floor(sec / 60) % 60;
    const t = h ? `${h}:${p(min)}:${p(sec % 60)}` : `${min}:${p(sec % 60)}`;
    $('beat').textContent = b.beat.replace('{t}', `\u2066${t}\u2069`);
    $('beat').hidden = false;
  }

  const q = `${n}${turn ? 'r' : ''}${sec ? `-${sec}` : ''}`;
  const code = `${b.id}-${q}`.toUpperCase();
  $('code').textContent = code;
  $('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(code);
      $('copy').textContent = b.copied;
    } catch {
      // 복사를 막아 둔 브라우저에서는 손으로 고를 수 있게 코드를 선택해 준다.
      getSelection().selectAllChildren($('code'));
    }
  };

  const ua = navigator.userAgent;
  const android = /Android/i.test(ua);
  const ios = /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const path = `p/${b.tag}/${b.id}?${q}`;
  const open = $('open');
  if (android) {
    const store = b.play ? `S.browser_fallback_url=${encodeURIComponent(b.play)};` : '';
    open.href = `intent://${location.host}/${path}#Intent;scheme=https;package=${b.app};${store}end`;
  } else if (ios) {
    open.href = `${b.app}://${path}`;
  }
  // 컴퓨터에는 앱이 없으므로 코드만 보여 준다.
  $('phone').hidden = !(android || ios);
})();

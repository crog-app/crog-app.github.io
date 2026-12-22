// 보는 사람의 언어로 바꾸고, 퍼즐 링크를 앱으로 연다.
(() => {
  const d = document;
  const b = d.body.dataset;
  const $ = (id) => d.getElementById(id);

  // 기기 언어를 순서대로 보고, 페이지가 있는 첫 언어를 고른다. (앱의 L10n.pick과 같은 규칙)
  const british = ('GB IE AU NZ CA ZA IN SG HK MY PK BD LK NG GH KE UG TZ ZM ZW JM TT MT CY '
    + '001 150').split(' ');
  const renamed = {
    iw: 'he', in: 'id', nb: 'no', nn: 'no', tl: 'fil', bs: 'hr', gsw: 'de', rm: 'de',
  };
  const pick = (have) => {
    for (const w of navigator.languages || [navigator.language]) {
      const [c, ...rest] = w.split('-');
      const tail = rest.map((s) => s.toUpperCase());
      let t = renamed[c.toLowerCase()] || c.toLowerCase();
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
  // 퍼즐 링크에는 언어가 두 글자로 들어 있다.
  const letters = Object.fromEntries('af:af am:am ar:ar az:az be:be bg:bg bn:bn ca:ca cs:cs da:da de:de el:el en:en en-GB:gb es:es es-419:mx et:et eu:eu fa:fa fi:fi fil:ph fr:fr fr-CA:qc gl:gl gu:gu he:he hi:hi hr:hr hu:hu hy:hy id:id is:is it:it ja:ja ka:ka kk:kk km:km kn:kn ko:ko ky:ky lo:lo lt:lt lv:lv mk:mk ml:ml mn:mn mr:mr ms:ms my:my ne:ne nl:nl no:no or:or pa:pa pl:pl pt-BR:br pt-PT:pt ro:ro ru:ru si:si sk:sk sl:sl sq:sq sr:sr sv:sv sw:sw ta:ta te:te th:th tr:tr uk:uk ur:ur vi:vi zh-Hans:cn zh-Hant:tw zu:zu'.split(' ').map((s) => s.split(':')));
  const mine = pick(Object.keys(letters));
  if (mine !== b.tag && b.to && !(b.keep && location.hash === '#keep')) {
    location.replace(b.to.replace('*', b.path ? letters[mine] : mine) + location.search);
    return;
  }

  const menu = $('lang');
  if (menu) {
    menu.onchange = () => { location.href = b.to.replace('*', menu.value) + '#keep'; };
    return;
  }
  if (!b.path) return;

  $('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText($('code').textContent);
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
  const open = $('open');
  if (android) {
    const store = b.play ? `S.browser_fallback_url=${encodeURIComponent(b.play)};` : '';
    open.href = `intent://${location.host}/${b.path}#Intent;scheme=https;package=${b.app};${store}end`;
  } else if (ios) {
    open.href = `${b.app}://${b.path}`;
  }
  // 컴퓨터에는 앱이 없으므로 코드만 보여 준다.
  $('phone').hidden = !(android || ios);
})();

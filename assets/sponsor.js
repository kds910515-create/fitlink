/* ───────────────────────────────────────────────
   핏링크 — 협찬·제휴 블록
   진단 결과와 "분리된" 영역에만 그린다.
   제품은 sponsors.json 에서만 읽는다 (코드 수정 불필요).
   ─────────────────────────────────────────────── */
(function (global) {
  'use strict';

  var SP = {};

  function active(it) {
    if (it.enabled === false) return false;
    var today = new Date().toISOString().slice(0, 10);
    if (it.from && today < it.from) return false;
    if (it.to && today > it.to) return false;
    return true;
  }

  function fmt(d) {
    if (!d) return '';
    var p = d.split('-');
    return p[1].replace(/^0/, '') + '/' + p[2].replace(/^0/, '');
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m];
    });
  }

  function cardHTML(it, notice) {
    var period = (it.from && it.to) ? '진행 ' + fmt(it.from) + ' ~ ' + fmt(it.to) + ' · ' : '';
    var specs = (it.specs || []).map(function (s) {
      return '<div><div class="v a">' + esc(s.v) + '</div><div class="k">' + esc(s.k) + '</div></div>';
    }).join('');
    var notes = (it.notes || []).map(function (n) {
      var i = n.indexOf('—');
      return i > 0
        ? '<div class="note a" style="margin-top:7px"><b>' + esc(n.slice(0, i).trim()) + '</b> — ' + esc(n.slice(i + 1).trim()) + '</div>'
        : '<div class="note a" style="margin-top:7px">' + esc(n) + '</div>';
    }).join('');

    return '<div class="ad">' +
      '<div class="ad-top"><span class="ad-lab">' + period + '광고</span>' +
      (it.badge ? '<span class="pill a">' + esc(it.badge) + '</span>' : '') + '</div>' +
      '<div class="ad-ttl">' + esc(it.title) + '</div>' +
      (it.sub ? '<div class="ad-sub">' + esc(it.sub) + '</div>' : '') +
      (specs ? '<div class="nums" style="margin-top:12px">' + specs + '</div>' : '') +
      (it.body ? '<div class="ad-body">' + esc(it.body) + '</div>' : '') +
      notes +
      (it.url ? '<a class="ad-cta" href="' + esc(it.url) + '" target="_blank" rel="noopener sponsored nofollow">' +
        esc(it.cta || '구매 페이지로 이동 →') + '</a>' : '') +
      (notice ? '<div class="ad-note">' + esc(notice) + '</div>' : '') +
      '</div>';
  }

  /**
   * @param el    그려 넣을 DOM
   * @param tags  진단에서 '부족'으로 나온 항목들 (['protein','vitd'...])
   * @param head  섹션 제목 HTML 생성 함수
   */
  SP.mount = function (el, tags, headFn) {
    fetch('assets/sponsors.json', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || !data.items) return;
        var list = data.items.filter(function (it) {
          return active(it) && (it.tag === 'any' || tags.indexOf(it.tag) > -1);
        });
        if (!list.length) return;
        el.innerHTML = headFn('a', '함께 보면 좋은 제품', '광고') +
          '<div class="note" style="margin-bottom:9px">위 진단 결과와 <b>별개로</b> 소개하는 제휴 제품입니다. ' +
          '먼저 음식으로 채워보시고, 그래도 모자랄 때만 참고하세요.</div>' +
          '<div class="stack">' + list.map(function (it) { return cardHTML(it, data.notice); }).join('') + '</div>';
      })
      .catch(function () { /* 파일이 없거나 로컬 파일 열람 중이면 조용히 생략 */ });
  };

  global.FitSponsor = SP;
})(window);

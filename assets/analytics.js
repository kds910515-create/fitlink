/* ───────────────────────────────────────────────
   핏링크 — 접속 통계
   아래 ID 한 줄만 채우면 켜집니다. 비어 있으면 아무것도 안 합니다.

   1) https://analytics.google.com 접속 → 속성 만들기
   2) 데이터 스트림 → 웹 → 주소 입력
   3) 받은 "측정 ID"(G-로 시작)를 아래 GA_ID 에 붙여넣기
   ─────────────────────────────────────────────── */
(function (global) {
  'use strict';

  var GA_ID = 'G-JQ9DNNVWKX';   // 핏링크 (속성: horse-muscle / 스트림: 동수헬수)

  if (GA_ID) {
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
    global.dataLayer = global.dataLayer || [];
    global.gtag = function () { global.dataLayer.push(arguments); };
    global.gtag('js', new Date());
    global.gtag('config', GA_ID, { anonymize_ip: true });
  }

  /**
   * 주요 지점에서 호출. 통계가 꺼져 있으면 조용히 무시됩니다.
   * 어디서 이탈하는지 보려면 이 이벤트들을 GA에서 확인하세요.
   *   start   — 시작하기를 눌렀다
   *   result  — 결과까지 도달했다  ← 완주율
   *   share   — 결과 이미지를 저장·공유했다
   *   remind  — 재측정 알림을 걸었다
   *   outlink — 다른 셋팅 페이지로 넘어갔다
   */
  global.fitTrack = function (name, params) {
    if (global.gtag) global.gtag('event', name, params || {});
  };
})(window);

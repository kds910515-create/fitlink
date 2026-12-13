/* ───────────────────────────────────────────────
   핏링크 — 결과 공유 / 재측정 알림
   외부 라이브러리 없이 Canvas로 공유 카드를 직접 그린다.
   (DOM 캡처가 아니라 전용 레이아웃이라 인스타에 바로 올릴 수 있다)
   ─────────────────────────────────────────────── */
(function (global) {
  'use strict';

  var FS = {};
  var W = 1080, H = 1350, PAD = 80;
  var FONT = 'Pretendard, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", "Segoe UI", sans-serif';

  function site() {
    var m = document.querySelector('meta[name="fitlink:site"]');
    return (m && m.content) || '';
  }

  function rr(x, y, w, h, r) {
    var c = this;
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  // 글자 단위로 줄바꿈 (한글은 어절 경계가 없어도 됨)
  function wrap(ctx, text, maxW, maxLines) {
    var lines = [], cur = '';
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (ch === '\n') { lines.push(cur); cur = ''; continue; }
      var t = cur + ch;
      if (ctx.measureText(t).width > maxW && cur) {
        lines.push(cur); cur = ch;
        if (lines.length === maxLines) break;
      } else cur = t;
    }
    if (cur && lines.length < maxLines) lines.push(cur);
    return lines;
  }

  /**
   * @param o.tag    오른쪽 위 배지 (예: '유산소')
   * @param o.title  큰 제목 (2줄까지)
   * @param o.ring   {value, unit, pct, color}
   * @param o.stats  [{v,k}] 3개
   * @param o.lines  하단 보조 줄 2개까지
   */
  FS.card = function (o) {
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var c = cv.getContext('2d');
    c.rr = rr;

    // 배경
    var bg = c.createLinearGradient(0, 0, W * 0.4, H);
    bg.addColorStop(0, '#FFFFFF');
    bg.addColorStop(1, '#E9F0FF');
    c.fillStyle = bg; c.fillRect(0, 0, W, H);

    // 상단 바
    c.font = '800 38px ' + FONT;
    c.textBaseline = 'middle';
    c.fillStyle = '#101420';
    c.fillText('핏', PAD, 100);
    var wd = c.measureText('핏').width;
    c.fillStyle = '#2F6BFF';
    c.fillText('링크', PAD + wd, 100);

    if (o.tag) {
      c.font = '800 28px ' + FONT;
      var tw = c.measureText(o.tag).width + 44;
      c.fillStyle = '#101420';
      c.rr(W - PAD - tw, 100 - 24, tw, 48, 24); c.fill();
      c.fillStyle = '#fff'; c.textAlign = 'center';
      c.fillText(o.tag, W - PAD - tw / 2, 101);
      c.textAlign = 'left';
    }

    // 제목
    c.fillStyle = '#101420';
    c.font = '800 70px ' + FONT;
    var tl = wrap(c, o.title, W - PAD * 2, 2);
    tl.forEach(function (ln, i) { c.fillText(ln, PAD, 240 + i * 90); });

    var y = 240 + tl.length * 90 + 40;

    // 링 게이지
    if (o.ring) {
      var cx = W / 2, cy = y + 180, R = 148, LW = 36;
      c.lineWidth = LW; c.lineCap = 'round';
      c.strokeStyle = '#DEE6F5';
      c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.stroke();
      var p = Math.max(2, Math.min(100, o.ring.pct || 0));
      c.strokeStyle = o.ring.color || '#2F6BFF';
      c.beginPath();
      c.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p / 100);
      c.stroke();

      c.textAlign = 'center';
      c.fillStyle = '#101420';
      c.font = '800 92px ' + FONT;
      c.fillText(o.ring.value, cx, cy - 12);
      c.fillStyle = '#7A8398';
      c.font = '700 28px ' + FONT;
      c.fillText(o.ring.unit, cx, cy + 62);
      c.textAlign = 'left';
      y = cy + R + 60;
    }

    // 숫자 3칸
    if (o.stats && o.stats.length) {
      var n = o.stats.length, gap = 16;
      var cw = (W - PAD * 2 - gap * (n - 1)) / n, chh = 162;
      o.stats.forEach(function (s, i) {
        var x = PAD + i * (cw + gap);
        c.fillStyle = 'rgba(255,255,255,.78)';
        c.rr(x, y, cw, chh, 26); c.fill();
        c.textAlign = 'center';
        c.fillStyle = s.color || '#101420';
        c.font = '800 46px ' + FONT;
        c.fillText(s.v, x + cw / 2, y + 62);
        c.fillStyle = '#7A8398';
        c.font = '600 24px ' + FONT;
        wrap(c, s.k, cw - 24, 2).forEach(function (ln, j) {
          c.fillText(ln, x + cw / 2, y + 112 + j * 30);
        });
        c.textAlign = 'left';
      });
      y += chh + 44;
    }

    // 보조 줄
    if (o.lines && o.lines.length) {
      c.textAlign = 'center';
      o.lines.slice(0, 2).forEach(function (ln, i) {
        c.fillStyle = i === 0 ? '#101420' : '#5A6478';
        c.font = (i === 0 ? '800 36px ' : '600 30px ') + FONT;
        c.fillText(ln, W / 2, y + i * 50);
      });
      c.textAlign = 'left';
    }

    // 푸터
    c.textAlign = 'center';
    c.fillStyle = '#8A93A8';
    c.font = '600 26px ' + FONT;
    var s2 = site();
    c.fillText('미국스포츠의학회(ACSM) 기준 · 1분이면 나와요', W / 2, H - 112);
    c.fillStyle = '#2F6BFF';
    c.font = '800 30px ' + FONT;
    c.fillText(s2 || '핏링크', W / 2, H - 66);
    c.textAlign = 'left';

    return cv;
  };

  function toBlob(cv) {
    return new Promise(function (res) {
      if (cv.toBlob) cv.toBlob(res, 'image/png');
      else {
        var b = atob(cv.toDataURL('image/png').split(',')[1]);
        var u = new Uint8Array(b.length);
        for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
        res(new Blob([u], { type: 'image/png' }));
      }
    });
  }

  function dl(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  // PC의 공유 시트는 쓸모가 없어서(연락처·앱 없음) 모바일에서만 네이티브 공유를 쓴다
  function isPhone() {
    var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    var small = Math.min(screen.width, screen.height) < 820;
    return coarse && small;
  }

  FS.shareCard = function (opts, filename) {
    var cv = FS.card(opts);
    return toBlob(cv).then(function (blob) {
      var file = null;
      try { file = new File([blob], filename, { type: 'image/png' }); } catch (e) {}
      if (isPhone() && file && navigator.canShare && navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file], title: opts.title })
          .then(function () { return 'shared'; })
          .catch(function () { dl(blob, filename); return 'saved'; });
      }
      dl(blob, filename);
      return 'saved';
    });
  };

  /* ── 재측정일 캘린더 ── */
  function ymd(d) {
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate());
  }
  FS.target = function (days) {
    var d = new Date(); d.setDate(d.getDate() + days); return d;
  };
  // 구글 캘린더는 링크 하나로 바로 등록창이 열린다 (다운로드 없음)
  FS.gcal = function (o) {
    var d = FS.target(o.days), e = new Date(d); e.setDate(e.getDate() + 1);
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE' +
      '&text=' + encodeURIComponent(o.title) +
      '&dates=' + ymd(d) + '/' + ymd(e) +
      '&details=' + encodeURIComponent(o.desc || '');
  };
  FS.ics = function (o) {
    var d = FS.target(o.days);
    var end = new Date(d); end.setDate(end.getDate() + 1);
    var stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    var body = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//fitlink//KR', 'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      'UID:fitlink-' + Date.now() + '@fitlink',
      'DTSTAMP:' + stamp,
      'DTSTART;VALUE=DATE:' + ymd(d),
      'DTEND;VALUE=DATE:' + ymd(end),
      'SUMMARY:' + o.title,
      'DESCRIPTION:' + (o.desc || '').replace(/\n/g, '\\n'),
      'BEGIN:VALARM', 'TRIGGER:-PT9H', 'ACTION:DISPLAY', 'DESCRIPTION:' + o.title, 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'
    ].join('\r\n');
    dl(new Blob([body], { type: 'text/calendar;charset=utf-8' }), 'fitlink-재측정.ics');
    return d;
  };

  /* ── 버튼 묶음 ── */
  FS.mount = function (el, o) {
    var t = FS.target(o.days);
    var when = (t.getMonth() + 1) + '월 ' + t.getDate() + '일';

    el.innerHTML =
      '<div class="sharebar">' +
      '<button type="button" class="sb main" data-a="img">' +
      '<b>📸 결과 이미지 ' + (isPhone() ? '공유하기' : '저장하기') + '</b>' +
      '<span>' + (isPhone() ? '인스타·카톡에 바로 올릴 수 있어요' : 'PNG 파일로 내려받습니다') + '</span></button>' +
      '<div class="sb-row">' +
      '<button type="button" class="sb" data-a="cal">🔔 ' + when + ' 알림 받기</button>' +
      '<button type="button" class="sb" data-a="link">🔗 링크 복사</button>' +
      '</div>' +
      '<div class="cal-panel hidden" data-cal>' +
      '<div class="cal-h"><b>' + when + '</b>에 다시 측정하기 — 어디에 넣을까요?</div>' +
      '<div class="sb-row">' +
      '<a class="sb" href="' + FS.gcal({ days: o.days, title: o.icsTitle, desc: o.icsDesc }) +
      '" target="_blank" rel="noopener">📅 구글 캘린더</a>' +
      '<button type="button" class="sb" data-a="ics">📄 파일로 받기</button>' +
      '</div>' +
      '<div class="cal-n">아이폰 기본 캘린더·아웃룩은 “파일로 받기”를 눌러 열면 등록됩니다.</div>' +
      '</div></div>';

    var say = function (btn, txt, ms) {
      var old = btn.innerHTML;
      btn.innerHTML = txt;
      setTimeout(function () { btn.innerHTML = old; }, ms || 1800);
    };

    var imgBtn = el.querySelector('[data-a="img"]');
    var imgHTML = imgBtn.innerHTML;
    imgBtn.onclick = function () {
      var b = this;
      b.innerHTML = '<b>만드는 중…</b>';
      if (global.fitTrack) global.fitTrack('share', { page: o.slug });
      FS.shareCard(o.card(), 'fitlink-' + o.slug + '.png').then(function (r) {
        b.innerHTML = r === 'shared'
          ? '<b>✓ 공유했어요</b>'
          : '<b>✓ 저장했어요</b><span>' + (isPhone() ? '앨범에서 확인하세요' : '다운로드 폴더를 확인하세요') + '</span>';
        setTimeout(function () { b.innerHTML = imgHTML; }, 2600);
      }).catch(function () { b.innerHTML = imgHTML; });
    };

    el.querySelector('[data-a="cal"]').onclick = function () {
      el.querySelector('[data-cal]').classList.toggle('hidden');
      if (global.fitTrack) global.fitTrack('remind', { page: o.slug });
    };

    el.querySelector('[data-a="ics"]').onclick = function () {
      FS.ics({ days: o.days, title: o.icsTitle, desc: o.icsDesc });
      say(this, '✓ 내려받았어요', 2600);
    };

    el.querySelector('[data-a="link"]').onclick = function () {
      var b = this, url = location.href.split('?')[0];
      var done = function () { say(b, '✓ 복사했어요', 1800); };
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, done);
      else {
        var t = document.createElement('textarea');
        t.value = url; document.body.appendChild(t); t.select();
        try { document.execCommand('copy'); } catch (e) {}
        t.remove(); done();
      }
    };
  };

  global.FitShare = FS;
})(window);

/* ───────────────────────────────────────────────
   핏링크 — 질문 흐름 엔진
   한 화면에 한 질문. 선택형은 자동으로 다음으로 넘어감.
   ─────────────────────────────────────────────── */
(function (global) {
  'use strict';

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  /**
   * @param o.mount   질문이 그려질 DOM
   * @param o.dock    버튼 영역 DOM
   * @param o.bar     진행바 <i>
   * @param o.backBtn 뒤로 버튼
   * @param o.steps   단계 정의 배열
   * @param o.onFinish(answers)
   */
  function Quiz(o) {
    this.o = o;
    this.a = o.initial || {};   // 답 (미리 채워둘 수 있음)
    this.i = 0;                 // 현재 단계 index
    this.hist = [];             // 지나온 index
    // 첫 단계가 건너뛰기 대상이면 다음으로 밀어둔다
    while (this.i < o.steps.length) {
      var s = o.steps[this.i];
      if (!s.when || s.when(this.a)) break;
      this.i++;
    }
    this.render();
  }

  Quiz.prototype.active = function () {
    var self = this;
    return this.o.steps.filter(function (s) { return !s.when || s.when(self.a); });
  };

  Quiz.prototype.cur = function () { return this.o.steps[this.i]; };

  Quiz.prototype.nextIdx = function (from) {
    for (var j = from + 1; j < this.o.steps.length; j++) {
      var s = this.o.steps[j];
      if (!s.when || s.when(this.a)) return j;
    }
    return -1;
  };

  Quiz.prototype.next = function () {
    var n = this.nextIdx(this.i);
    if (n === -1) { this.o.onFinish(this.a); return; }
    this.hist.push(this.i);
    this.i = n;
    this.render();
    window.scrollTo(0, 0);
  };

  Quiz.prototype.back = function () {
    if (!this.hist.length) return;
    this.i = this.hist.pop();
    this.render();
    window.scrollTo(0, 0);
  };

  Quiz.prototype.valid = function () {
    var s = this.cur();
    if (s.type === 'choice') return this.a[s.key] != null;
    if (s.type === 'multi') return Array.isArray(this.a[s.key]) && this.a[s.key].length > 0;
    if (s.type === 'num') {
      for (var i = 0; i < s.fields.length; i++) {
        var f = s.fields[i];
        if (f.optional) continue;
        var v = this.a[f.key];
        if (v == null || v === '' || isNaN(v)) return false;
        if (f.min != null && v < f.min) return false;
        if (f.max != null && v > f.max) return false;
      }
      return true;
    }
    return true;
  };

  Quiz.prototype.render = function () {
    var self = this, s = this.cur();
    var act = this.active();
    var pos = act.indexOf(s) + 1;

    // 진행바
    if (this.o.bar) this.o.bar.style.width = Math.round((pos / (act.length + 1)) * 100) + '%';
    if (this.o.backBtn) this.o.backBtn.disabled = this.hist.length === 0;

    var box = el('div', 'step');
    box.appendChild(el('div', 'q-count', pos + ' / ' + act.length));
    box.appendChild(el('h2', 'q-title', s.title));
    if (s.sub) box.appendChild(el('p', 'q-sub', s.sub));
    if (s.note) {
      var nt = el('div', 'note ' + (s.noteKind || ''), s.note);
      nt.style.marginTop = '16px';
      box.appendChild(nt);
    }

    if (s.type === 'choice' || s.type === 'multi') {
      var wrap = el('div', 'opts' + (s.cols === 2 ? ' cols2' : ''));
      s.options.forEach(function (op) {
        var b = el('button', 'opt');
        b.type = 'button';
        var on = s.type === 'choice'
          ? self.a[s.key] === op.v
          : (self.a[s.key] || []).indexOf(op.v) > -1;
        if (on) b.classList.add('on');
        var inner = '';
        if (op.ico) inner += '<span class="ico">' + op.ico + '</span>';
        inner += '<span class="txt">' + op.label + (op.desc ? '<span class="d">' + op.desc + '</span>' : '') + '</span>';
        if (s.type === 'multi') inner += '<span class="chk">✓</span>';
        b.innerHTML = inner;
        b.onclick = function () {
          if (s.type === 'choice') {
            self.a[s.key] = op.v;
            self.next();
          } else {
            var cur = self.a[s.key] || [];
            var excl = s.options.filter(function (x) { return x.exclusive; }).map(function (x) { return x.v; });
            if (op.exclusive) {
              cur = cur.indexOf(op.v) > -1 ? [] : [op.v];
            } else {
              cur = cur.filter(function (v) { return excl.indexOf(v) === -1; });
              cur = cur.indexOf(op.v) > -1 ? cur.filter(function (v) { return v !== op.v; }) : cur.concat([op.v]);
            }
            self.a[s.key] = cur;
            self.render();
          }
        };
        wrap.appendChild(b);
      });
      box.appendChild(wrap);
    }

    if (s.type === 'num') {
      var fw = el('div', 'fields' + (s.cols === 2 ? ' cols2' : ''));
      s.fields.forEach(function (f) {
        var d = el('div', 'field');
        d.innerHTML = '<label>' + f.label + '</label><div class="row">' +
          '<input type="number" inputmode="decimal" placeholder="' + (f.ph || '') + '"' +
          (f.step ? ' step="' + f.step + '"' : '') + '>' +
          '<span class="unit">' + (f.unit || '') + '</span></div>' +
          (f.hint ? '<div class="hint">' + f.hint + '</div>' : '');
        var inp = d.querySelector('input');
        if (self.a[f.key] != null) inp.value = self.a[f.key];
        inp.oninput = function () {
          self.a[f.key] = inp.value === '' ? null : parseFloat(inp.value);
          self.syncDock();
        };
        inp.onkeydown = function (e) { if (e.key === 'Enter' && self.valid()) self.next(); };
        fw.appendChild(d);
      });
      box.appendChild(fw);
      setTimeout(function () { var i0 = fw.querySelector('input'); if (i0 && !i0.value) i0.focus(); }, 60);
    }

    if (s.type === 'info' && s.html) box.appendChild(el('div', '', s.html));

    this.o.mount.innerHTML = '';
    this.o.mount.appendChild(box);
    this.renderDock();
  };

  Quiz.prototype.renderDock = function () {
    var self = this, s = this.cur();
    var isLast = this.nextIdx(this.i) === -1;
    this.o.dock.innerHTML = '';
    if (s.type === 'choice') {
      if (s.skippable) {
        var sk = el('button', 'btn ghost', s.skipLabel || '잘 모르겠어요 · 건너뛰기');
        sk.type = 'button';
        sk.onclick = function () { self.a[s.key] = null; self.next(); };
        this.o.dock.appendChild(sk);
      }
      return;
    }
    var b = el('button', 'btn' + (isLast ? ' accent' : ''), isLast ? (s.finishLabel || '결과 보기') : '다음');
    b.type = 'button';
    b.disabled = !this.valid();
    b.onclick = function () { self.next(); };
    this.o.dock.appendChild(b);
    this._btn = b;
    if (s.skippable) {
      var sk2 = el('button', 'btn ghost', s.skipLabel || '건너뛰기');
      sk2.type = 'button';
      sk2.onclick = function () {
        if (s.fields) s.fields.forEach(function (f) { self.a[f.key] = null; });
        self.next();
      };
      this.o.dock.appendChild(sk2);
    }
  };

  Quiz.prototype.syncDock = function () {
    if (this._btn) this._btn.disabled = !this.valid();
  };

  global.Quiz = Quiz;
  global.$el = el;
})(window);

/* ───────────────────────────────────────────────
   핏링크 — 운동생리 계산 엔진
   근거: ACSM's Guidelines for Exercise Testing and
         Prescription (10th/11th ed.)
   모든 함수는 순수 함수. UI와 분리.
   ─────────────────────────────────────────────── */
(function (global) {
  'use strict';

  var FIT = {};

  /* ── 기본 상수 ───────────────────────────── */
  FIT.MET = 3.5;              // 1 MET = 3.5 mL/kg/min
  FIT.KCAL_PER_KG_FAT = 7700; // 체지방 1kg ≈ 7,700 kcal

  var r1 = function (n) { return Math.round(n * 10) / 10; };
  var r0 = function (n) { return Math.round(n); };
  FIT.r1 = r1;
  FIT.r0 = r0;
  FIT.clamp = function (v, lo, hi) { return Math.min(hi, Math.max(lo, v)); };

  /* ── 심박수 ──────────────────────────────── */
  // Gellish et al. (2007). ACSM이 220-나이보다 권장.
  FIT.hrMax = function (age) { return Math.round(208 - 0.7 * age); };

  // Karvonen: 목표심박 = (HRmax − HRrest) × %강도 + HRrest
  FIT.targetHR = function (hrmax, hrrest, pct) {
    return Math.round((hrmax - hrrest) * pct + hrrest);
  };

  // 안정시 심박수 평가
  FIT.restHrLabel = function (hr) {
    if (hr < 50) return { t: '매우 낮음', d: '지구력 훈련자에게 흔한 범위입니다.', k: 'ok' };
    if (hr <= 60) return { t: '우수', d: '심장이 한 번에 보내는 혈액량이 많은 편입니다.', k: 'ok' };
    if (hr <= 70) return { t: '좋음', d: '일반 성인 중 양호한 범위입니다.', k: 'ok' };
    if (hr <= 80) return { t: '보통', d: '유산소 운동으로 더 내릴 수 있는 범위입니다.', k: '' };
    if (hr <= 100) return { t: '다소 높음', d: '정상 범위(60~100)이지만 상단입니다. 카페인·수면·스트레스 영향도 큽니다.', k: 'warn' };
    return { t: '높음', d: '안정시 100회를 넘으면(빈맥) 진료로 원인 확인이 필요합니다.', k: 'danger' };
  };

  /* ── 체격 ────────────────────────────────── */
  FIT.bmi = function (kg, cm) { return kg / Math.pow(cm / 100, 2); };

  // 대한비만학회 / 아시아-태평양 기준
  FIT.bmiLabel = function (b) {
    if (b < 18.5) return { t: '저체중', k: 'warn' };
    if (b < 23) return { t: '정상', k: 'ok' };
    if (b < 25) return { t: '과체중', k: 'warn' };
    if (b < 30) return { t: '비만 1단계', k: 'warn' };
    if (b < 35) return { t: '비만 2단계', k: 'danger' };
    return { t: '비만 3단계', k: 'danger' };
  };

  // Mifflin-St Jeor 기초대사량
  FIT.bmr = function (sex, kg, cm, age) {
    var b = 10 * kg + 6.25 * cm - 5 * age;
    return sex === 'M' ? b + 5 : b - 161;
  };

  FIT.ACTIVITY_FACTOR = { none: 1.2, low: 1.375, mid: 1.55, high: 1.725 };

  /* ── 심폐체력 기준표 ──────────────────────
     ACSM / FRIEND 레지스트리 기반 참고 백분위
     [p20, p40, p50, p60, p80] (mL/kg/min)
     ──────────────────────────────────────── */
  FIT.VO2_NORMS = {
    M: {
      20: [41.7, 46.0, 48.0, 50.2, 55.2],
      30: [38.0, 42.4, 44.4, 46.8, 52.0],
      40: [34.4, 38.5, 40.4, 42.4, 47.4],
      50: [29.8, 33.6, 35.3, 37.3, 42.0],
      60: [25.6, 29.2, 30.9, 32.7, 37.0],
      70: [21.4, 24.4, 26.0, 27.6, 31.6]
    },
    F: {
      20: [30.6, 35.0, 37.6, 39.5, 44.2],
      30: [28.3, 32.6, 35.2, 36.9, 41.2],
      40: [25.8, 29.8, 32.3, 33.9, 38.0],
      50: [22.0, 25.5, 27.6, 29.0, 32.9],
      60: [19.0, 22.2, 24.1, 25.4, 29.0],
      70: [16.6, 19.4, 21.2, 22.4, 25.8]
    }
  };

  FIT.ageBand = function (age) {
    if (age < 30) return 20;
    if (age < 40) return 30;
    if (age < 50) return 40;
    if (age < 60) return 50;
    if (age < 70) return 60;
    return 70;
  };

  FIT.norms = function (sex, age) {
    return FIT.VO2_NORMS[sex][FIT.ageBand(age)];
  };

  // 5단계 등급 (0=매우 낮음 … 4=매우 좋음)
  FIT.VO2_LEVELS = ['매우 낮음', '낮음', '보통', '좋음', '매우 좋음'];
  FIT.vo2Level = function (vo2, sex, age) {
    var n = FIT.norms(sex, age);
    if (vo2 < n[0]) return 0;
    if (vo2 < n[1]) return 1;
    if (vo2 < n[3]) return 2;
    if (vo2 < n[4]) return 3;
    return 4;
  };

  // 또래 중앙값 대비 몇 %
  FIT.vs50 = function (vo2, sex, age) {
    return Math.round((vo2 / FIT.norms(sex, age)[2]) * 100);
  };

  // 체력나이: 내 VO2max가 또래 50백분위가 되는 나이
  FIT.fitnessAge = function (vo2, sex, age) {
    var tbl = FIT.VO2_NORMS[sex], bands = [20, 30, 40, 50, 60, 70];
    var med = bands.map(function (b) { return tbl[b][2]; });
    if (vo2 >= med[0]) return Math.max(18, 20 - Math.round((vo2 - med[0]) / 0.45));
    for (var i = 0; i < bands.length - 1; i++) {
      if (vo2 <= med[i] && vo2 >= med[i + 1]) {
        var f = (med[i] - vo2) / (med[i] - med[i + 1]);
        return Math.round(bands[i] + 5 + f * 10);
      }
    }
    return Math.min(85, 75 + Math.round((med[5] - vo2) / 0.4));
  };

  /* ── VO2max 추정식 ───────────────────────── */

  // 비운동성 추정 (Jackson et al., 1990) — PA-R 0~7
  FIT.vo2NonExercise = function (sex, age, bmi, par) {
    var v = 56.363 + 1.921 * par - 0.381 * age - 0.754 * bmi + 10.987 * (sex === 'M' ? 1 : 0);
    return Math.max(12, v);
  };

  // 쿠퍼 12분 달리기 — 거리(m)
  FIT.vo2Cooper = function (meters) { return (meters - 504.9) / 44.73; };
  FIT.cooperDistFor = function (vo2) { return Math.round(vo2 * 44.73 + 504.9); };

  // 1.5마일(2.4km) 달리기 — 시간(분)
  FIT.vo2Run15 = function (min) { return 3.5 + 483 / min; };
  FIT.run15TimeFor = function (vo2) { return 483 / (vo2 - 3.5); };

  // 록포트 1마일(1.6km) 걷기 — 시간(분), 종료 심박
  FIT.vo2Rockport = function (sex, age, kg, min, hr) {
    var lb = kg * 2.20462;
    return 132.853 - 0.0769 * lb - 0.3877 * age + 6.315 * (sex === 'M' ? 1 : 0)
      - 3.2649 * min - 0.1565 * hr;
  };

  // 퀸즈칼리지 스텝테스트 (41cm, 남 24회/분·여 22회/분, 3분) — 회복 심박(bpm)
  FIT.vo2Step = function (sex, hr) {
    return sex === 'M' ? 111.33 - 0.42 * hr : 65.81 - 0.1847 * hr;
  };

  /* ── ACSM 대사 공식 (트레드밀) ─────────────
     걷기: VO2 = 0.1·S + 1.8·S·G + 3.5   (S = m/min, 50~100 m/min)
     달리기: VO2 = 0.2·S + 0.9·S·G + 3.5 (S > 134 m/min, 조깅은 80 m/min~)
     ──────────────────────────────────────── */
  var toMs = function (kmh) { return kmh * 1000 / 60; };

  FIT.walkVO2 = function (kmh, gradePct) {
    var S = toMs(kmh);
    return 0.1 * S + 1.8 * S * (gradePct / 100) + 3.5;
  };
  FIT.runVO2 = function (kmh, gradePct) {
    var S = toMs(kmh);
    return 0.2 * S + 0.9 * S * (gradePct / 100) + 3.5;
  };
  FIT.walkGradeFor = function (vo2, kmh) {
    var S = toMs(kmh);
    return ((vo2 - 3.5 - 0.1 * S) / (1.8 * S)) * 100;
  };
  FIT.runSpeedFor = function (vo2, gradePct) {
    var S = (vo2 - 3.5) / (0.2 + 0.9 * (gradePct / 100));
    return S * 60 / 1000;
  };

  // 분당 소모 칼로리 (총 소모량 기준)
  FIT.kcalPerMin = function (vo2, kg) { return (vo2 * kg / 1000) * 5; };

  // %VO2R → 절대 VO2  (%HRR ≈ %VO2R)
  FIT.vo2AtPct = function (vo2max, pct) { return (vo2max - 3.5) * pct + 3.5; };

  /**
   * 목표 VO2를 낼 수 있는 트레드밀 설정값을 찾는다.
   * 걷기 → 경사걷기 → 조깅 순으로 현실적인 조합을 고른다.
   * @returns {{mode, speed, grade, vo2, label}}
   */
  FIT.treadmill = function (targetVO2, prefer) {
    var i, g;
    // 0) 아주 낮은 강도 — 평지에서 속도만 낮춘다
    if (prefer !== 'run' && targetVO2 <= FIT.walkVO2(4.5, 0)) {
      var slow = FIT.clamp(((targetVO2 - 3.5) / 0.1) * 60 / 1000, 2.5, 4.5);
      return { mode: 'walk', speed: Math.round(slow * 10) / 10, grade: 0, vo2: targetVO2, label: '평지 걷기' };
    }
    // 1) 평지~완만 경사 걷기 (4.0~6.0 km/h, 경사 0~10%)
    if (prefer !== 'run') {
      var speeds = [5.5, 5.0, 6.0, 4.5, 4.0];
      for (i = 0; i < speeds.length; i++) {
        g = FIT.walkGradeFor(targetVO2, speeds[i]);
        if (g >= 0 && g <= 10) {
          return {
            mode: 'walk', speed: r1(speeds[i]), grade: Math.round(g * 2) / 2,
            vo2: targetVO2, label: g < 1.5 ? '평지 걷기' : '경사 걷기'
          };
        }
      }
      // 2) 가파른 경사 걷기 (최대 15%)
      g = FIT.walkGradeFor(targetVO2, 6.0);
      if (g > 0 && g <= 15) {
        return { mode: 'walk', speed: 6.0, grade: Math.round(g * 2) / 2, vo2: targetVO2, label: '가파른 경사 걷기' };
      }
    }
    // 3) 조깅/달리기 (경사 1%)
    var sp = FIT.runSpeedFor(targetVO2, 1);
    sp = FIT.clamp(sp, 6.5, 18);
    return { mode: 'run', speed: Math.round(sp * 10) / 10, grade: 1, vo2: targetVO2, label: sp < 9 ? '조깅' : '달리기' };
  };

  /**
   * 같은 목표 VO2를 "어떤 방식으로" 낼지 선택한다.
   * mode: 'incline'(경사 올리기) | 'speed'(속도 올리기) | 'mix'(섞기)
   *
   * 걷기는 평지 6.5km/h에서 한계(VO2≈14), 조깅은 7km/h부터(VO2≈28).
   * 그 사이는 평지 속도만으로 못 채우므로 speed 모드에서는 걷기·뛰기 반복으로 돌린다.
   */
  FIT.treadmillMode = function (vo2, mode) {
    var r = function (n) { return Math.round(n * 10) / 10; };
    var g;

    if (mode === 'speed') {
      var runS = FIT.runSpeedFor(vo2, 1);
      if (runS >= 7.0) {
        return { kind: 'run', speed: r(FIT.clamp(runS, 7, 20)), grade: 1,
          label: runS < 9 ? '조깅' : '달리기' };
      }
      var flat = ((vo2 - 3.5) / 0.1) * 60 / 1000;
      if (flat <= 6.5) {
        return { kind: 'walk', speed: r(FIT.clamp(flat, 2.5, 6.5)), grade: 0,
          label: flat >= 5.5 ? '빠르게 걷기' : '평지 걷기' };
      }
      // 걷기엔 빠르고 뛰기엔 느린 구간 → 걷기·뛰기 반복
      var jogV = FIT.runVO2(7.5, 1), walkV = FIT.walkVO2(6.0, 0);
      var f = FIT.clamp((vo2 - walkV) / (jogV - walkV), 0.15, 0.85);
      return { kind: 'runwalk', jog: 7.5, walk: 6.0,
        jogSec: Math.round(180 * f / 10) * 10,
        walkSec: Math.round(180 * (1 - f) / 10) * 10, grade: 1, label: '걷기·뛰기 반복' };
    }

    if (mode === 'mix') {
      var s3 = FIT.runSpeedFor(vo2, 3);
      if (s3 >= 7.0) return { kind: 'run', speed: r(FIT.clamp(s3, 7, 18)), grade: 3, label: '경사 조깅' };
      g = FIT.walkGradeFor(vo2, 6.0);
      if (g >= 0 && g <= 12) {
        return { kind: 'walk', speed: 6.0, grade: Math.round(g * 2) / 2,
          label: g < 1.5 ? '빠르게 걷기' : '경사 빠르게 걷기' };
      }
    }

    var t = FIT.treadmill(vo2);
    return { kind: t.mode === 'run' ? 'run' : 'walk', speed: t.speed, grade: t.grade, label: t.label };
  };

  /* ── 강도 분류 (ACSM, %HRR 기준) ─────────── */
  FIT.intensityLabel = function (pct) {
    var p = pct * 100;
    if (p < 30) return '매우 가벼움';
    if (p < 40) return '가벼움';
    if (p < 60) return '중강도';
    if (p < 90) return '고강도';
    return '최대에 가까움';
  };

  // 체감(RPE, Borg 6-20)과 말하기 테스트
  FIT.rpeFor = function (pct) {
    var p = pct * 100;
    if (p < 40) return { rpe: '9~11', talk: '노래도 가능한 정도' };
    if (p < 50) return { rpe: '11~12', talk: '대화가 편한 정도' };
    if (p < 60) return { rpe: '12~13', talk: '대화는 되지만 숨이 조금 찬 정도' };
    if (p < 70) return { rpe: '13~14', talk: '문장을 끊어서 말하게 되는 정도' };
    if (p < 80) return { rpe: '15~16', talk: '짧은 단어만 나오는 정도' };
    return { rpe: '17~18', talk: '말이 거의 안 나오는 정도' };
  };

  /* ── ACSM 운동 전 건강 선별 (10th ed.) ─────
     ① 현재 규칙적 운동 여부 ② 진단받은 질환 ③ 증상
     ──────────────────────────────────────── */
  FIT.screen = function (o) {
    // o = { regular:bool, disease:bool, symptom:bool }
    if (o.symptom) {
      return {
        level: 'stop', title: '운동 시작 전 진료가 먼저입니다',
        msg: '선택하신 증상(가슴 통증·압박감, 어지럼·실신, 비정상적인 숨참, 발목 부종, 심한 두근거림)은 심혈관·대사·신장 질환의 신호일 수 있습니다. ACSM은 이 경우 운동을 중단하고 의학적 평가를 먼저 받도록 권고합니다.'
      };
    }
    if (o.disease) {
      if (o.regular) {
        return {
          level: 'caution', title: '중강도까지는 이어가되, 고강도 전에는 진료를',
          msg: '진단받은 질환이 있고 증상은 없는 경우, 지금 하던 중강도 운동은 이어가도 됩니다. 다만 고강도로 올리기 전에는 의학적 승인을 받으라는 것이 ACSM 권고입니다.'
        };
      }
      return {
        level: 'caution', title: '시작 전에 의학적 승인을 받으세요',
        msg: '진단받은 심혈관·대사·신장 질환이 있고 현재 규칙적으로 운동하지 않는 경우, ACSM은 운동 시작 전 의사 승인을 권고합니다. 아래 처방은 승인 이후 참고용으로 보세요.'
      };
    }
    return {
      level: 'ok', title: '바로 시작해도 되는 상태입니다',
      msg: o.regular
        ? '진단받은 질환과 증상이 없고 이미 규칙적으로 운동 중이므로, 별도 의학적 승인 없이 강도를 올려가도 됩니다.'
        : '진단받은 질환과 증상이 없으므로 가벼운~중강도로 시작해 점진적으로 올리면 됩니다. 별도 승인은 필요하지 않습니다.'
    };
  };

  /* ── 체중 감량 계산 ──────────────────────── */
  /**
   * @param o {sex, kg, cm, age, af, lossKg, weeks, exKcalWeek}
   */
  FIT.weightPlan = function (o) {
    var bmr = FIT.bmr(o.sex, o.kg, o.cm, o.age);
    var tdee = bmr * o.af;
    var perWeek = o.lossKg / o.weeks;
    var pctBW = (perWeek / o.kg) * 100;
    var weeklyDeficit = perWeek * FIT.KCAL_PER_KG_FAT;
    var dailyDeficit = weeklyDeficit / 7;

    // 운동으로 채우고 남는 몫을 식단에서
    var foodDaily = Math.max(0, (weeklyDeficit - o.exKcalWeek) / 7);
    var intake = tdee - foodDaily;

    var flags = [];
    if (perWeek > 1) flags.push({ k: 'danger', t: '주당 ' + r1(perWeek) + 'kg는 권장 속도(0.5~1kg)를 넘습니다' });
    else if (pctBW > 1) flags.push({ k: 'danger', t: '주당 체중의 ' + r1(pctBW) + '% 감량은 권장 상한(1%)을 넘습니다' });
    if (intake < bmr) flags.push({ k: 'warn', t: '계산된 섭취량이 기초대사량(' + r0(bmr) + 'kcal)보다 적습니다' });
    var floor = o.sex === 'M' ? 1500 : 1200;
    if (intake < floor) flags.push({ k: 'danger', t: '하루 ' + r0(intake) + 'kcal는 의학적 감독 없이 권장되지 않는 수준입니다(남 1,500 / 여 1,200 kcal 미만)' });

    var safeWeeks = Math.ceil(o.lossKg / Math.min(1, o.kg * 0.01));
    var realisticWeeks = Math.ceil(o.lossKg / 0.75);

    return {
      bmr: r0(bmr), tdee: r0(tdee),
      perWeek: r1(perWeek), pctBW: r1(pctBW),
      weeklyDeficit: r0(weeklyDeficit), dailyDeficit: r0(dailyDeficit),
      foodDaily: r0(foodDaily), intake: r0(intake),
      flags: flags, safeWeeks: safeWeeks, realisticWeeks: realisticWeeks,
      feasible: flags.filter(function (f) { return f.k === 'danger'; }).length === 0
    };
  };

  /* ── 1RM 추정 ────────────────────────────── */
  FIT.est1RM = function (w, reps) {
    if (reps <= 1) return w;
    var brz = w / (1.0278 - 0.0278 * reps);     // Brzycki (≤10회에서 정확)
    var epl = w * (1 + reps / 30);              // Epley
    return reps <= 10 ? brz : (brz + epl) / 2;
  };
  FIT.loadFor1RM = function (orm, pct) { return orm * pct; };
  // %1RM ↔ 반복횟수 (ACSM 표 근사)
  FIT.pctFromReps = function (r) {
    var tbl = { 1: 1.0, 2: .95, 3: .93, 4: .90, 5: .87, 6: .85, 8: .80, 10: .75, 12: .70, 15: .65, 20: .60 };
    if (tbl[r]) return tbl[r];
    var ks = Object.keys(tbl).map(Number).sort(function (a, b) { return a - b; });
    for (var i = 0; i < ks.length - 1; i++) {
      if (r > ks[i] && r < ks[i + 1]) {
        var f = (r - ks[i]) / (ks[i + 1] - ks[i]);
        return tbl[ks[i]] + f * (tbl[ks[i + 1]] - tbl[ks[i]]);
      }
    }
    return r < 1 ? 1 : .55;
  };
  FIT.repsFromPct = function (p) {
    var pairs = [[1.0, 1], [.95, 2], [.93, 3], [.90, 4], [.87, 5], [.85, 6], [.80, 8], [.75, 10], [.70, 12], [.65, 15], [.60, 20]];
    for (var i = 0; i < pairs.length - 1; i++) {
      if (p <= pairs[i][0] && p >= pairs[i + 1][0]) {
        var f = (pairs[i][0] - p) / (pairs[i][0] - pairs[i + 1][0]);
        return Math.round(pairs[i][1] + f * (pairs[i + 1][1] - pairs[i][1]));
      }
    }
    return p > 1 ? 1 : 20;
  };

  /* ── 근력 기준표 ─────────────────────────
     ACSM 참고 기준. 각 항목 [하위, 보통하, 보통상, 상위] 4개 컷
     → 5단계 등급과 동일한 해석.
     ──────────────────────────────────────── */
  // 푸시업 (남: 정자세 / 여: 무릎) 개수
  FIT.PUSHUP = {
    M: { 20: [17, 22, 29, 36], 30: [15, 21, 27, 33], 40: [11, 16, 22, 28], 50: [9, 12, 17, 23], 60: [6, 10, 14, 20] },
    F: { 20: [10, 15, 21, 30], 30: [8, 13, 20, 27], 40: [6, 11, 15, 24], 50: [4, 7, 12, 21], 60: [2, 5, 9, 17] }
  };
  // 1RM 벤치프레스 ÷ 체중
  FIT.BENCH_RATIO = {
    M: { 20: [0.88, 1.03, 1.16, 1.32], 30: [0.78, 0.90, 1.00, 1.12], 40: [0.72, 0.81, 0.90, 1.00], 50: [0.63, 0.71, 0.78, 0.88], 60: [0.57, 0.65, 0.72, 0.82] },
    F: { 20: [0.52, 0.61, 0.70, 0.81], 30: [0.48, 0.55, 0.63, 0.72], 40: [0.43, 0.50, 0.57, 0.65], 50: [0.38, 0.44, 0.52, 0.60], 60: [0.35, 0.41, 0.48, 0.56] }
  };
  // 1RM 레그프레스 ÷ 체중
  FIT.LEG_RATIO = {
    M: { 20: [1.70, 1.91, 2.05, 2.27], 30: [1.50, 1.71, 1.85, 2.07], 40: [1.40, 1.55, 1.70, 1.92], 50: [1.25, 1.40, 1.55, 1.80], 60: [1.10, 1.25, 1.40, 1.63] },
    F: { 20: [1.22, 1.44, 1.59, 1.83], 30: [1.09, 1.27, 1.40, 1.61], 40: [0.97, 1.10, 1.21, 1.42], 50: [0.86, 0.99, 1.09, 1.27], 60: [0.78, 0.89, 1.00, 1.17] }
  };
  // 플랭크 유지 시간(초) — 일반 성인 참고치
  FIT.PLANK = {
    M: { 20: [40, 70, 110, 160], 30: [35, 65, 100, 150], 40: [30, 55, 90, 135], 50: [25, 45, 75, 115], 60: [20, 35, 60, 95] },
    F: { 20: [30, 55, 90, 135], 30: [28, 50, 85, 125], 40: [25, 45, 75, 110], 50: [20, 38, 62, 95], 60: [15, 30, 50, 80] }
  };

  FIT.strBand = function (age) {
    if (age < 30) return 20;
    if (age < 40) return 30;
    if (age < 50) return 40;
    if (age < 60) return 50;
    return 60;
  };
  FIT.levelFromCuts = function (v, cuts) {
    if (v < cuts[0]) return 0;
    if (v < cuts[1]) return 1;
    if (v < cuts[2]) return 2;
    if (v < cuts[3]) return 3;
    return 4;
  };

  global.FIT = FIT;
})(window);

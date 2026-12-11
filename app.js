'use strict';
/* حساب اليوم — برنامج محاسبة المهام اليومية للعائلة.
   كل البيانات (الأفراد، الصور، المهام، الإجابات) محفوظة على الجهاز في IndexedDB. */

// ================= ثوابت =================
const DAY_NAMES = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const DAY_SHORT = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const SCHOOL_DAYS = [0, 1, 2, 3, 4];

const PRESETS = {
  prayer: { name: 'صلاة', answers: [{ label: 'في وقتها', emoji: '🌟', points: 3 }, { label: 'متأخرة', emoji: '🕐', points: 1 }, { label: 'لم أصلِّ', emoji: '😔', points: 0 }] },
  partial: { name: 'نعم / جزئياً / لا', answers: [{ label: 'نعم', emoji: '✅', points: 2 }, { label: 'جزئياً', emoji: '🌗', points: 1 }, { label: 'لا', emoji: '❌', points: 0 }] },
  yesno: { name: 'نعم / لا', answers: [{ label: 'نعم', emoji: '✅', points: 2 }, { label: 'لا', emoji: '❌', points: 0 }] },
  prayers5: { name: 'الصلوات الخمس (اختيار متعدد)', multi: true, answers: [{ label: 'الفجر', emoji: '🌅', points: 1 }, { label: 'الظهر', emoji: '☀️', points: 1 }, { label: 'العصر', emoji: '🌤️', points: 1 }, { label: 'المغرب', emoji: '🌇', points: 1 }, { label: 'العشاء', emoji: '🌙', points: 1 }] },
  faces: { name: 'وجوه (لرغد)', answers: [{ label: 'نعم', emoji: '😀', points: 2 }, { label: 'شوي', emoji: '😐', points: 1 }, { label: 'لا', emoji: '😟', points: 0 }] },
};
const clone = o => JSON.parse(JSON.stringify(o));
const A = (...rows) => rows.map(([label, emoji, points]) => ({ label, emoji, points }));

function defaultState() {
  const P = ['abd', 'fat', 'bara', 'anas', 'omar'];
  const K = ['bara', 'anas', 'omar'];
  const R = ['raghad'];
  let n = 0;
  const t = (text, emoji, assignees, days, answers, multi = false) => ({ id: 't' + (++n), text, emoji, image: '', assignees, days, answers: clone(answers), multi, active: true });
  const tasks = [
    t('صلاة الفجر', '🌅', P, ALL_DAYS, PRESETS.prayer.answers),
    t('صلاة الظهر', '☀️', P, ALL_DAYS, PRESETS.prayer.answers),
    t('صلاة العصر', '🌤️', P, ALL_DAYS, PRESETS.prayer.answers),
    t('صلاة المغرب', '🌇', P, ALL_DAYS, PRESETS.prayer.answers),
    t('صلاة العشاء', '🌙', P, ALL_DAYS, PRESETS.prayer.answers),
    t('الأذكار بعد الصلاة', '🤲', P, ALL_DAYS, PRESETS.prayers5.answers, true),
    t('أذكار الصباح والمساء', '📿', P, ALL_DAYS, A(['كاملة', '✅', 2], ['بعضها', '🌗', 1], ['لا', '❌', 0])),
    t('وِرد القرآن اليومي', '📖', P, ALL_DAYS, A(['كاملاً', '✅', 3], ['بعضه', '🌗', 1], ['لا', '❌', 0])),
    t('تنظيف الأسنان', '🪥', P, ALL_DAYS, A(['مرتين', '✨', 2], ['مرة', '🙂', 1], ['ولا مرة', '❌', 0])),
    t('ترتيب السرير والغرفة', '🛏️', K, ALL_DAYS, PRESETS.partial.answers),
    t('الواجبات المدرسية', '📚', K, SCHOOL_DAYS, A(['كلها', '✅', 3], ['بعضها', '🌗', 1], ['لا', '❌', 0])),
    t('المساعدة في أعمال البيت', '🤝', P, ALL_DAYS, PRESETS.yesno.answers),
    t('الأدب والاحترام مع الجميع', '💛', K, ALL_DAYS, PRESETS.partial.answers),
    t('قراءة كتاب ١٥ دقيقة', '📕', P, ALL_DAYS, A(['نعم', '✅', 1], ['لا', '❌', 0])),
    t('رياضة أو مشي ٣٠ دقيقة', '🏃', ['abd', 'fat'], ALL_DAYS, A(['نعم', '✅', 1], ['لا', '❌', 0])),
    t('صلّيتِ مع ماما؟', '🧎‍♀️', R, ALL_DAYS, PRESETS.faces.answers),
    t('فرشيتِ أسنانك؟', '🪥', R, ALL_DAYS, PRESETS.faces.answers),
    t('رتّبتِ ألعابك؟', '🧸', R, ALL_DAYS, PRESETS.faces.answers),
    t('سمعتِ الكلام؟', '👂', R, ALL_DAYS, PRESETS.faces.answers),
    t('أكلتِ أكلك كله؟', '🍽️', R, ALL_DAYS, PRESETS.faces.answers),
  ];
  return {
    version: 1,
    settings: { openTime: '19:00', endTime: '03:00', sound: true, lastBackup: null, reminderTimes: ['19:00', '19:15', '19:30', '19:45', '20:00'], remindersOn: true, speak: true, keepAwake: true },
    members: [
      { id: 'abd', name: 'عبدالرحمن', role: 'parent', pin: '1111', photo: '', color: '#2563eb' },
      { id: 'fat', name: 'فاطمة', role: 'parent', pin: '2222', photo: '', color: '#db2777' },
      { id: 'bara', name: 'براء', role: 'child', pin: '3333', photo: '', color: '#16a34a' },
      { id: 'anas', name: 'أنس', role: 'child', pin: '4444', photo: '', color: '#ea580c' },
      { id: 'omar', name: 'عمر', role: 'child', pin: '5555', photo: '', color: '#0891b2' },
      { id: 'raghad', name: 'رغد', role: 'child', pin: '6666', photo: '', color: '#a855f7' },
    ],
    tasks,
    records: {},     // { 'YYYY-MM-DD': { memberId: record } }
    unlocks: {},     // { 'memberId|YYYY-MM-DD': true }  أيام فائتة فتحها الوالدان
    rewards: [
      { id: 'r1', name: 'يختار غداء الجمعة', emoji: '🍗', cost: 100 },
      { id: 'r2', name: 'نصف ساعة ألعاب إضافية', emoji: '🎮', cost: 40 },
      { id: 'r3', name: 'آيس كريم', emoji: '🍦', cost: 30 },
      { id: 'r4', name: 'سهر نصف ساعة ليلة الجمعة', emoji: '🌙', cost: 50 },
    ],
    redemptions: [],  // { id, memberId, rewardId, name, emoji, cost, at }
    pinsChanged: false,
  };
}

// ================= تخزين =================
const DB = {
  db: null,
  open() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('family-tasks', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => { this.db = r.result; res(); };
      r.onerror = () => rej(r.error);
    });
  },
  get(k) {
    return new Promise((res, rej) => {
      const q = this.db.transaction('kv').objectStore('kv').get(k);
      q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error);
    });
  },
  set(k, v) {
    return new Promise((res, rej) => {
      const tx = this.db.transaction('kv', 'readwrite');
      tx.objectStore('kv').put(v, k);
      tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error);
    });
  },
};
let S = null;
let saveTimer = null;
function save(now) {
  clearTimeout(saveTimer);
  const doSave = () => DB.set('state', S).catch(e => toast('تعذّر الحفظ: ' + e.message));
  if (now) return doSave();
  saveTimer = setTimeout(doSave, 250);
}
document.addEventListener('visibilitychange', () => { if (document.hidden && S) save(true); });

// ================= أدوات =================
const $app = document.getElementById('app');
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parseYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
// اليوم "المنطقي": ما بعد منتصف الليل وقبل ساعة نهاية اليوم يُحسب من اليوم السابق
// أوقات الفتح والإغلاق بالدقائق من منتصف الليل
const toMin = t => { const [a, b] = String(t || '0:0').split(':').map(Number); return (a || 0) * 60 + (b || 0); };
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const openMin = () => toMin(S.settings.openTime), endMin = () => toMin(S.settings.endTime);
const wraps = () => endMin() < openMin(); // الإغلاق بعد منتصف الليل
// اليوم "المنطقي": إن كان الإغلاق بعد منتصف الليل فما قبله يُحسب من اليوم السابق
const today = () => ymd(new Date(Date.now() - (wraps() ? endMin() : 0) * 60e3));
const isOpenNow = () => {
  const o = openMin(), e = endMin(), n = nowMin();
  if (o === e) return true;                 // نفس الوقت = مفتوح طوال اليوم
  return wraps() ? (n >= o || n < e) : (n >= o && n < e);
};
const fmtTime = t => {
  const m = toMin(t), hr = Math.floor(m / 60), mi = pad(m % 60);
  if (hr === 0) return `12:${mi} بعد منتصف الليل`;
  if (hr < 5) return `${hr}:${mi} فجراً`;
  if (hr < 12) return `${hr}:${mi} صباحاً`;
  if (hr === 12) return `12:${mi} ظهراً`;
  return `${hr - 12}:${mi} مساءً`;
};
const fmtDate = s => { const d = parseYmd(s); return `${DAY_NAMES[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`; };
const member = id => S.members.find(m => m.id === id);
const parents = () => S.members.filter(m => m.role === 'parent');

function avatar(m, extra = '') {
  if (!m) return '';
  const inner = m.photo ? `<img src="${m.photo}" alt="">` : h(m.name.charAt(0));
  return `<div class="avatar ${extra}" style="--c:${h(m.color)}">${inner}</div>`;
}
function media(obj, cls = '') {
  if (obj.image) return `<img class="${cls}" src="${obj.image}" alt="">`;
  return h(obj.emoji || '');
}
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 2600);
}

// ================= منطق المهام والنتائج =================
function tasksFor(memberId, date) {
  const wd = parseYmd(date).getDay();
  return S.tasks.filter(t => t.active && t.assignees.includes(memberId) && t.days.includes(wd) && t.answers.length);
}
const getRec = (date, mid) => S.records[date]?.[mid];
function setRec(date, mid, rec) { (S.records[date] ||= {})[mid] = rec; }
const maxPts = answers => Math.max(0, ...answers.map(a => +a.points || 0));
// اختيار متعدد: العلامة = مجموع نقاط ما اختاره، والعلامة الكاملة = مجموع كل الخيارات
const itemMax = it => it.multi ? it.answers.reduce((s, a) => s + (+a.points || 0), 0) : maxPts(it.answers);
const chosenList = it => it.multi ? (Array.isArray(it.chosen) ? it.chosen : []) : (it.chosen >= 0 ? [it.chosen] : []);
const itemEarned = it => chosenList(it).reduce((s, i) => s + (+it.answers[i]?.points || 0), 0);
const isAnswered = it => it.multi ? Array.isArray(it.chosen) : it.chosen >= 0;
const itemOf = (t, chosen) => ({ taskId: t.id, text: t.text, emoji: t.emoji, image: t.image, multi: !!t.multi, answers: clone(t.answers), chosen: chosen ?? (t.multi ? null : -1) });

function finalize(date, mid, tasks) {
  const rec = getRec(date, mid);
  const items = tasks.map(t => itemOf(t, rec.answers[t.id]));
  Object.assign(rec, { status: 'done', items, doneAt: new Date().toISOString() });
  recompute(rec);
  delete S.unlocks[mid + '|' + date];
  save(true);
}
function recompute(rec) {
  let earned = 0, max = 0;
  for (const it of rec.items) {
    max += itemMax(it);
    earned += itemEarned(it);
  }
  rec.earned = earned; rec.max = max;
  rec.pct = max ? Math.round(earned / max * 100) : 100;
}
const starsFor = pct => pct >= 90 ? 5 : pct >= 75 ? 4 : pct >= 60 ? 3 : pct >= 40 ? 2 : pct > 0 ? 1 : 0;
function messageFor(pct) {
  if (pct >= 90) return 'ممتاز! بارك الله فيك 🌟';
  if (pct >= 75) return 'رائع جداً! 👏';
  if (pct >= 60) return 'جيد، وبكرة أحسن 💪';
  if (pct >= 40) return 'لا بأس، حاول أكثر غداً 🌱';
  return 'غداً يوم جديد، نبدأ من جديد 🤍';
}
function ranking(date) {
  const done = S.members.map(m => ({ m, rec: getRec(date, m.id) })).filter(x => x.rec?.status === 'done')
    .sort((a, b) => b.rec.pct - a.rec.pct);
  let pos = 0, last = null;
  done.forEach((x, i) => { if (x.rec.pct !== last) { pos = i + 1; last = x.rec.pct; } x.pos = pos; });
  const pending = S.members.filter(m => getRec(date, m.id)?.status !== 'done').map(m => ({ m }));
  return { done, pending };
}
function balance(mid) {
  let pts = 0;
  for (const day of Object.values(S.records)) { const r = day[mid]; if (r?.status === 'done') pts += r.earned + (r.fact?.bonus || 0); }
  for (const r of S.redemptions) if (r.memberId === mid) pts -= r.cost;
  return pts;
}
const medal = p => p === 1 ? '🥇' : p === 2 ? '🥈' : p === 3 ? '🥉' : p;

function rankingHtml(date, meId) {
  const { done, pending } = ranking(date);
  if (!done.length) return '<div class="empty">لم يُنهِ أحد حسابه بعد</div>';
  return `<div class="ranking">${done.map(x => `
    <div class="rank-row ${x.m.id === meId ? 'me' : ''}"><div class="pos">${medal(x.pos)}</div>${avatar(x.m)}<div class="nm">${h(x.m.name)}</div><div class="pc">${x.rec.pct}%</div></div>`).join('')}
    ${pending.map(x => `<div class="rank-row pending"><div class="pos">⏳</div>${avatar(x.m)}<div class="nm">${h(x.m.name)}</div><div class="pc">لم يُجب بعد</div></div>`).join('')}</div>`;
}

// ================= أصوات =================
let actx = null;
function tone(freq, dur, when = 0, type = 'sine', vol = 0.18, slideTo = null) {
  if (!S.settings.sound) return;
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    const t0 = actx.currentTime + when;
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(actx.destination); o.start(t0); o.stop(t0 + dur + 0.05);
  } catch (e) { /* لا صوت */ }
}
const sfx = {
  tap: () => tone(700, 0.09, 0, 'triangle'),
  flip: () => tone(500, 0.25, 0.05, 'sine', 0.08, 180),
  wrong: () => { tone(220, 0.15, 0, 'square', 0.08); tone(180, 0.2, 0.15, 'square', 0.08); },
  win(stars) {
    const notes = [523, 659, 784, 1047, 1319];
    notes.slice(0, Math.max(2, stars)).forEach((f, i) => tone(f, 0.25, i * 0.13, 'triangle', 0.2));
    if (stars >= 4) [784, 1047, 1319].forEach((f, i) => tone(f, 0.5, 0.8 + i * 0.02, 'sine', 0.12));
  },
};

// ================= قصاصات الاحتفال =================
let confettiRun = 0;
function stopConfetti() { confettiRun++; const cv = document.getElementById('confetti'); cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); }
function confetti(amount = 160) {
  const cv = document.getElementById('confetti'), ctx = cv.getContext('2d');
  cv.width = innerWidth; cv.height = innerHeight;
  const colors = ['#8b5cf6', '#ec4899', '#f59e0b', '#22c55e', '#3b82f6', '#ef4444'];
  const ps = Array.from({ length: amount }, () => ({
    x: Math.random() * cv.width, y: -20 - Math.random() * cv.height * 0.5,
    w: 8 + Math.random() * 8, h: 12 + Math.random() * 10, c: colors[Math.random() * colors.length | 0],
    vy: 3 + Math.random() * 4, vx: -2 + Math.random() * 4, r: Math.random() * 6, vr: -0.2 + Math.random() * 0.4,
  }));
  const end = performance.now() + 3800, run = ++confettiRun;
  (function frame(now) {
    if (run !== confettiRun) return ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.clearRect(0, 0, cv.width, cv.height);
    for (const p of ps) {
      p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
    }
    if (now < end) requestAnimationFrame(frame); else ctx.clearRect(0, 0, cv.width, cv.height);
  })(performance.now());
}

// ================= الصور =================
function pickImage(maxSize = 480, capture = false) {
  return new Promise(resolve => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*';
    if (capture) inp.setAttribute('capture', 'user');
    inp.onchange = () => {
      const f = inp.files[0]; if (!f) return resolve(null);
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, maxSize / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(img.src);
        resolve(c.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => resolve(null);
      img.src = URL.createObjectURL(f);
    };
    inp.click();
  });
}

// ================= التنقل =================
let view = { name: 'home' };
function go(v) { if (['result', 'rewards', 'crown'].includes(view.name)) stopConfetti(); view = v; render(); scrollTo(0, 0); }
function render() {
  const fn = VIEWS[view.name] || VIEWS.home;
  $app.innerHTML = fn(view);
  AFTER[view.name]?.(view);
}

// ================= الشاشات =================
const VIEWS = {};
const AFTER = {};

VIEWS.home = () => {
  const d = today();
  const open = isOpenNow();
  const { done } = ranking(d);
  return `<div class="screen">
    <div class="topbar">
      <div class="grow"><h1>حساب يوم ${DAY_NAMES[parseYmd(d).getDay()]} <span dir="ltr" style="white-space:nowrap;unicode-bidi:isolate">${d.split('-').reverse().join('-')}</span> 🌙</h1></div>
      <button class="icon-btn" data-act="admin" title="إدارة">⚙️</button>
    </div>
    ${open ? '' : `<div class="banner">⏰ حساب اليوم مفتوح من ${fmtTime(S.settings.openTime)} حتى ${fmtTime(S.settings.endTime)}</div>`}
    ${weeklyHomeHtml()}
    <div class="members">${S.members.map(m => {
      const r = getRec(d, m.id);
      const badge = r?.status === 'done' ? `<div class="badge">✓ ${r.pct}%</div>` : r?.status === 'draft' && Object.keys(r.answers).length ? '<div class="badge draft">لم يكمل</div>' : '';
      return `<button class="member-tile" data-act="login" data-id="${m.id}">${badge}${crownMark(m.id)}${avatar(m)}<div class="name">${h(m.name)}</div></button>`;
    }).join('')}</div>
    ${done.length ? `<div class="rank-strip"><h3>🏆 ترتيب اليوم</h3>${rankingHtml(d)}</div>` : ''}
  </div>`;
};

// ---------- الرمز السري ----------
VIEWS.pin = v => {
  const m = v.memberId ? member(v.memberId) : null;
  const title = v.title || (m ? `أهلاً ${m.name}` : 'رمز أحد الوالدين');
  return `<div class="screen"><div class="topbar"><button class="icon-btn" data-act="back">→</button><div class="grow"></div></div>
    <div class="pin-wrap">
      ${m ? avatar(m) : '<div style="font-size:90px">🔐</div>'}
      <div class="pin-title">${h(title)}</div>
      <div style="font-size:22px;color:var(--muted)">${h(v.subtitle || 'أدخل رمزك السري')}</div>
      <div class="pin-dots" id="dots">${[0, 1, 2, 3].map(i => `<span class="${i < (v.entered || '').length ? 'on' : ''}"></span>`).join('')}</div>
      <div class="pin-pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-act="digit" data-d="${n}">${n}</button>`).join('')}
        <button data-act="pin-clear">⌫</button><button data-act="digit" data-d="0">0</button><span></span></div>
    </div></div>`;
};
function pinDigit(d) {
  view.entered = (view.entered || '') + d;
  sfx.tap();
  if (view.entered.length < 4) return render();
  const ok = view.memberId ? member(view.memberId).pin === view.entered : parents().some(p => p.pin === view.entered);
  if (ok) { const next = view.onOk; view.entered = ''; next(); return; }
  sfx.wrong();
  view.entered = '';
  render();
  document.getElementById('dots').classList.add('shake');
}
function askParentPin(title, subtitle, onOk, backTo) {
  go({ name: 'pin', title, subtitle: subtitle || 'يحتاج موافقة بابا أو ماما', onOk, backTo });
}

// ---------- صفحة الفرد ----------
VIEWS.member = v => {
  const m = member(v.memberId), d = today();
  const r = getRec(d, m.id);
  const tasks = tasksFor(m.id, d);
  let main;
  if (r?.status === 'done') {
    main = `<div class="panel"><h2>أنهيت حساب اليوم ✅</h2><div class="big-pct" style="font-size:80px">${r.pct}%</div>
      <div class="btn-row"><button class="btn primary" data-act="show-result" data-date="${d}">نتيجتي والترتيب</button></div></div>`;
  } else if (!tasks.length) {
    main = `<div class="panel"><h2>لا مهام لك اليوم 🎉</h2></div>`;
  } else if (!isOpenNow()) {
    main = `<div class="panel"><h2>⏰ لم يحن الوقت بعد</h2><p>حساب اليوم مفتوح من ${fmtTime(S.settings.openTime)} حتى ${fmtTime(S.settings.endTime)}</p></div>`;
  } else {
    const started = r?.status === 'draft' && Object.keys(r.answers).length;
    main = `<div class="panel"><h2>${started ? 'أكمل حساب اليوم' : 'حان وقت حساب اليوم'}</h2><p>${tasks.length} مهمة</p>
      <div class="btn-row"><button class="btn primary big" data-act="start" data-date="${d}">${started ? 'أكمل ▶' : 'ابدأ ▶'}</button></div></div>`;
  }
  const late = Object.keys(S.unlocks).filter(k => k.startsWith(m.id + '|')).map(k => k.split('|')[1]).sort();
  const lateHtml = late.length ? `<div class="panel"><h2>أيام فتحها لك الوالدان</h2><div class="btn-row">${late.map(ld =>
    `<button class="btn" data-act="start" data-date="${ld}">📅 ${fmtDate(ld)}</button>`).join('')}</div></div>` : '';
  return `<div class="screen">
    <div class="topbar"><button class="icon-btn" data-act="home">→</button><div class="grow"></div>
      <button class="btn small" data-act="rewards">🎁 الجوائز</button></div>
    <div class="hero">${avatar(m)}<div><div class="nm">${h(m.name)}</div><div class="coins">🪙 ${balance(m.id)} نقطة</div></div></div>
    ${main}${lateHtml}
    <div class="panel"><h2>آخر ٧ أيام</h2>${weekHtml(m.id)}</div>
  </div>`;
};
function weekHtml(mid) {
  const d = today(), cols = [];
  for (let i = 6; i >= 0; i--) {
    const day = addDays(d, -i), r = getRec(day, mid), done = r?.status === 'done';
    cols.push(`<div class="col"><div class="val">${done ? r.pct + '%' : '–'}</div>
      <div class="bar ${done ? '' : 'none'}" style="height:${done ? Math.max(4, r.pct * 1.0) : 4}px"></div>
      <div class="lbl">${DAY_SHORT[parseYmd(day).getDay()]}</div></div>`);
  }
  return `<div class="week">${cols.join('')}</div>`;
}

// ---------- الأسئلة (البطاقات المتقلّبة) ----------
function startQuiz(mid, date) {
  const tasks = tasksFor(mid, date);
  if (!tasks.length) return toast('لا مهام في هذا اليوم');
  let r = getRec(date, mid);
  if (r?.status === 'done') return go({ name: 'result', memberId: mid, date });
  if (!r) { r = { status: 'draft', answers: {} }; setRec(date, mid, r); }
  const firstOpen = tasks.findIndex(t => r.answers[t.id] === undefined);
  go({ name: 'quiz', memberId: mid, date, idx: firstOpen < 0 ? 0 : firstOpen, anim: 'enter' });
}
VIEWS.quiz = v => {
  const tasks = tasksFor(v.memberId, v.date);
  const t = tasks[v.idx], r = getRec(v.date, v.memberId);
  const chosen = r.answers[t.id];
  if (t.multi && !Array.isArray(v.sel)) v.sel = Array.isArray(chosen) ? [...chosen] : [];
  const isOn = i => t.multi ? v.sel.includes(i) : chosen === i;
  const n = t.answers.length;
  const cols = n <= 3 ? n : n === 4 ? 2 : n === 5 && t.multi ? 5 : 3;
  const late = v.date !== today();
  return `<div class="quiz">
    <div class="quiz-top">
      <button class="icon-btn" data-act="quiz-exit" title="خروج">✕</button>
      <div class="progress"><div style="width:${v.idx / tasks.length * 100}%"></div></div>
      <div class="count">${v.idx + 1}/${tasks.length}</div>
    </div>
    ${late ? `<div class="banner" style="margin:12px 0 0">📅 ${fmtDate(v.date)}</div>` : ''}
    <div class="stage"><div class="qcard ${v.anim || ''}" id="qcard">
      <div class="qmedia">${media(t)}</div>
      <div class="qtext">${h(t.text)}</div>
      <div class="answers" style="grid-template-columns:repeat(${cols},1fr)">${t.answers.map((a, i) => `
        <button class="ans ${isOn(i) ? (t.multi ? 'picked' : 'chosen') : ''}" data-act="${t.multi ? 'multi-toggle' : 'answer'}" data-i="${i}">
          ${a.image ? `<img src="${a.image}" alt="">` : a.emoji ? `<span class="em">${h(a.emoji)}</span>` : ''}
          <span>${h(a.label)}</span></button>`).join('')}</div>
      ${t.multi ? `<div class="multi-hint">اختر كل ما ينطبق، ثم اضغط «تم»</div>
        <button class="btn primary big" data-act="multi-done">${v.sel.length ? `تم ✓ (${v.sel.length})` : 'ولا واحدة — تم'}</button>` : ''}
    </div></div>
    <div class="quiz-bottom">
      ${v.idx > 0 ? '<button class="btn small" data-act="quiz-prev">→ السابق</button>' : '<span></span>'}
      <span></span>
    </div>
  </div>`;
};
let answering = false;
function multiToggle(i) {
  const k = view.sel.indexOf(i);
  if (k >= 0) view.sel.splice(k, 1); else view.sel.push(i);
  view.sel.sort((a, b) => a - b);
  view.anim = '';
  sfx.tap();
  render();
}
function answer(value, btn) {
  if (answering) return;
  answering = true;
  const v = view, tasks = tasksFor(v.memberId, v.date), t = tasks[v.idx];
  getRec(v.date, v.memberId).answers[t.id] = value;
  save();
  sfx.tap();
  btn.classList.add('picked');
  setTimeout(() => {
    document.getElementById('qcard').classList.add('turn');
    sfx.flip();
    setTimeout(() => {
      answering = false;
      const r = getRec(v.date, v.memberId);
      let next = tasks.findIndex((x, k) => k > v.idx && r.answers[x.id] === undefined);
      if (next === -1) next = tasks.findIndex(x => r.answers[x.id] === undefined);
      if (next !== -1) return go({ ...v, idx: next, anim: 'enter', sel: null });
      finalize(v.date, v.memberId, tasks);
      afterFinish(v.memberId, v.date);
    }, 480);
  }, 220);
}

// ---------- النتيجة ----------
VIEWS.result = v => {
  const m = member(v.memberId), r = getRec(v.date, v.memberId);
  const st = starsFor(r.pct);
  return `<div class="screen result">
    <div class="topbar"><button class="icon-btn" data-act="home">🏠</button><div class="grow"><div class="sub">${fmtDate(v.date)}</div></div></div>
    ${avatar(m)}
    <div class="big-pct">${r.pct}%</div>
    <div class="stars">${[0, 1, 2, 3, 4].map(i => `<span class="${i < st ? '' : 'off'}" style="animation-delay:${0.3 + i * 0.15}s">⭐</span>`).join('')}</div>
    <div class="msg">${messageFor(r.pct)}</div>
    <div class="earned">+${r.earned} نقطة 🪙${r.fact?.bonus ? ` · +${r.fact.bonus} سؤال المسابقة` : ''} · رصيدك ${balance(m.id)}</div>
    <div class="panel" style="margin-top:24px;text-align:right"><h2 style="text-align:center">🏆 ترتيب العائلة اليوم</h2>${rankingHtml(v.date, m.id)}</div>
    <div class="panel"><button class="btn small" data-act="toggle-details">${v.details ? 'إخفاء' : 'عرض'} تفاصيل إجاباتي</button>
      ${v.details ? `<div class="details">${r.items.map(it => {
        const picked = chosenList(it).map(i => it.answers[i]).filter(Boolean);
        const txt = picked.length ? picked.map(a => (a.emoji || '') + ' ' + a.label).join('، ') : '—';
        return `<div class="detail-row"><span style="font-size:30px">${it.image ? '🖼️' : h(it.emoji)}</span><span class="t">${h(it.text)}</span><span>${h(txt)}</span><span class="p">${itemEarned(it)}/${itemMax(it)}</span></div>`;
      }).join('')}</div>` : ''}</div>
    <div class="btn-row"><button class="btn primary big" data-act="home">تم 👍</button></div>
  </div>`;
};
AFTER.result = v => {
  if (!v.celebrate) return;
  v.celebrate = false;
  const st = starsFor(getRec(v.date, v.memberId).pct);
  setTimeout(() => { sfx.win(st); if (st >= 2) confetti(st >= 4 ? 220 : 120); }, 250);
};

// ---------- الجوائز ----------
VIEWS.rewards = v => {
  const m = member(v.memberId), bal = balance(m.id);
  const mine = S.redemptions.filter(r => r.memberId === m.id).slice(-10).reverse();
  return `<div class="screen">
    <div class="topbar"><button class="icon-btn" data-act="to-member">→</button><div class="grow"><h1>🎁 الجوائز</h1></div></div>
    <div class="hero">${avatar(m)}<div><div class="nm">${h(m.name)}</div><div class="coins">🪙 ${bal} نقطة</div></div></div>
    <div class="rewards">${S.rewards.map(rw => `<div class="reward"><div class="em">${h(rw.emoji)}</div><div class="nm">${h(rw.name)}</div>
      <div class="cost">🪙 ${rw.cost}</div>
      <button class="btn ${bal >= rw.cost ? 'good' : ''} small" data-act="redeem" data-id="${rw.id}" ${bal >= rw.cost ? '' : 'disabled'}>${bal >= rw.cost ? 'أريدها!' : `ينقصك ${rw.cost - bal}`}</button></div>`).join('') || '<div class="empty">لا جوائز بعد</div>'}</div>
    ${mine.length ? `<div class="panel" style="margin-top:22px;text-align:right"><h2>جوائزي السابقة</h2>${mine.map(r => `<div class="detail-row"><span>${h(r.emoji)}</span><span class="t">${h(r.name)}</span><span>${fmtDate(r.at)}</span><span class="p">-${r.cost}</span></div>`).join('')}</div>` : ''}
  </div>`;
};
function redeem(mid, rid) {
  const rw = S.rewards.find(x => x.id === rid);
  if (!rw || balance(mid) < rw.cost) return;
  askParentPin(`${rw.emoji} ${rw.name}`, 'موافقة بابا أو ماما', () => {
    S.redemptions.push({ id: uid('x'), memberId: mid, rewardId: rw.id, name: rw.name, emoji: rw.emoji, cost: rw.cost, at: today() });
    save(true);
    go({ name: 'rewards', memberId: mid });
    sfx.win(5); confetti(200); toast(`مبروك! ${rw.emoji} ${rw.name}`);
  }, { name: 'rewards', memberId: mid });
}

// ================= الإدارة =================
const ADMIN_TABS = [['tasks', '📋 المهام'], ['members', '👨‍👩‍👧‍👦 الأفراد'], ['log', '📅 السجل'], ['rewards', '🎁 الجوائز'], ['settings', '⚙️ الإعدادات']];
VIEWS.admin = v => {
  const tab = v.tab || 'tasks';
  return `<div class="screen">
    <div class="topbar"><button class="icon-btn" data-act="home">🏠</button><div class="grow"><h1>الإدارة</h1></div></div>
    ${!S.pinsChanged ? '<div class="note warn" style="margin-bottom:16px">⚠️ الرموز السرية ما زالت الافتراضية (1111، 2222، …). غيّروها من تبويب «الأفراد».</div>' : ''}
    <div class="tabs">${ADMIN_TABS.map(([k, l]) => `<button class="tab ${k === tab ? 'on' : ''}" data-act="admin-tab" data-tab="${k}">${l}</button>`).join('')}</div>
    ${ADMIN[tab](v)}
  </div>`;
};
const ADMIN = {};
const daysLabel = days => days.length === 7 ? 'كل يوم' : days.length === 5 && SCHOOL_DAYS.every(d => days.includes(d)) ? 'أيام المدرسة' : days.map(d => DAY_SHORT[d]).join('، ');

ADMIN.tasks = v => {
  const f = v.filter || 'all';
  const list = S.tasks.filter(t => f === 'all' || t.assignees.includes(f));
  return `<div class="chips"><button class="chip ${f === 'all' ? 'on' : ''}" data-act="task-filter" data-id="all">الكل</button>
      ${S.members.map(m => `<button class="chip ${f === m.id ? 'on' : ''}" data-act="task-filter" data-id="${m.id}">${h(m.name)}</button>`).join('')}</div>
    <div class="btn-row" style="justify-content:flex-start;margin:0 0 16px"><button class="btn primary" data-act="task-new">+ مهمة جديدة</button></div>
    <div class="task-grid">${list.map(t => {
      const i = S.tasks.indexOf(t);
      return `<div class="task-tile ${t.active ? '' : 'off'}">
        <button class="tt-body" data-act="task-edit" data-id="${t.id}">
          <div class="tt-em">${t.image ? `<img src="${t.image}">` : h(t.emoji)}</div>
          <div class="tt-name">${h(t.text)}</div>
          <div class="tt-meta">${daysLabel(t.days)}<br>${t.multi ? 'متعدد · ' : ''}${t.answers.length} إجابات · ${itemMax(t)} نقاط${t.active ? '' : '<br>⏸ موقوفة'}</div>
          <div class="mini-avs">${t.assignees.map(id => avatar(member(id))).join('')}</div>
        </button>
        <div class="tt-move">
          <button data-act="task-up" data-i="${i}" ${i === 0 ? 'disabled' : ''} title="قبل">→</button>
          <button data-act="task-down" data-i="${i}" ${i === S.tasks.length - 1 ? 'disabled' : ''} title="بعد">←</button>
        </div></div>`;
    }).join('') || '<div class="empty">لا مهام</div>'}</div>
    <div class="hint" style="margin-top:12px">اضغط على أي مربع لتعديله، والأسهم لتغيير ترتيب ظهور المهمة.</div>`;
};

// ---------- محرّر المهمة ----------
VIEWS.taskEdit = v => {
  const t = v.draft;
  return `<div class="screen">
    <div class="topbar"><button class="icon-btn" data-act="task-cancel">→</button><div class="grow"><h1>${v.isNew ? 'مهمة جديدة' : 'تعديل مهمة'}</h1></div></div>
    <div class="form">
      <div class="field"><label>نص السؤال</label><input class="inp" id="f-text" value="${h(t.text)}" placeholder="مثال: صلاة الفجر"></div>
      <div class="field"><label>صورة السؤال</label>
        <div class="img-field"><input class="inp em" id="f-emoji" value="${h(t.emoji)}" maxlength="8" title="رمز تعبيري">
          <span>أو</span><div class="thumb" data-act="task-img">${t.image ? `<img src="${t.image}">` : 'صورة'}</div>
          ${t.image ? '<button class="btn small danger" data-act="task-img-del">حذف الصورة</button>' : ''}</div>
        <div class="hint">اكتب رمزاً تعبيرياً، أو اضغط المربع لاختيار صورة (مثل صورة بنت تفرش أسنانها لرغد). الصورة تظهر بدل الرمز.</div></div>
      <div class="field"><label>لمن هذه المهمة؟</label><div class="pick-grid">${S.members.map(m => `
        <button class="pick ${t.assignees.includes(m.id) ? 'on' : ''}" data-act="toggle-assignee" data-id="${m.id}">${avatar(m)}${h(m.name)}</button>`).join('')}</div></div>
      <div class="field"><label>في أي أيام؟</label><div class="pick-grid">${ALL_DAYS.map(d => `
        <button class="pick ${t.days.includes(d) ? 'on' : ''}" data-act="toggle-day" data-d="${d}">${DAY_NAMES[d]}</button>`).join('')}</div>
        <div class="btn-row" style="justify-content:flex-start;margin-top:10px"><button class="btn small" data-act="days-all">كل يوم</button><button class="btn small" data-act="days-school">أيام المدرسة (أحد–خميس)</button></div></div>
      <div class="field"><label>الإجابات ونقاط كل إجابة</label>
        <div class="list" id="answers">${t.answers.map((a, i) => `<div class="ans-edit" data-i="${i}">
          <input class="inp em a-emoji" value="${h(a.emoji)}" maxlength="8" title="رمز">
          <div class="thumb" data-act="ans-img" data-i="${i}">${a.image ? `<img src="${a.image}">` : 'صورة'}</div>
          <input class="inp a-label" value="${h(a.label)}" placeholder="نص الإجابة">
          <input class="inp sm a-points" type="number" min="0" max="100" value="${+a.points || 0}" title="النقاط">
          <span>نقطة</span>
          ${a.image ? `<button class="btn small" data-act="ans-img-del" data-i="${i}">بلا صورة</button>` : ''}
          <button class="btn small" data-act="ans-up" data-i="${i}" ${i === 0 ? 'disabled' : ''} title="للأعلى">▲</button>
          <button class="btn small" data-act="ans-down" data-i="${i}" ${i === t.answers.length - 1 ? 'disabled' : ''} title="للأسفل">▼</button>
          <button class="btn small danger" data-act="ans-del" data-i="${i}">حذف</button></div>`).join('')}</div>
        <div class="btn-row" style="justify-content:flex-start;margin-top:10px"><button class="btn small" data-act="ans-add">+ إجابة</button>
          ${Object.entries(PRESETS).map(([k, p]) => `<button class="btn small" data-act="ans-preset" data-k="${k}">قالب: ${h(p.name)}</button>`).join('')}</div>
        <label style="display:block;margin-top:14px;font-size:20px;font-weight:700"><input type="checkbox" id="f-multi" ${t.multi ? 'checked' : ''} style="width:22px;height:22px;vertical-align:middle"> يمكن اختيار أكثر من إجابة (مثل: بعد أي صلاة قلت الأذكار)</label>
        <div class="hint">${t.multi ? 'اختيار متعدد: العلامة = مجموع نقاط ما اختاره، والعلامة الكاملة = مجموع كل الخيارات.' : 'إجابة واحدة: أعلى نقاط بين الإجابات = وزن المهمة في العلامة.'}</div></div>
      <div class="field"><label><input type="checkbox" id="f-active" ${t.active ? 'checked' : ''} style="width:22px;height:22px;vertical-align:middle"> المهمة مفعّلة</label></div>
      <div class="btn-row"><button class="btn primary" data-act="task-save">💾 حفظ</button>
        ${v.isNew ? '' : '<button class="btn danger" data-act="task-delete">حذف المهمة</button>'}</div>
    </div></div>`;
};
function syncTaskDraft() {
  if (view.name !== 'taskEdit') return;
  const t = view.draft, q = id => document.getElementById(id);
  t.text = q('f-text').value.trim(); t.emoji = q('f-emoji').value.trim(); t.active = q('f-active').checked; t.multi = q('f-multi').checked;
  document.querySelectorAll('#answers .ans-edit').forEach(el => {
    const a = t.answers[+el.dataset.i];
    a.emoji = el.querySelector('.a-emoji').value.trim();
    a.label = el.querySelector('.a-label').value.trim();
    a.points = Math.max(0, +el.querySelector('.a-points').value || 0);
  });
}
function saveTask() {
  syncTaskDraft();
  const t = view.draft;
  if (!t.text) return toast('اكتب نص السؤال');
  if (!t.assignees.length) return toast('اختر فرداً واحداً على الأقل');
  if (!t.days.length) return toast('اختر يوماً واحداً على الأقل');
  if (t.answers.length < 2) return toast('أضف إجابتين على الأقل');
  if (t.answers.some(a => !a.label && !a.emoji && !a.image)) return toast('كل إجابة تحتاج نصاً أو رمزاً أو صورة');
  t.days.sort();
  const i = S.tasks.findIndex(x => x.id === t.id);
  if (i >= 0) S.tasks[i] = t; else S.tasks.push(t);
  save(true); toast('تم الحفظ ✓');
  go({ name: 'admin', tab: 'tasks', filter: view.filter });
}

// ---------- الأفراد ----------
ADMIN.members = () => `<div class="note" style="margin-bottom:16px">اضغط على أي فرد لتغيير اسمه أو صورته أو رمزه السري.</div>
  <div class="list">${S.members.map(m => `<button class="row" data-act="member-edit" data-id="${m.id}" style="text-align:right">
    ${avatar(m)}<div class="main"><b>${h(m.name)}</b><div class="meta">${m.role === 'parent' ? 'والد/ة (يدخل الإدارة)' : 'ابن/ابنة'} · رصيد ${balance(m.id)} نقطة</div></div><span>✏️</span></button>`).join('')}</div>`;

VIEWS.memberEdit = v => {
  const m = v.draft;
  return `<div class="screen">
    <div class="topbar"><button class="icon-btn" data-act="admin-back" data-tab="members">→</button><div class="grow"><h1>${h(m.name)}</h1></div></div>
    <div class="form">
      <div class="field"><label>الصورة</label><div class="img-field">${avatar(m, 'photo-big')}
        <button class="btn" data-act="m-photo" data-cap="1">📷 التقاط صورة</button>
        <button class="btn" data-act="m-photo">🖼️ من المعرض</button></div></div>
      <div class="field"><label>الاسم</label><input class="inp" id="m-name" value="${h(m.name)}"></div>
      <div class="field"><label>الرمز السري (4 أرقام)</label><input class="inp" id="m-pin" value="${h(m.pin)}" inputmode="numeric" maxlength="4" style="max-width:200px;letter-spacing:8px;direction:ltr;text-align:center"></div>
      <div class="field"><label style="font-size:20px"><input type="checkbox" id="m-simple" ${m.simpleFacts ? 'checked' : ''} style="width:22px;height:22px;vertical-align:middle"> 🌸 معلومات مبسّطة فقط (معلومة اليوم)</label></div>
      <div class="field"><label>اللون</label><input type="color" id="m-color" value="${h(m.color)}" style="width:90px;height:56px;border:none"></div>
      <div class="btn-row"><button class="btn primary" data-act="member-save">💾 حفظ</button></div>
    </div></div>`;
};
function saveMember() {
  const m = view.draft, q = id => document.getElementById(id);
  m.name = q('m-name').value.trim(); m.pin = q('m-pin').value.trim(); m.color = q('m-color').value; m.simpleFacts = q('m-simple').checked;
  if (!m.name) return toast('اكتب الاسم');
  if (!/^\d{4}$/.test(m.pin)) return toast('الرمز السري 4 أرقام');
  const i = S.members.findIndex(x => x.id === m.id);
  if (S.members[i].pin !== m.pin) S.pinsChanged = true;
  S.members[i] = m;
  save(true); toast('تم الحفظ ✓');
  go({ name: 'admin', tab: 'members' });
}

// ---------- السجل ----------
ADMIN.log = v => {
  const d = v.date || today();
  return `<div class="form" style="margin-bottom:18px"><div class="img-field">
      <button class="btn small" data-act="log-day" data-date="${addDays(d, -1)}">→ اليوم السابق</button>
      <input type="date" class="inp" id="log-date" value="${d}" max="${today()}" style="max-width:240px">
      <button class="btn small" data-act="log-day" data-date="${addDays(d, 1)}" ${d >= today() ? 'disabled' : ''}>اليوم التالي ←</button>
      <b style="font-size:22px">${fmtDate(d)}</b></div></div>
    <div class="list">${S.members.map(m => {
      const r = getRec(d, m.id), n = tasksFor(m.id, d).length, unlocked = S.unlocks[m.id + '|' + d];
      const status = r?.status === 'done' ? `✅ ${r.pct}% (${r.earned}/${r.max})` : r?.status === 'draft' ? `⏳ بدأ ولم يكمل (${Object.keys(r.answers).length}/${n})` : n ? '— لم يُجب' : 'لا مهام';
      return `<div class="row">${avatar(m)}<div class="main"><b>${h(m.name)}</b><div class="meta">${status}${unlocked ? ' · 🔓 مفتوح له' : ''}</div></div>
        ${n ? `<button class="btn small" data-act="rec-edit" data-id="${m.id}" data-date="${d}">${r?.status === 'done' ? 'تعديل الإجابات' : 'إدخال نيابةً'}</button>` : ''}
        ${n && r?.status !== 'done' && d !== today() ? `<button class="btn small" data-act="unlock" data-id="${m.id}" data-date="${d}">${unlocked ? 'إغلاق' : '🔓 فتح له ليجيب'}</button>` : ''}
        ${r ? `<button class="btn small danger" data-act="rec-clear" data-id="${m.id}" data-date="${d}">مسح</button>` : ''}</div>`;
    }).join('')}</div>`;
};
AFTER.admin = v => {
  const el = document.getElementById('log-date');
  if (el) el.onchange = () => el.value && go({ ...view, date: el.value > today() ? today() : el.value });
};

VIEWS.recEdit = v => {
  const m = member(v.memberId);
  return `<div class="screen">
    <div class="topbar"><button class="icon-btn" data-act="admin-back" data-tab="log">→</button><div class="grow"><h1>${h(m.name)}</h1><div class="sub">${fmtDate(v.date)}</div></div></div>
    <div class="form">${v.items.map((it, i) => `<div class="field"><label>${it.image ? '🖼️' : h(it.emoji)} ${h(it.text)}</label>
      <div class="pick-grid">${it.answers.map((a, j) => `<button class="pick ${chosenList(it).includes(j) ? 'on' : ''}" data-act="rec-pick" data-i="${i}" data-j="${j}">
        <span style="font-size:28px">${a.image ? '🖼️' : h(a.emoji)}</span>${h(a.label)} (${a.points})</button>`).join('')}</div>
      ${it.multi ? '<div class="hint">اختيار متعدد: اضغط كل ما ينطبق (أو لا شيء)</div>' : ''}</div>`).join('')}
      <div class="btn-row"><button class="btn primary" data-act="rec-save">💾 حفظ</button></div></div></div>`;
};
function openRecEdit(mid, date) {
  const r = getRec(date, mid);
  let items;
  if (r?.status === 'done') items = clone(r.items);
  else items = tasksFor(mid, date).map(t => itemOf(t, r?.answers?.[t.id] ?? (t.multi ? [] : -1)));
  go({ name: 'recEdit', memberId: mid, date, items });
}
function saveRecEdit() {
  const v = view;
  if (v.items.some(it => !isAnswered(it))) return toast('اختر إجابة لكل مهمة');
  const old = getRec(v.date, v.memberId);
  const rec = { status: 'done', answers: Object.fromEntries(v.items.map(it => [it.taskId, it.chosen])), items: v.items, doneAt: old?.doneAt || new Date().toISOString(), editedAt: new Date().toISOString() };
  if (old?.fact) rec.fact = old.fact;
  recompute(rec);
  setRec(v.date, v.memberId, rec);
  delete S.unlocks[v.memberId + '|' + v.date];
  save(true); toast('تم الحفظ ✓');
  go({ name: 'admin', tab: 'log', date: v.date });
}

// ---------- الجوائز (إدارة) ----------
ADMIN.rewards = () => {
  const hist = S.redemptions.slice(-30).reverse();
  return `<div class="note" style="margin-bottom:16px">النقاط التي يجمعها كل فرد من مهامه تُستبدل بهذه الجوائز (بموافقة أحد الوالدين).</div>
    <div class="list" id="rw-list">${S.rewards.map((r, i) => `<div class="ans-edit" data-i="${i}">
      <input class="inp em rw-emoji" value="${h(r.emoji)}" maxlength="8"><input class="inp rw-name" value="${h(r.name)}" placeholder="اسم الجائزة">
      <input class="inp sm rw-cost" type="number" min="1" value="${r.cost}"><span>نقطة</span>
      <button class="btn small danger" data-act="rw-del" data-i="${i}">حذف</button></div>`).join('')}</div>
    <div class="btn-row" style="justify-content:flex-start"><button class="btn small" data-act="rw-add">+ جائزة</button><button class="btn primary small" data-act="rw-save">💾 حفظ الجوائز</button></div>
    <div class="panel" style="margin-top:24px;text-align:right"><h2>آخر الجوائز المستبدلة</h2>${hist.map(r => `<div class="detail-row">${avatar(member(r.memberId))}<span class="t">${h(r.emoji)} ${h(r.name)}</span><span>${fmtDate(r.at)}</span><span class="p">-${r.cost}</span>
      <button class="btn small danger" data-act="redemption-undo" data-id="${r.id}">تراجع</button></div>`).join('') || '<div class="empty">لا شيء بعد</div>'}</div>`;
};
function syncRewards() {
  document.querySelectorAll('#rw-list .ans-edit').forEach(el => {
    const r = S.rewards[+el.dataset.i];
    r.emoji = el.querySelector('.rw-emoji').value.trim();
    r.name = el.querySelector('.rw-name').value.trim();
    r.cost = Math.max(1, +el.querySelector('.rw-cost').value || 1);
  });
}

// ---------- الإعدادات ----------
ADMIN.settings = () => {
  const s = S.settings;
  const lb = s.lastBackup ? `آخر نسخة احتياطية: ${fmtDate(s.lastBackup.slice(0, 10))}` : 'لم تُؤخذ نسخة احتياطية بعد';
  return `<div class="form">
    <div class="field"><label>متى يُفتح حساب اليوم؟</label><input type="time" class="inp" id="s-open" value="${h(s.openTime)}" style="max-width:220px;direction:ltr"></div>
    <div class="field"><label>متى ينتهي (يُقفل)؟</label><input type="time" class="inp" id="s-end" value="${h(s.endTime)}" style="max-width:220px;direction:ltr">
      <div class="hint">اختر أي وقت. إذا كان بعد منتصف الليل (مثل 1:30) فمن يجيب قبله تُحسب إجابته لليوم السابق. إذا جعلت الوقتين متساويين يبقى مفتوحاً طوال اليوم.</div></div>
    <div class="field"><label><input type="checkbox" id="s-sound" ${s.sound ? 'checked' : ''} style="width:22px;height:22px;vertical-align:middle"> أصوات التشجيع</label></div>
    <div class="btn-row" style="justify-content:flex-start"><button class="btn primary" data-act="settings-save">💾 حفظ الإعدادات</button></div>
  </div>
  ${remindersSettingsHtml()}
  <div class="form" style="margin-top:22px">
    <div class="field"><label>💾 النسخ الاحتياطي</label><div class="note ${s.lastBackup ? '' : 'warn'}">${lb}. كل البيانات محفوظة على هذا التابلت فقط؛ خذوا نسخة احتياطية كل أسبوع واحفظوها في Google Drive أو أرسلوها لأنفسكم.</div></div>
    <div class="btn-row" style="justify-content:flex-start"><button class="btn" data-act="backup">⬇️ تنزيل نسخة احتياطية</button><button class="btn" data-act="restore">⬆️ استرجاع من نسخة</button></div>
  </div>
  <div class="form" style="margin-top:22px"><div class="field"><label>منطقة الخطر</label></div>
    <div class="btn-row" style="justify-content:flex-start"><button class="btn danger" data-act="reset-all">حذف كل البيانات والبدء من جديد</button></div></div>`;
};
function backup() {
  const blob = new Blob([JSON.stringify(S)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `حساب-اليوم-نسخة-${ymd(new Date())}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  S.settings.lastBackup = new Date().toISOString(); save(true); render();
}
function restore() {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'application/json,.json';
  inp.onchange = async () => {
    try {
      const data = JSON.parse(await inp.files[0].text());
      if (!data.members || !data.tasks || !data.records) throw new Error('ملف غير صالح');
      if (!confirm('سيتم استبدال كل البيانات الحالية بالنسخة الاحتياطية. متابعة؟')) return;
      S = migrate(data); save(true); toast('تم الاسترجاع ✓'); go({ name: 'admin', tab: 'settings' });
    } catch (e) { toast('تعذّر الاسترجاع: ' + e.message); }
  };
  inp.click();
}
function migrate(data) {
  const d = defaultState();
  const old = data.settings || {};
  if (old.openHour !== undefined && !old.openTime) old.openTime = old.openHour === 0 ? '00:00' : pad(old.openHour) + ':00';
  if (old.dayEndHour !== undefined && !old.endTime) old.endTime = old.openHour === 0 ? '00:00' : pad(old.dayEndHour) + ':00';
  delete old.openHour; delete old.dayEndHour;
  data.settings = { ...d.settings, ...old };
  reminderDefaults(data.settings);
  weeklyDefaults(data);
  factsDefaults(data);
  for (const k of ['records', 'unlocks']) data[k] ||= {};
  for (const k of ['rewards', 'redemptions']) data[k] ||= [];
  return data;
}

// ================= معالجة الضغطات =================
const ACTIONS = {
  home: () => go({ name: 'home' }),
  login: el => {
    const id = el.dataset.id;
    sfx.tap();
    go({ name: 'pin', memberId: id, onOk: () => go({ name: 'member', memberId: id }), backTo: { name: 'home' } });
  },
  back: () => go(view.backTo || { name: 'home' }),
  digit: el => pinDigit(el.dataset.d),
  'pin-clear': () => { view.entered = (view.entered || '').slice(0, -1); render(); },
  admin: () => askParentPin('الإدارة', 'رمز بابا أو ماما', () => go({ name: 'admin', tab: 'tasks' }), { name: 'home' }),
  start: el => startQuiz(view.memberId, el.dataset.date),
  'show-result': el => go({ name: 'result', memberId: view.memberId, date: el.dataset.date }),
  rewards: () => go({ name: 'rewards', memberId: view.memberId }),
  'to-member': () => go({ name: 'member', memberId: view.memberId }),
  redeem: el => redeem(view.memberId, el.dataset.id),
  answer: el => answer(+el.dataset.i, el),
  'multi-toggle': el => multiToggle(+el.dataset.i),
  'multi-done': el => answer([...view.sel], el),
  'quiz-prev': () => go({ ...view, idx: view.idx - 1, anim: 'back-in', sel: null }),
  'quiz-exit': () => { save(true); go({ name: 'member', memberId: view.memberId }); },
  'toggle-details': () => { view.details = !view.details; render(); },

  'admin-tab': el => go({ name: 'admin', tab: el.dataset.tab }),
  'admin-back': el => go({ name: 'admin', tab: el.dataset.tab }),
  'task-filter': el => go({ ...view, filter: el.dataset.id }),
  'task-new': () => go({ name: 'taskEdit', isNew: true, filter: view.filter, draft: { id: uid('t'), text: '', emoji: '⭐', image: '', assignees: view.filter && view.filter !== 'all' ? [view.filter] : [], days: [...ALL_DAYS], answers: clone(PRESETS.partial.answers), active: true } }),
  'task-edit': el => go({ name: 'taskEdit', filter: view.filter, draft: clone(S.tasks.find(t => t.id === el.dataset.id)) }),
  'task-up': el => { const i = +el.dataset.i; [S.tasks[i - 1], S.tasks[i]] = [S.tasks[i], S.tasks[i - 1]]; save(); render(); },
  'task-down': el => { const i = +el.dataset.i; [S.tasks[i + 1], S.tasks[i]] = [S.tasks[i], S.tasks[i + 1]]; save(); render(); },
  'task-cancel': () => go({ name: 'admin', tab: 'tasks', filter: view.filter }),
  'task-save': () => saveTask(),
  'task-delete': () => {
    if (!confirm('حذف هذه المهمة؟ (النتائج السابقة تبقى محفوظة)')) return;
    S.tasks = S.tasks.filter(t => t.id !== view.draft.id); save(true); go({ name: 'admin', tab: 'tasks', filter: view.filter });
  },
  'task-img': async () => { syncTaskDraft(); const img = await pickImage(600); if (img) { view.draft.image = img; render(); } },
  'task-img-del': () => { syncTaskDraft(); view.draft.image = ''; render(); },
  'toggle-assignee': el => { syncTaskDraft(); const a = view.draft.assignees, id = el.dataset.id; view.draft.assignees = a.includes(id) ? a.filter(x => x !== id) : [...a, id]; render(); },
  'toggle-day': el => { syncTaskDraft(); const d = +el.dataset.d, a = view.draft.days; view.draft.days = a.includes(d) ? a.filter(x => x !== d) : [...a, d]; render(); },
  'days-all': () => { syncTaskDraft(); view.draft.days = [...ALL_DAYS]; render(); },
  'days-school': () => { syncTaskDraft(); view.draft.days = [...SCHOOL_DAYS]; render(); },
  'ans-add': () => { syncTaskDraft(); view.draft.answers.push({ label: '', emoji: '', points: 0 }); render(); },
  'ans-up': el => { syncTaskDraft(); const a = view.draft.answers, i = +el.dataset.i; [a[i - 1], a[i]] = [a[i], a[i - 1]]; render(); },
  'ans-down': el => { syncTaskDraft(); const a = view.draft.answers, i = +el.dataset.i; [a[i + 1], a[i]] = [a[i], a[i + 1]]; render(); },
  'ans-del': el => { syncTaskDraft(); view.draft.answers.splice(+el.dataset.i, 1); render(); },
  'ans-preset': el => { syncTaskDraft(); const p = PRESETS[el.dataset.k]; view.draft.answers = clone(p.answers); view.draft.multi = !!p.multi; render(); },
  'ans-img': async el => { syncTaskDraft(); const img = await pickImage(400); if (img) { view.draft.answers[+el.dataset.i].image = img; render(); } },
  'ans-img-del': el => { syncTaskDraft(); delete view.draft.answers[+el.dataset.i].image; render(); },

  'member-edit': el => go({ name: 'memberEdit', draft: clone(member(el.dataset.id)) }),
  'm-photo': async el => {
    const q = id => document.getElementById(id), m = view.draft;
    m.name = q('m-name').value; m.pin = q('m-pin').value; m.color = q('m-color').value; m.simpleFacts = q('m-simple').checked;
    const img = await pickImage(360, !!el.dataset.cap); if (img) { m.photo = img; render(); }
  },
  'member-save': () => saveMember(),

  'log-day': el => go({ ...view, date: el.dataset.date }),
  'rec-edit': el => openRecEdit(el.dataset.id, el.dataset.date),
  'rec-pick': el => {
    const it = view.items[+el.dataset.i], j = +el.dataset.j;
    if (it.multi) { const c = Array.isArray(it.chosen) ? it.chosen : []; it.chosen = c.includes(j) ? c.filter(x => x !== j) : [...c, j].sort((a, b) => a - b); }
    else it.chosen = j;
    render();
  },
  'rec-save': () => saveRecEdit(),
  'rec-clear': el => {
    if (!confirm(`مسح إجابات ${member(el.dataset.id).name} في ${fmtDate(el.dataset.date)}؟`)) return;
    delete S.records[el.dataset.date][el.dataset.id]; save(true); render();
  },
  unlock: el => {
    const k = el.dataset.id + '|' + el.dataset.date;
    if (S.unlocks[k]) delete S.unlocks[k]; else S.unlocks[k] = true;
    save(true); render();
    if (S.unlocks[k]) toast(`سيظهر هذا اليوم في صفحة ${member(el.dataset.id).name}`);
  },

  'rw-add': () => { syncRewards(); S.rewards.push({ id: uid('r'), name: '', emoji: '🎁', cost: 50 }); render(); },
  'rw-del': el => { syncRewards(); S.rewards.splice(+el.dataset.i, 1); save(); render(); },
  'rw-save': () => { syncRewards(); S.rewards = S.rewards.filter(r => r.name); save(true); toast('تم الحفظ ✓'); render(); },
  'redemption-undo': el => {
    if (!confirm('التراجع عن هذه الجائزة وإرجاع النقاط؟')) return;
    S.redemptions = S.redemptions.filter(r => r.id !== el.dataset.id); save(true); render();
  },

  'settings-save': () => {
    const o = document.getElementById('s-open').value, e = document.getElementById('s-end').value;
    if (!o || !e) return toast('اختر وقت الفتح ووقت الانتهاء');
    syncReminderTimes();
    S.settings.openTime = o; S.settings.endTime = e;
    S.settings.sound = document.getElementById('s-sound').checked;
    save(true); toast('تم الحفظ ✓');
  },
  backup: () => backup(),
  restore: () => restore(),
  'reset-all': () => {
    if (!confirm('سيتم حذف كل شيء: الصور والمهام والنتائج والنقاط. هل أنت متأكد؟')) return;
    if (!confirm('تأكيد أخير: لا يمكن التراجع. حذف كل البيانات؟')) return;
    S = defaultState(); save(true); go({ name: 'home' });
  },
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const fn = ACTIONS[el.dataset.act];
  if (fn) fn(el, e);
});

// ================= التشغيل =================
(async function init() {
  try {
    await DB.open();
    const saved = await DB.get('state');
    S = migrate(saved || defaultState());
    if (!saved) await DB.set('state', S);
    if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
  } catch (e) {
    S = defaultState();
    toast('تنبيه: التخزين غير متاح، البيانات لن تُحفظ');
  }
  render();
  // تحديث الشاشة الرئيسية كل دقيقة (لفتح التقييم مساءً وتغيّر اليوم)
  setInterval(() => { if (view.name === 'home' || view.name === 'member') render(); }, 60000);
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    // عند وصول نسخة جديدة يُعاد تحميل الصفحة مرة واحدة تلقائياً
    const hadController = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController && !reloaded && (view.name === 'home' || view.name === 'pin')) { reloaded = true; location.reload(); }
    });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {});
  }
})();

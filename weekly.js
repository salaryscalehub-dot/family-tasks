'use strict';
/* نجم الأسبوع: الفائز بأعلى معدل (الجمعة ← الخميس) يختار صندوقاً من ثلاثة.
   يُحمَّل بعد app.js و reminders.js ويستخدم دوالهما. */

const TIERS = [['normal', 'عادية', '#60a5fa'], ['good', 'جيدة', '#a855f7'], ['big', 'كبرى', '#f59e0b']];
const TIER_NAME = Object.fromEntries(TIERS.map(([k, n]) => [k, n]));
const P_ = (emoji, name) => ({ id: uid('p'), emoji, name });

function weeklyDefaults(data) {
  data.weeklyPrizes ||= {
    kids: {
      normal: [P_('🍦', 'آيس كريم'), P_('🎮', 'نصف ساعة ألعاب إضافية'), P_('🍬', 'حلوى من اختياره')],
      good: [P_('🍗', 'يختار غداء الجمعة'), P_('🎬', 'يختار فيلم السهرة'), P_('🌙', 'سهر نصف ساعة ليلة الجمعة'), P_('🚗', 'المقعد الأمامي أسبوعاً')],
      big: [P_('☕', 'طلعة خاصة مع بابا أو ماما'), P_('👑', 'ملك البيت ليوم كامل'), P_('🎁', 'لعبة أو كتاب يختاره'), P_('🏞️', 'يختار مكان النزهة القادمة')],
    },
    parents: {
      normal: [P_('☕', 'قهوة يحضّرها الأولاد'), P_('💆', 'تدليك الكتفين من الأولاد')],
      good: [P_('🍽️', 'الأولاد يرتبون المطبخ'), P_('🍗', 'يختار غداء الجمعة')],
      big: [P_('🛋️', 'ساعة راحة كاملة بلا طلبات'), P_('🏞️', 'يختار مكان النزهة القادمة')],
    },
  };
  data.weeklyWins ||= [];   // { id, weekEnd, memberId, pct, tier, prize:{emoji,name}, at }
  data.weeklyDone ||= [];   // أسابيع أُعلنت (حتى لو لم توجد جوائز)
}
const audienceOf = mid => member(mid)?.role === 'parent' ? 'parents' : 'kids';

// ---------- الحساب ----------
// آخر خميس (أو اليوم إن كان خميساً)، وكم يوماً مضى عليه
function lastThursday() {
  const d = today(), back = (parseYmd(d).getDay() - 4 + 7) % 7;
  return { end: addDays(d, -back), back };
}
function weekScores(end) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(end, i - 6));
  const rows = S.members.map(m => {
    const vals = days.filter(d => tasksFor(m.id, d).length).map(d => { const r = getRec(d, m.id); return r?.status === 'done' ? r.pct : 0; });
    return { m, pct: vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null, days: vals.length };
  }).filter(x => x.pct !== null).sort((a, b) => b.pct - a.pct);
  let pos = 0, last = null;
  rows.forEach((x, i) => { if (x.pct !== last) { pos = i + 1; last = x.pct; } x.pos = pos; });
  return rows;
}
const weekCrowned = end => S.weeklyDone.includes(end);
const fmtRange = end => `${fmtDate(addDays(end, -6))} ← ${fmtDate(end)}`;
// صاحب التاج: فائز آخر أسبوع أُعلن، لمدة 7 أيام بعده
function currentStars() {
  const ends = [...S.weeklyDone].sort();
  const end = ends[ends.length - 1];
  if (!end || addDays(end, 7) < today()) return [];
  return weekScores(end).filter(x => x.pos === 1).map(x => x.m.id);
}

// ---------- الشاشة الرئيسية ----------
function weeklyHomeHtml() {
  const { end, back } = lastThursday();
  if (weekCrowned(end) || back > 2) return '';
  const allDone = back > 0 || !pendingMembers().length;
  if (back === 0 && !isOpenNow() && !allDone) return '';
  return `<div class="crown-cta">
    <div><b>🏆 نجم الأسبوع</b><div class="sub">${fmtRange(end)}</div></div>
    ${allDone ? `<button class="btn primary big" data-act="crown-open" data-end="${end}">🥁 إعلان نجم الأسبوع</button>`
      : `<div class="crown-wait">يظهر الإعلان بعد أن يعبّئ الجميع<br><button class="btn small" data-act="crown-force" data-end="${end}">إعلان الآن (رمز الوالدين)</button></div>`}
  </div>`;
}
const crownMark = mid => currentStars().includes(mid) ? '<div class="crown-mark">👑</div>' : '';

// ---------- شاشة التتويج ----------
let crownToken = 0;
function drumRoll(sec = 2) { for (let t = 0; t < sec; t += 0.07) tone(90 + Math.random() * 30, 0.06, t, 'triangle', 0.12); }

VIEWS.crown = v => {
  const rows = weekScores(v.end);
  const winners = rows.filter(x => x.pos === 1);
  const head = `<div class="topbar"><button class="icon-btn" data-act="home">🏠</button><div class="grow"><h1>🏆 نجم الأسبوع</h1><div class="sub">${fmtRange(v.end)}</div></div></div>`;
  if (!rows.length) return `<div class="screen">${head}<div class="empty">لا نتائج في هذا الأسبوع</div></div>`;

  if (v.stage === 'intro') return `<div class="screen crown">${head}
    <div class="trophy">🏆</div><div class="msg">من سيكون نجم هذا الأسبوع؟</div>
    <div class="btn-row"><button class="btn primary big" data-act="crown-reveal">🥁 ابدأ الإعلان</button></div></div>`;

  if (v.stage === 'reveal') {
    const ordered = [...rows].reverse();   // من الأخير إلى الأول
    return `<div class="screen crown">${head}
      <div class="ranking reveal-list">${ordered.map((x, i) => {
        const top = x.pos === 1;
        return `<div class="rank-row ${top ? 'mystery' : ''}" style="animation-delay:${top ? 99 : i * 1.1}s">
          <div class="pos">${top ? '❓' : medal(x.pos)}</div>${top ? '<div class="avatar" style="--c:#ccc">؟</div>' : avatar(x.m)}
          <div class="nm">${top ? '؟؟؟' : h(x.m.name)}</div><div class="pc">${top ? '' : x.pct + '%'}</div></div>`;
      }).join('')}</div>
      <div class="countdown" id="countdown"></div></div>`;
  }

  if (v.stage === 'winner') return `<div class="screen crown">${head}
    <div class="winners">${winners.map(x => `<div class="winner">${'<div class="big-crown">👑</div>'}${avatar(x.m)}<div class="wn">${h(x.m.name)}</div><div class="big-pct" style="font-size:70px">${x.pct}%</div></div>`).join('')}</div>
    <div class="msg">${winners.length > 1 ? 'مبروك لنجوم الأسبوع! 🌟' : `مبروك يا ${h(winners[0].m.name)}! أنت نجم الأسبوع 🌟`}</div>
    <div class="ranking" style="margin:18px auto;max-width:700px">${rows.filter(x => x.pos !== 1).map(x => `<div class="rank-row"><div class="pos">${medal(x.pos)}</div>${avatar(x.m)}<div class="nm">${h(x.m.name)}</div><div class="pc">${x.pct}%</div></div>`).join('')}</div>
    <div class="btn-row"><button class="btn primary big" data-act="crown-boxes">🎁 إلى الصناديق!</button></div></div>`;

  if (v.stage === 'boxes') {
    const w = member(v.winnerId);
    const opened = v.opened !== undefined && v.opened !== null;
    const more = nextWinner(v.end);
    return `<div class="screen crown">${head}
      <div class="box-head">${avatar(w)}<div class="msg">${opened ? `مبروك يا ${h(w.name)}! 🎉` : `يا ${h(w.name)}، اختر صندوقاً!`}</div></div>
      ${!v.boxes.length ? '<div class="empty">لا توجد جوائز في القائمة. أضيفوها من الإدارة ← 🏆 نجم الأسبوع</div>' : ''}
      <div class="boxes">${v.boxes.map((b, k) => {
        const isOpen = opened && (k === v.opened || v.showAll);
        const [, tn, col] = TIERS.find(t => t[0] === b.tier);
        return `<button class="gift ${opened ? (k === v.opened ? 'chosen' : 'other') : ''} ${isOpen ? 'open' : ''}" data-act="crown-pick" data-k="${k}" style="--tc:${col}" ${opened ? 'disabled' : ''}>
          <div class="gift-closed">🎁<div class="gift-num">${k + 1}</div></div>
          <div class="gift-open"><div class="ge">${h(b.emoji)}</div><div class="gn">${h(b.name)}</div><div class="gt">جائزة ${tn}</div></div></button>`;
      }).join('')}</div>
      ${opened ? `<div class="btn-row">${more ? `<button class="btn primary big" data-act="crown-boxes">التالي: ${h(member(more).name)} 🎁</button>` : '<button class="btn primary big" data-act="crown-finish">تم 🎉</button>'}</div>` : ''}
      ${!v.boxes.length ? '<div class="btn-row"><button class="btn primary" data-act="crown-finish">إنهاء</button></div>' : ''}
    </div>`;
  }
  return '';
};

AFTER.crown = v => {
  const token = ++crownToken;
  const alive = () => token === crownToken && view === v;
  if (v.stage === 'reveal' && !v.played) {
    v.played = true;
    const n = weekScores(v.end).filter(x => x.pos !== 1).length;
    for (let i = 0; i < n; i++) setTimeout(() => alive() && tone(330 + i * 60, 0.2, 0, 'triangle', 0.15), i * 1100 + 100);
    const cd = document.getElementById('countdown');
    const start = n * 1100 + 600;
    [3, 2, 1].forEach((x, i) => setTimeout(() => { if (!alive()) return; cd.textContent = x; cd.classList.remove('pulse'); void cd.offsetWidth; cd.classList.add('pulse'); tone(520, 0.15, 0, 'square', 0.1); }, start + i * 900));
    setTimeout(() => alive() && drumRoll(1.6), start + 2700);
    setTimeout(() => alive() && go({ ...v, stage: 'winner', played: false }), start + 4400);
  }
  if (v.stage === 'winner' && !v.played) { v.played = true; setTimeout(() => { if (!alive()) return; sfx.win(5); confetti(260); }, 200); }
};

// الفائز التالي الذي لم يفتح صندوقه بعد
function nextWinner(end) {
  const done = S.weeklyWins.filter(w => w.weekEnd === end).map(w => w.memberId);
  return weekScores(end).filter(x => x.pos === 1).map(x => x.m.id).find(id => !done.includes(id)) || null;
}
// صندوق من كل فئة (أو من غيرها إن نفدت)، بترتيب عشوائي
function drawBoxes(mid) {
  const lists = S.weeklyPrizes[audienceOf(mid)];
  const pool = TIERS.flatMap(([k]) => (lists[k] || []).map(p => ({ ...p, tier: k })));
  const picked = [];
  for (const [k] of TIERS) {
    const opts = pool.filter(p => p.tier === k && !picked.includes(p));
    const any = opts.length ? opts : pool.filter(p => !picked.includes(p));
    if (any.length) picked.push(any[Math.random() * any.length | 0]);
  }
  for (let i = picked.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [picked[i], picked[j]] = [picked[j], picked[i]]; }
  return picked;
}
function startCrown(end) { go({ name: 'crown', end, stage: nextWinner(end) && S.weeklyWins.some(w => w.weekEnd === end) ? 'winner' : 'intro' }); }

Object.assign(ACTIONS, {
  'crown-open': el => startCrown(el.dataset.end),
  'crown-force': el => askParentPin('إعلان نجم الأسبوع', 'ومن لم يعبّئ يُحسب يومه صفراً', () => startCrown(el.dataset.end), { name: 'home' }),
  'crown-reveal': () => { drumRoll(1.2); go({ ...view, stage: 'reveal', played: false }); },
  'crown-boxes': () => {
    const end = view.end, mid = nextWinner(end);
    if (!mid) return ACTIONS['crown-finish']();
    go({ name: 'crown', end, stage: 'boxes', winnerId: mid, boxes: drawBoxes(mid), opened: null });
    drumRoll(0.8);
  },
  'crown-pick': el => {
    const v = view, k = +el.dataset.k, b = v.boxes[k];
    if (v.opened !== null && v.opened !== undefined) return;
    v.opened = k;
    const pct = weekScores(v.end).find(x => x.m.id === v.winnerId)?.pct ?? 0;
    S.weeklyWins.push({ id: uid('w'), weekEnd: v.end, memberId: v.winnerId, pct, tier: b.tier, prize: { emoji: b.emoji, name: b.name }, at: new Date().toISOString() });
    const list = S.weeklyPrizes[audienceOf(v.winnerId)][b.tier];
    const i = list.findIndex(p => p.id === b.id); if (i >= 0) list.splice(i, 1);   // تُحذف بعد الفوز
    if (!nextWinner(v.end) && !S.weeklyDone.includes(v.end)) S.weeklyDone.push(v.end);
    save(true);
    drumRoll(0.9);
    setTimeout(() => { if (view !== v) return; render(); sfx.win(b.tier === 'big' ? 5 : b.tier === 'good' ? 4 : 3); confetti(b.tier === 'big' ? 300 : 180); }, 950);
    setTimeout(() => { if (view !== v) return; v.showAll = true; render(); }, 3200);
  },
  'crown-finish': () => { if (!S.weeklyDone.includes(view.end)) { S.weeklyDone.push(view.end); save(true); } go({ name: 'home' }); },
});

// ---------- الإدارة ----------
ADMIN_TABS.splice(4, 0, ['weekly', '🏆 نجم الأسبوع']);
ADMIN.weekly = v => {
  const aud = v.aud || 'kids';
  const lists = S.weeklyPrizes[aud];
  const { end } = lastThursday();
  const hist = [...S.weeklyWins].reverse().slice(0, 30);
  return `<div class="note" style="margin-bottom:16px">كل خميس يختار نجم الأسبوع صندوقاً من ثلاثة: جائزة عادية وجيدة وكبرى (يختارها البرنامج عشوائياً من هذه القوائم). الجائزة تُحذف من القائمة بعد الفوز بها.</div>
    <div class="chips"><button class="chip ${aud === 'kids' ? 'on' : ''}" data-act="wk-aud" data-aud="kids">جوائز الأولاد</button><button class="chip ${aud === 'parents' ? 'on' : ''}" data-act="wk-aud" data-aud="parents">جوائز الوالدين</button></div>
    <div class="tier-cols" id="wk-lists">${TIERS.map(([k, n, col]) => `<div class="tier-col" style="--tc:${col}"><h3>جائزة ${n} <small>(${(lists[k] || []).length})</small></h3>
      ${(lists[k] || []).map((p, i) => `<div class="ans-edit" data-tier="${k}" data-i="${i}"><input class="inp em wk-emoji" value="${h(p.emoji)}" maxlength="8"><input class="inp wk-name" value="${h(p.name)}" placeholder="اسم الجائزة"><button class="btn small danger" data-act="wk-del" data-tier="${k}" data-i="${i}">✕</button></div>`).join('')}
      <button class="btn small" data-act="wk-add" data-tier="${k}">+ جائزة ${n}</button></div>`).join('')}</div>
    <div class="btn-row" style="justify-content:flex-start"><button class="btn primary" data-act="wk-save">💾 حفظ الجوائز</button>
      <button class="btn" data-act="crown-force" data-end="${end}">🏆 إعلان أسبوع ${fmtDate(end)} الآن</button></div>
    <div class="panel" style="margin-top:24px;text-align:right"><h2>🏅 لوحة الأبطال</h2>${hist.map(w => `<div class="detail-row">${avatar(member(w.memberId))}<span class="t"><b>${h(member(w.memberId)?.name || '')}</b> · ${w.pct}% · أسبوع ${fmtDate(w.weekEnd)}</span><span>${h(w.prize.emoji)} ${h(w.prize.name)} <small>(${TIER_NAME[w.tier]})</small></span>
      <button class="btn small danger" data-act="wk-undo" data-id="${w.id}">تراجع</button></div>`).join('') || '<div class="empty">لا فائزين بعد</div>'}</div>`;
};
function syncWeekly() {
  const aud = view.aud || 'kids';
  document.querySelectorAll('#wk-lists .ans-edit').forEach(el => {
    const p = S.weeklyPrizes[aud][el.dataset.tier][+el.dataset.i];
    p.emoji = el.querySelector('.wk-emoji').value.trim(); p.name = el.querySelector('.wk-name').value.trim();
  });
}
Object.assign(ACTIONS, {
  'wk-aud': el => { syncWeekly(); go({ ...view, aud: el.dataset.aud }); },
  'wk-add': el => { syncWeekly(); S.weeklyPrizes[view.aud || 'kids'][el.dataset.tier].push(P_('🎁', '')); render(); },
  'wk-del': el => { syncWeekly(); S.weeklyPrizes[view.aud || 'kids'][el.dataset.tier].splice(+el.dataset.i, 1); save(); render(); },
  'wk-save': () => {
    syncWeekly();
    for (const a of ['kids', 'parents']) for (const [k] of TIERS) S.weeklyPrizes[a][k] = S.weeklyPrizes[a][k].filter(p => p.name);
    save(true); toast('تم الحفظ ✓'); render();
  },
  'wk-undo': el => {
    const w = S.weeklyWins.find(x => x.id === el.dataset.id);
    if (!w || !confirm('التراجع عن هذا الفوز؟ تعود الجائزة إلى القائمة ويمكن إعادة الإعلان.')) return;
    S.weeklyWins = S.weeklyWins.filter(x => x !== w);
    S.weeklyPrizes[audienceOf(w.memberId)][w.tier].push(P_(w.prize.emoji, w.prize.name));
    S.weeklyDone = S.weeklyDone.filter(e => e !== w.weekEnd);
    save(true); render();
  },
});

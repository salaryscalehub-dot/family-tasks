'use strict';
/* التذكيرات:
   1) داخل البرنامج: إذا كان مفتوحاً تظهر شاشة كاملة مع صوت وقراءة أسماء من لم يعبّئ.
   2) إشعارات والبرنامج مغلق: يرسلها GitHub Actions في المواعيد نفسها، وsw.js يحسب الأسماء من بيانات التابلت.
   يُحمَّل بعد app.js ويستخدم دواله. */

const DEFAULT_REMINDERS = ['19:00', '19:15', '19:30', '19:45', '20:00'];
const SECRETS_URL = 'https://github.com/salaryscalehub-dot/family-tasks/settings/secrets/actions';
const DEVICE_TZ = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { return 'Asia/Amman'; } })();

function reminderDefaults(st) {
  if (!Array.isArray(st.reminderTimes)) st.reminderTimes = [...DEFAULT_REMINDERS];
  if (st.remindersOn === undefined) st.remindersOn = true;
  if (st.speak === undefined) st.speak = true;
  if (st.keepAwake === undefined) st.keepAwake = true;
}

// من عليه مهام اليوم ولم ينهِ حسابه
function pendingMembers(date = today()) {
  return S.members.filter(m => tasksFor(m.id, date).length && getRec(date, m.id)?.status !== 'done');
}
const joinNames = list => list.length <= 1 ? (list[0] || '') : list.slice(0, -1).join('، ') + ' و' + list[list.length - 1];

function reminderContent(i, total, pending) {
  const last = total > 1 && i === total - 1;
  const names = joinNames(pending.map(m => m.name));
  if (i === 0) return { title: 'حان وقت حساب اليوم 🌙', body: 'كل واحد يدخل على اسمه ويعبّئ حسابه', speech: 'حان وقت حساب اليوم. كل واحد يدخل على اسمه ويعبّئ حسابه' };
  return {
    title: last ? '⏰ تذكير أخير' : '⏰ تذكير',
    body: `لم يعبّئ حسابه بعد: ${names}`,
    speech: `${last ? 'تذكير أخير' : 'تذكير'}. ${names}. لم تعبّئوا حساب اليوم بعد`,
  };
}

// ---------- شاشة التذكير داخل البرنامج ----------
function showReminder(i, total, test = false) {
  const pending = pendingMembers();
  if (i > 0 && !pending.length && !test) return;
  const c = reminderContent(i, total, i > 0 && test && !pending.length ? S.members.slice(2, 4) : pending);
  if (document.hidden) {
    // البرنامج في الخلفية: إن كانت إشعارات GitHub مفعّلة فهي تكفي، وإلا نرسل إشعاراً من هنا
    if (!S.push?.subscription && 'Notification' in window && Notification.permission === 'granted') {
      navigator.serviceWorker?.ready.then(r => r.showNotification(c.title, { body: c.body, tag: 'reminder', renotify: true, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', lang: 'ar', dir: 'rtl' }));
    }
    return;
  }
  if (view.name === 'quiz') { toast(`${c.title} — ${c.body}`); return; }  // لا نقاطع من يجيب الآن
  closeReminder();
  const el = document.createElement('div');
  el.id = 'reminder';
  const avs = i > 0 ? (test && !pending.length ? S.members.slice(2, 4) : pending) : [];
  el.innerHTML = `<div class="rem-box">
      <div class="rem-bell">🔔</div>
      <div class="rem-title">${h(c.title)}</div>
      ${avs.length ? `<div class="rem-sub">لم يعبّئ حسابه بعد:</div><div class="rem-avs">${avs.map(m => `<div class="rem-av">${avatar(m)}<b>${h(m.name)}</b></div>`).join('')}</div>`
        : `<div class="rem-sub">${h(c.body)}</div>`}
      <button class="btn primary big" data-act="rem-close">حسناً 👍</button></div>`;
  document.body.appendChild(el);
  [0, 0.35, 0.7].forEach(w => { tone(880, 0.25, w, 'triangle', 0.25); tone(660, 0.25, w + 0.15, 'triangle', 0.2); });
  if (S.settings.speak && 'speechSynthesis' in window) {
    setTimeout(() => {
      try {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(c.speech);
        u.lang = 'ar-SA'; u.rate = 0.9;
        const v = speechSynthesis.getVoices().find(x => x.lang?.startsWith('ar'));
        if (v) u.voice = v;
        speechSynthesis.speak(u);
      } catch (e) { /* لا قراءة */ }
    }, 1300);
  }
}
function closeReminder() { document.getElementById('reminder')?.remove(); }

function checkReminders() {
  if (!S) return;
  const st = S.settings;
  if (!st.remindersOn) return;
  const d = today(), n = nowMin(), times = st.reminderTimes;
  const fired = (S.remFired && S.remFired.date === d) ? S.remFired : (S.remFired = { date: d, list: [] });
  times.forEach((t, i) => {
    const m = toMin(t);
    if (n >= m && n < m + 10 && !fired.list.includes(t)) {
      fired.list.push(t); save();
      showReminder(i, times.length);
    }
  });
  keepAwake();
}

// إبقاء الشاشة مضاءة وقت حساب اليوم (والبرنامج ظاهر)
let wakeLock = null;
async function keepAwake() {
  const want = S.settings.keepAwake && isOpenNow() && !document.hidden;
  try {
    if (want && !wakeLock && navigator.wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } else if (!want && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (e) { wakeLock = null; }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(checkReminders, 500); });
setInterval(checkReminders, 20000);
setTimeout(checkReminders, 3000);

// ---------- إشعارات والبرنامج مغلق (Web Push) ----------
const b64u = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));

async function enablePush() {
  try {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return toast('هذا المتصفح لا يدعم الإشعارات. استخدم Chrome.');
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') return toast('لم يُسمح بالإشعارات. اسمح بها من إعدادات Chrome للموقع.');
    const reg = await navigator.serviceWorker.ready;
    let keys = S.push?.vapid;
    if (!keys) {
      const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
      const pub = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey));
      const jwk = await crypto.subtle.exportKey('jwk', kp.privateKey);
      keys = { publicKey: b64u(pub), privateKey: jwk.d };
    }
    let sub = await reg.pushManager.getSubscription();
    if (sub && sub.options?.applicationServerKey && b64u(new Uint8Array(sub.options.applicationServerKey)) !== keys.publicKey) { await sub.unsubscribe(); sub = null; }
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: fromB64u(keys.publicKey) });
    S.push = { vapid: keys, subscription: sub.toJSON(), copied: null };
    save(true); render(); toast('تم التفعيل ✓ — بقيت خطوة النسخ إلى GitHub');
  } catch (e) { toast('تعذّر التفعيل: ' + e.message); }
}
function pushCode() {
  return btoa(JSON.stringify({ v: 1, tz: DEVICE_TZ, times: S.settings.reminderTimes, vapid: S.push.vapid, subscription: S.push.subscription }));
}
const pushCodeStale = () => S.push?.copied && S.push.copied !== JSON.stringify(S.settings.reminderTimes);

// ---------- قسم التذكيرات في الإعدادات ----------
function remindersSettingsHtml() {
  const s = S.settings, times = s.reminderTimes;
  const p = S.push;
  let pushHtml;
  if (!p?.subscription) {
    pushHtml = `<div class="note">لتصلكم التذكيرات كإشعار حتى لو كان البرنامج مغلقاً: اضغط «تفعيل» واسمح بالإشعارات، ثم انسخ الرمز الذي سيظهر إلى GitHub (مرة واحدة).</div>
      <div class="btn-row" style="justify-content:flex-start"><button class="btn primary" data-act="push-enable">🔔 تفعيل الإشعارات والبرنامج مغلق</button></div>`;
  } else {
    pushHtml = `<div class="note ${!p.copied || pushCodeStale() ? 'warn' : ''}">${!p.copied ? '⚠️ بقيت خطوة واحدة: انسخ الرمز وضعه في GitHub كما في الخطوات.' : pushCodeStale() ? '⚠️ غيّرت المواعيد بعد آخر نسخ: انسخ الرمز من جديد وحدّثه في GitHub.' : '✅ الإشعارات مفعّلة. إذا غيّرت المواعيد انسخ الرمز من جديد وحدّثه في GitHub.'}</div>
      <ol class="steps">
        <li><button class="btn small primary" data-act="push-copy">📋 نسخ الرمز</button></li>
        <li>افتح <a href="${SECRETS_URL}/new" target="_blank" rel="noopener">صفحة الأسرار في GitHub</a> (بحساب salaryscalehub-dot).</li>
        <li>في <b>Name</b> اكتب: <code>PUSH_CONFIG</code> — وفي <b>Secret</b> الصق الرمز، ثم <b>Add secret</b>.<br><span class="hint">للتحديث لاحقاً: افتح <a href="${SECRETS_URL}" target="_blank" rel="noopener">الأسرار</a> ← PUSH_CONFIG ← ✏️ ← الصق الرمز الجديد.</span></li>
      </ol>
      <textarea class="inp" id="push-code" readonly rows="2" style="font-size:12px;direction:ltr">${h(pushCode())}</textarea>
      <div class="hint">المنطقة الزمنية لهذا الجهاز: ${h(DEVICE_TZ)}. الإشعارات قد تتأخر بضع دقائق أحياناً. ويجب أن تكون المواعيد بعد الساعة 5:30 مساءً.</div>
      <div class="btn-row" style="justify-content:flex-start"><button class="btn small danger" data-act="push-reset">إيقاف الإشعارات وإنشاء رمز جديد</button></div>`;
  }
  return `<div class="form" style="margin-top:22px">
    <div class="field"><label>🔔 التذكيرات</label>
      <label style="font-size:20px;font-weight:700"><input type="checkbox" id="r-on" ${s.remindersOn ? 'checked' : ''} style="width:22px;height:22px;vertical-align:middle"> تشغيل التذكيرات</label></div>
    <div class="field"><label>المواعيد</label>
      <div class="list" id="r-times">${times.map((t, i) => `<div class="ans-edit" data-i="${i}">
        <input type="time" class="inp r-time" value="${h(t)}" style="max-width:180px;direction:ltr;flex:none">
        <span>${i === 0 ? 'تذكير عام للجميع' : i === times.length - 1 && times.length > 1 ? 'تذكير أخير بأسماء من لم يعبّئ' : 'تذكير بأسماء من لم يعبّئ'}</span>
        <span style="flex:1"></span><button class="btn small danger" data-act="r-del" data-i="${i}">حذف</button></div>`).join('')}</div>
      <div class="btn-row" style="justify-content:flex-start;margin-top:10px"><button class="btn small" data-act="r-add">+ موعد</button>
        <button class="btn small" data-act="r-test">▶️ تجربة التذكير الآن</button></div>
      <div class="hint">الموعد الأول تذكير عام، وما بعده يذكر أسماء من لم يعبّئ فقط (ولا يظهر إن أنهى الجميع).</div></div>
    <div class="field"><label style="font-size:20px"><input type="checkbox" id="r-speak" ${s.speak ? 'checked' : ''} style="width:22px;height:22px;vertical-align:middle"> قراءة الأسماء بصوت عالٍ</label>
      <label style="font-size:20px;display:block;margin-top:8px"><input type="checkbox" id="r-awake" ${s.keepAwake ? 'checked' : ''} style="width:22px;height:22px;vertical-align:middle"> إبقاء شاشة التابلت مضاءة وقت حساب اليوم (والبرنامج مفتوح)</label></div>
    <div class="btn-row" style="justify-content:flex-start"><button class="btn primary" data-act="settings-save">💾 حفظ</button></div>
    <div class="field" style="margin-top:10px"><label>📲 إشعارات والبرنامج مغلق</label>${pushHtml}</div>
  </div>`;
}
function syncReminderTimes() {
  const els = document.querySelectorAll('#r-times .r-time');
  if (!els.length && !document.getElementById('r-times')) return;
  S.settings.reminderTimes = [...els].map(e => e.value).filter(Boolean).sort((a, b) => toMin(a) - toMin(b));
  S.settings.remindersOn = document.getElementById('r-on').checked;
  S.settings.speak = document.getElementById('r-speak').checked;
  S.settings.keepAwake = document.getElementById('r-awake').checked;
}

Object.assign(ACTIONS, {
  'rem-close': () => { closeReminder(); try { speechSynthesis.cancel(); } catch (e) { /* */ } },
  'r-add': () => {
    syncReminderTimes();
    const t = S.settings.reminderTimes, last = t.length ? toMin(t[t.length - 1]) + 15 : 19 * 60;
    t.push(pad(Math.floor(last / 60) % 24) + ':' + pad(last % 60)); render();
  },
  'r-del': el => { syncReminderTimes(); S.settings.reminderTimes.splice(+el.dataset.i, 1); render(); },
  'r-test': () => { syncReminderTimes(); showReminder(Math.min(1, S.settings.reminderTimes.length - 1), S.settings.reminderTimes.length, true); },
  'push-enable': () => enablePush(),
  'push-copy': async () => {
    const code = pushCode();
    try { await navigator.clipboard.writeText(code); }
    catch (e) { const ta = document.getElementById('push-code'); ta.select(); document.execCommand('copy'); }
    S.push.copied = JSON.stringify(S.settings.reminderTimes); save(true); render();
    toast('تم نسخ الرمز ✓ الصقه في GitHub');
  },
  'push-reset': async () => {
    if (!confirm('إيقاف الإشعارات؟ ستحتاج لنسخ رمز جديد إلى GitHub لتعمل من جديد.')) return;
    try { const reg = await navigator.serviceWorker.ready; const sub = await reg.pushManager.getSubscription(); if (sub) await sub.unsubscribe(); } catch (e) { /* */ }
    S.push = null; save(true); render();
  },
});

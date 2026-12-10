// يرسل تذكيرات "حساب اليوم" إلى التابلت في المواعيد المحفوظة في السر PUSH_CONFIG.
// يبدأ قبل المواعيد ثم ينتظر حتى كل موعد بدقة، فلا يؤثر تأخر بدء GitHub Actions.
import webpush from 'web-push';

const raw = process.env.PUSH_CONFIG;
if (!raw) { console.log('PUSH_CONFIG غير موجود — لا شيء يُرسل.'); process.exit(0); }
const cfg = JSON.parse(Buffer.from(raw.trim(), 'base64').toString('utf8'));
webpush.setVapidDetails('https://salaryscalehub-dot.github.io/family-tasks/', cfg.vapid.publicKey, cfg.vapid.privateKey);

const LATE_OK = 10; // دقائق: إن فات الموعد بأكثر من هذا لا يُرسل
const tz = cfg.tz || 'Asia/Amman';
const times = (cfg.times || []).slice().sort();
const toMin = t => { const [a, b] = t.split(':').map(Number); return a * 60 + b; };
function nowInTz() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date()).map(x => [x.type, x.value]));
  return (+p.hour) * 60 + (+p.minute) + (+p.second) / 60;
}
async function send(payload) {
  try {
    const r = await webpush.sendNotification(cfg.subscription, JSON.stringify(payload), { TTL: 900, urgency: 'high' });
    console.log('أُرسل', JSON.stringify(payload), r.statusCode);
  } catch (e) {
    console.error('فشل الإرسال', e.statusCode, e.body || e.message);
    if (e.statusCode === 404 || e.statusCode === 410) console.error('الاشتراك منتهٍ: فعّل الإشعارات من جديد في التابلت وحدّث PUSH_CONFIG.');
    process.exitCode = 1;
  }
}

if (process.env.TEST === 'true') { await send({ test: true }); process.exit(); }

console.log(`المنطقة ${tz}، الآن ${nowInTz().toFixed(1)} دقيقة، المواعيد: ${times.join(' ')}`);
for (let i = 0; i < times.length; i++) {
  const wait = toMin(times[i]) - nowInTz();
  if (wait < -LATE_OK) { console.log(`فات موعد ${times[i]}`); continue; }
  if (wait > 0) await new Promise(r => setTimeout(r, wait * 60e3));
  await send({ i, total: times.length });
}

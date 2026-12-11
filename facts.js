'use strict';
/* معلومة اليوم: بعد آخر سؤال تظهر بطاقة (آية، حديث، سيرة، أو سؤال مسابقة) قبل كشف النتيجة.
   لكل فرد معلومة مختلفة لا تتكرر حتى تنتهي القائمة. من عنده "معلومات مبسّطة" (رغد) تظهر له المبسّطة فقط.
   يُحمَّل بعد app.js. */

const FACT_TYPES = {
  ayah: { label: '📖 آية وتفسيرها', color: '#16a34a' },
  hadith: { label: '💬 حديث شريف', color: '#2563eb' },
  sira: { label: '🕌 هل تعلم؟', color: '#a855f7' },
  quiz: { label: '❓ سؤال المسابقة', color: '#f59e0b' },
};
const QUIZ_BONUS = 2;

function defaultFacts() {
  let n = 0;
  const F = (type, level, text, explain = '', source = '') => ({ id: 'f' + (++n), type, level, text, explain, source, active: true });
  const Q = (level, text, options, explain = '') => ({ id: 'f' + (++n), type: 'quiz', level, text, options, correct: 0, explain, active: true });
  return [
    // ---------- آيات ----------
    F('ayah', 'general', 'وَقُل رَّبِّ زِدْنِي عِلْمًا', 'ندعو الله أن يزيدنا علماً نافعاً كل يوم، فالعلم نور.', 'سورة طه: 114'),
    F('ayah', 'general', 'إِنَّ اللَّهَ مَعَ الصَّابِرِينَ', 'من يصبر على الطاعة وعلى ما يضايقه، فالله معه يعينه ويحفظه.', 'سورة البقرة: 153'),
    F('ayah', 'general', 'فَاذْكُرُونِي أَذْكُرْكُمْ', 'إذا ذكرنا الله بألسنتنا وقلوبنا، ذكرنا الله سبحانه. ما أعظمها من جائزة!', 'سورة البقرة: 152'),
    F('ayah', 'general', 'وَقَضَىٰ رَبُّكَ أَلَّا تَعْبُدُوا إِلَّا إِيَّاهُ وَبِالْوَالِدَيْنِ إِحْسَانًا', 'أمرنا الله بعبادته وحده، وجعل بعدها مباشرة الإحسان إلى الوالدين.', 'سورة الإسراء: 23'),
    F('ayah', 'general', 'وَقُولُوا لِلنَّاسِ حُسْنًا', 'الكلام الجميل مع الناس عبادة يحبها الله.', 'سورة البقرة: 83'),
    F('ayah', 'general', 'إِنَّ مَعَ الْعُسْرِ يُسْرًا', 'بعد كل صعوبة يأتي فرج وتيسير من الله، فلا نيأس أبداً.', 'سورة الشرح: 6'),
    F('ayah', 'general', 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ', 'ذكر الله يجعل القلب مرتاحاً وهادئاً.', 'سورة الرعد: 28'),
    F('ayah', 'general', 'وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ', 'من يعتمد على الله بعد أن يعمل ما عليه، فالله يكفيه كل ما يهمّه.', 'سورة الطلاق: 3'),
    F('ayah', 'general', 'لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ', 'كلما شكرنا الله على نعمه، زادنا منها.', 'سورة إبراهيم: 7'),
    F('ayah', 'general', 'إِنَّ الصَّلَاةَ تَنْهَىٰ عَنِ الْفَحْشَاءِ وَالْمُنكَرِ', 'الصلاة الحقيقية تجعلنا نبتعد عن الأخطاء والأفعال السيئة.', 'سورة العنكبوت: 45'),
    F('ayah', 'general', 'وَتَعَاوَنُوا عَلَى الْبِرِّ وَالتَّقْوَىٰ', 'نساعد بعضنا في الخير، مثل مساعدة الإخوة في ترتيب البيت والمذاكرة.', 'سورة المائدة: 2'),
    F('ayah', 'general', 'وَلَا تَمْشِ فِي الْأَرْضِ مَرَحًا', 'لا نتكبّر على أحد، بل نكون متواضعين.', 'سورة الإسراء: 37'),
    // ---------- أحاديث ----------
    F('hadith', 'general', '«إنما الأعمال بالنيات»', 'الله يجزينا على ما في قلوبنا؛ فإذا نوينا الخير في أعمالنا العادية صارت عبادة.', 'متفق عليه (البخاري ومسلم)'),
    F('hadith', 'general', '«الكلمة الطيبة صدقة»', 'كل كلمة حلوة تقولها لأهلك وإخوتك لك فيها أجر صدقة.', 'متفق عليه (البخاري ومسلم)'),
    F('hadith', 'general', '«لا يؤمن أحدكم حتى يحب لأخيه ما يحب لنفسه»', 'المؤمن يفرح للآخرين بالخير كما يفرح لنفسه.', 'متفق عليه (البخاري ومسلم)'),
    F('hadith', 'general', '«من كان يؤمن بالله واليوم الآخر فليقل خيراً أو ليصمت»', 'قبل أن نتكلم نسأل أنفسنا: هل كلامي خير؟ فإن لم يكن، فالسكوت أفضل.', 'متفق عليه (البخاري ومسلم)'),
    F('hadith', 'general', '«أحب الأعمال إلى الله أدومها وإن قل»', 'العمل القليل الذي نداوم عليه كل يوم أحب إلى الله من الكثير الذي ننقطع عنه. مثل حساب اليوم!', 'متفق عليه (البخاري ومسلم)'),
    F('hadith', 'general', '«المسلم من سلم المسلمون من لسانه ويده»', 'المسلم الحقيقي لا يؤذي أحداً بكلامه ولا بيده.', 'متفق عليه (البخاري ومسلم)'),
    F('hadith', 'general', '«خيركم من تعلم القرآن وعلمه»', 'أفضل الناس من يتعلم القرآن ثم يعلّمه لغيره.', 'رواه البخاري'),
    F('hadith', 'general', '«ليس الشديد بالصُّرَعة، إنما الشديد الذي يملك نفسه عند الغضب»', 'القوي حقاً ليس من يغلب الناس بالمصارعة، بل من يهدأ ويتحكم بنفسه عندما يغضب.', 'متفق عليه (البخاري ومسلم)'),
    F('hadith', 'general', '«يسّروا ولا تعسّروا، وبشّروا ولا تنفّروا»', 'نسهّل الأمور على الناس ونفرّحهم، ولا نصعّبها عليهم.', 'متفق عليه (البخاري ومسلم)'),
    F('hadith', 'general', '«الطُّهور شطر الإيمان»', 'النظافة والوضوء نصف الإيمان، فالمسلم نظيف دائماً.', 'رواه مسلم'),
    // ---------- السيرة وقصص الأنبياء ----------
    F('sira', 'general', 'وُلد النبي ﷺ في مكة المكرمة في عام الفيل.'),
    F('sira', 'general', 'كفل النبي ﷺ بعد وفاة أمه جدُّه عبد المطلب، ثم عمُّه أبو طالب.'),
    F('sira', 'general', 'كان أهل مكة يلقّبون النبي ﷺ قبل البعثة بـ«الصادق الأمين».'),
    F('sira', 'general', 'نزل الوحي أول مرة على النبي ﷺ في غار حراء، وأول ما نزل: ﴿اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ﴾.'),
    F('sira', 'general', 'هاجر النبي ﷺ من مكة إلى المدينة مع صاحبه أبي بكر الصديق رضي الله عنه، واختبآ في غار ثور.'),
    F('sira', 'general', 'أول مسجد بُني في الإسلام هو مسجد قباء، بناه النبي ﷺ عند وصوله إلى المدينة.'),
    F('sira', 'general', 'بنى نبي الله نوح عليه السلام السفينة بأمر الله، فنجّاه الله ومن آمن معه من الطوفان.'),
    F('sira', 'general', 'التقم الحوتُ نبيَّ الله يونس عليه السلام، فدعا: ﴿لَّا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ﴾ فنجّاه الله.'),
    F('sira', 'general', 'بنى نبي الله إبراهيم عليه السلام الكعبة مع ابنه إسماعيل عليه السلام.'),
    F('sira', 'general', 'ضرب نبي الله موسى عليه السلام البحر بعصاه بأمر الله، فانشق ونجا هو وقومه من فرعون.'),
    F('sira', 'general', 'علّم الله نبيَّه سليمان عليه السلام منطق الطير، وسمع النملة تحذّر قومها.'),
    F('sira', 'general', 'صبر نبي الله يوسف عليه السلام على ما فعله إخوته، ثم عفا عنهم وسامحهم.'),
    // ---------- مبسّطة (لرغد، وتظهر للجميع أيضاً) ----------
    F('sira', 'simple', 'نبينا اسمه محمد ﷺ، وعندما نسمع اسمه نقول: صلى الله عليه وسلم 💚'),
    F('sira', 'simple', 'وُلد النبي ﷺ في مكة، المدينة التي فيها الكعبة 🕋'),
    F('sira', 'simple', 'ماما النبي ﷺ اسمها آمنة، وبابا النبي اسمه عبد الله.'),
    F('sira', 'simple', 'زوجة النبي ﷺ الأولى هي السيدة خديجة رضي الله عنها، وكان يحبها كثيراً.'),
    F('sira', 'simple', 'بنت النبي ﷺ اسمها فاطمة رضي الله عنها، وكان يحبها كثيراً جداً 🌸'),
    F('sira', 'simple', 'أحفاد النبي ﷺ اسمهم الحسن والحسين، وكان يحملهما ويلعب معهما 👶👶'),
    F('sira', 'simple', 'كان النبي ﷺ يحب الأطفال ويسلّم عليهم ويبتسم لهم 😊'),
    F('sira', 'simple', 'كان النبي ﷺ يساعد أهله في أعمال البيت 🏠'),
    F('sira', 'simple', 'كان النبي ﷺ صادقاً لا يكذب أبداً، وكان الناس يسمّونه الأمين.'),
    F('sira', 'simple', 'صديق النبي ﷺ المقرّب اسمه أبو بكر الصديق رضي الله عنه 🤝'),
    F('sira', 'simple', 'مسجد النبي ﷺ موجود في المدينة المنورة 🕌'),
    F('sira', 'simple', 'كان النبي ﷺ يقول قبل أن يأكل: بسم الله 🍽️'),
    F('sira', 'simple', 'علّمنا النبي ﷺ أن الابتسامة في وجه أخيك صدقة 😊'),
    // ---------- أسئلة مسابقة ----------
    Q('general', 'ما أول ما نزل من القرآن الكريم؟', ['اقرأ', 'الفاتحة', 'الإخلاص'], 'أول ما نزل قوله تعالى: ﴿اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ﴾ في غار حراء.'),
    Q('general', 'كم عدد سور القرآن الكريم؟', ['114', '100', '120'], 'القرآن الكريم 114 سورة، أولها الفاتحة وآخرها الناس.'),
    Q('general', 'ما أطول سورة في القرآن الكريم؟', ['البقرة', 'آل عمران', 'النساء'], 'سورة البقرة أطول سورة، وفيها آية الكرسي.'),
    Q('general', 'ما أقصر سورة في القرآن الكريم؟', ['الكوثر', 'الإخلاص', 'العصر'], 'سورة الكوثر ثلاث آيات قصيرة.'),
    Q('general', 'في أي غار نزل الوحي على النبي ﷺ؟', ['غار حراء', 'غار ثور', 'جبل أحد'], 'غار حراء للوحي، وغار ثور اختبأ فيه النبي ﷺ وأبو بكر في الهجرة.'),
    Q('general', 'من النبي الذي التقمه الحوت؟', ['يونس عليه السلام', 'موسى عليه السلام', 'نوح عليه السلام']),
    Q('general', 'من النبي الذي بنى السفينة؟', ['نوح عليه السلام', 'إبراهيم عليه السلام', 'هود عليه السلام']),
    Q('general', 'إلى أي مدينة هاجر النبي ﷺ؟', ['المدينة المنورة', 'الطائف', 'القدس']),
    Q('general', 'ما السورة التي نقرؤها في كل ركعة؟', ['الفاتحة', 'الإخلاص', 'الناس']),
    Q('general', 'من أول من آمن بالنبي ﷺ من النساء؟', ['خديجة رضي الله عنها', 'عائشة رضي الله عنها', 'فاطمة رضي الله عنها']),
    Q('general', 'من بنى الكعبة المشرفة؟', ['إبراهيم وإسماعيل عليهما السلام', 'نوح عليه السلام', 'موسى وهارون عليهما السلام']),
    Q('general', 'ما الشهر الذي فرض الله علينا صيامه؟', ['رمضان', 'شعبان', 'رجب']),
    Q('simple', 'كم صلاة نصلّي في اليوم؟', ['5 صلوات', '3 صلوات', '10 صلوات']),
    Q('simple', 'ماذا نقول قبل أن نأكل؟', ['بسم الله', 'تصبحون على خير', 'مع السلامة']),
    Q('simple', 'ما اسم نبينا؟', ['محمد ﷺ', 'موسى عليه السلام', 'نوح عليه السلام']),
    Q('simple', 'ما اسم بنت النبي ﷺ؟', ['فاطمة رضي الله عنها', 'مريم', 'سارة']),
    Q('simple', 'ماذا نقول بعد أن نأكل؟', ['الحمد لله', 'صباح الخير', 'بسم الله']),
  ];
}
function factsDefaults(data) {
  data.facts ||= defaultFacts();
  data.factSeen ||= {};
  for (const m of data.members) if (m.simpleFacts === undefined) m.simpleFacts = m.id === 'raghad';
}

// معلومة اليوم لهذا الفرد (تُحفظ في السجل حتى تبقى نفسها)
function factFor(mid, date) {
  const rec = getRec(date, mid);
  if (!rec) return null;
  if (rec.fact) return S.facts.find(f => f.id === rec.fact.id) || rec.fact.copy || null;
  const simple = member(mid)?.simpleFacts;
  const eligible = S.facts.filter(f => f.active && f.text && (!simple || f.level === 'simple'));
  if (!eligible.length) return null;
  let seen = S.factSeen[mid] || [];
  let unseen = eligible.filter(f => !seen.includes(f.id));
  if (!unseen.length) { seen = []; unseen = eligible; }
  const f = unseen[Math.random() * unseen.length | 0];
  S.factSeen[mid] = [...seen, f.id];
  // خلط خيارات السؤال مرة واحدة وحفظ ترتيبها
  const order = f.type === 'quiz' ? f.options.map((_, i) => i).sort(() => Math.random() - 0.5) : null;
  rec.fact = { id: f.id, order, picked: null, bonus: 0, copy: clone(f) };
  save(true);
  return f;
}

// يُستدعى بعد آخر سؤال بدل الذهاب للنتيجة مباشرة
function afterFinish(mid, date) {
  if (factFor(mid, date)) go({ name: 'fact', memberId: mid, date, anim: 'enter' });
  else go({ name: 'result', memberId: mid, date, celebrate: true });
}

VIEWS.fact = v => {
  const m = member(v.memberId), rec = getRec(v.date, v.memberId), f = factFor(v.memberId, v.date);
  const t = FACT_TYPES[f.type] || FACT_TYPES.sira;
  const st = rec.fact;
  let body = '';
  if (f.type === 'quiz') {
    const order = st.order || f.options.map((_, i) => i);
    const answered = st.picked !== null && st.picked !== undefined;
    body = `<div class="qtext fact-q">${h(f.text)}</div>
      <div class="answers" style="grid-template-columns:repeat(${order.length},1fr)">${order.map(i => {
        const cls = !answered ? '' : i === f.correct ? 'right' : i === st.picked ? 'wrong' : 'dim';
        return `<button class="ans fact-opt ${cls}" data-act="fact-pick" data-i="${i}" ${answered ? 'disabled' : ''}><span>${h(f.options[i])}</span>${answered && i === f.correct ? '<span class="mk">✅</span>' : answered && i === st.picked ? '<span class="mk">❌</span>' : ''}</button>`;
      }).join('')}</div>
      ${answered ? `<div class="fact-res ${st.picked === f.correct ? 'ok' : ''}">${st.picked === f.correct ? `أحسنت! إجابة صحيحة 🎉 +${QUIZ_BONUS} نقطة` : 'ليست صحيحة، والإجابة الصحيحة باللون الأخضر 💚'}</div>
        ${f.explain ? `<div class="fact-explain">${h(f.explain)}</div>` : ''}` : ''}`;
  } else {
    body = `<div class="fact-text ${f.type === 'ayah' ? 'quran' : ''}">${f.type === 'ayah' ? `﴿${h(f.text)}﴾` : h(f.text)}</div>
      ${f.explain ? `<div class="fact-explain">${h(f.explain)}</div>` : ''}
      ${f.source ? `<div class="fact-src">${h(f.source)}</div>` : ''}`;
  }
  const canGo = f.type !== 'quiz' || (st.picked !== null && st.picked !== undefined);
  return `<div class="quiz">
    <div class="quiz-top"><div class="grow"></div><div class="count">${avatar(m, 'mini')}</div></div>
    <div class="stage"><div class="qcard fact-card ${v.anim || ''}" style="--fc:${t.color}">
      <div class="fact-badge">${t.label}</div>
      ${body}
      <button class="btn primary big" data-act="fact-done" style="margin-top:auto" ${canGo ? '' : 'disabled'}>اكشف نتيجتي 🎉</button>
    </div></div></div>`;
};

Object.assign(ACTIONS, {
  'fact-pick': el => {
    const v = view, rec = getRec(v.date, v.memberId), f = factFor(v.memberId, v.date), i = +el.dataset.i;
    if (rec.fact.picked !== null && rec.fact.picked !== undefined) return;
    rec.fact.picked = i;
    rec.fact.bonus = i === f.correct ? QUIZ_BONUS : 0;
    save(true);
    if (rec.fact.bonus) { sfx.win(3); } else sfx.wrong();
    view.anim = ''; render();
  },
  'fact-done': () => {
    const v = view;
    document.querySelector('.fact-card')?.classList.add('turn'); sfx.flip();
    setTimeout(() => go({ name: 'result', memberId: v.memberId, date: v.date, celebrate: true }), 480);
  },
});

// ---------- الإدارة ----------
ADMIN_TABS.splice(ADMIN_TABS.findIndex(t => t[0] === 'settings'), 0, ['facts', '📖 المعلومات']);
ADMIN.facts = v => {
  const f = v.ftype || 'all';
  const list = S.facts.filter(x => f === 'all' || x.type === f || (f === 'simple' && x.level === 'simple'));
  return `<div class="note" style="margin-bottom:16px">بعد آخر سؤال تظهر لكل فرد معلومة مختلفة قبل نتيجته، ولا تتكرر حتى تنتهي القائمة. من عليه «معلومات مبسّطة» (من تبويب الأفراد) تظهر له المبسّطة فقط، والمبسّطة تظهر للجميع أيضاً. سؤال المسابقة الصحيح يعطي +${QUIZ_BONUS} نقطة.</div>
    <div class="chips"><button class="chip ${f === 'all' ? 'on' : ''}" data-act="fact-filter" data-t="all">الكل (${S.facts.length})</button>
      ${Object.entries(FACT_TYPES).map(([k, t]) => `<button class="chip ${f === k ? 'on' : ''}" data-act="fact-filter" data-t="${k}">${t.label}</button>`).join('')}
      <button class="chip ${f === 'simple' ? 'on' : ''}" data-act="fact-filter" data-t="simple">🌸 المبسّطة</button></div>
    <div class="btn-row" style="justify-content:flex-start;margin:0 0 16px"><button class="btn primary" data-act="fact-new">+ معلومة جديدة</button></div>
    <div class="list">${list.map(x => `<button class="row ${x.active ? '' : 'off'}" data-act="fact-edit" data-id="${x.id}" style="text-align:right">
      <div class="em" style="font-size:16px;width:auto">${FACT_TYPES[x.type].label.split(' ')[0]}</div>
      <div class="main"><b>${h(x.text)}</b><div class="meta">${FACT_TYPES[x.type].label}${x.level === 'simple' ? ' · 🌸 مبسّطة' : ''}${x.source ? ' · ' + h(x.source) : ''}${x.active ? '' : ' · موقوفة'}</div></div><span>✏️</span></button>`).join('') || '<div class="empty">لا شيء</div>'}</div>`;
};
VIEWS.factEdit = v => {
  const f = v.draft;
  return `<div class="screen">
    <div class="topbar"><button class="icon-btn" data-act="admin-back" data-tab="facts">→</button><div class="grow"><h1>${v.isNew ? 'معلومة جديدة' : 'تعديل معلومة'}</h1></div></div>
    <div class="form">
      <div class="field"><label>النوع</label><div class="pick-grid">${Object.entries(FACT_TYPES).map(([k, t]) => `<button class="pick ${f.type === k ? 'on' : ''}" data-act="fact-type" data-t="${k}">${t.label}</button>`).join('')}</div></div>
      <div class="field"><label>المستوى</label><div class="pick-grid">
        <button class="pick ${f.level !== 'simple' ? 'on' : ''}" data-act="fact-level" data-l="general">عام</button>
        <button class="pick ${f.level === 'simple' ? 'on' : ''}" data-act="fact-level" data-l="simple">🌸 مبسّط (لرغد وللجميع)</button></div></div>
      <div class="field"><label>${f.type === 'quiz' ? 'السؤال' : f.type === 'ayah' ? 'نص الآية (بدون الأقواس)' : f.type === 'hadith' ? 'نص الحديث' : 'المعلومة'}</label><textarea class="inp" id="fx-text" rows="3">${h(f.text)}</textarea></div>
      ${f.type === 'quiz' ? `<div class="field"><label>الخيارات (اضغط ✓ على الإجابة الصحيحة)</label><div class="list" id="fx-opts">${f.options.map((o, i) => `<div class="ans-edit" data-i="${i}">
          <button class="btn small ${f.correct === i ? 'good' : ''}" data-act="fact-correct" data-i="${i}">${f.correct === i ? '✓ الصحيحة' : '✓'}</button>
          <input class="inp fx-opt" value="${h(o)}" placeholder="خيار ${i + 1}">
          <button class="btn small danger" data-act="fact-opt-del" data-i="${i}" ${f.options.length <= 2 ? 'disabled' : ''}>حذف</button></div>`).join('')}</div>
          <div class="btn-row" style="justify-content:flex-start;margin-top:8px"><button class="btn small" data-act="fact-opt-add" ${f.options.length >= 4 ? 'disabled' : ''}>+ خيار</button></div></div>` : ''}
      <div class="field"><label>${f.type === 'quiz' ? 'شرح بعد الإجابة (اختياري)' : 'الشرح أو المعنى المبسّط (اختياري)'}</label><textarea class="inp" id="fx-explain" rows="2">${h(f.explain || '')}</textarea></div>
      ${f.type === 'quiz' ? '' : `<div class="field"><label>المصدر (اختياري)</label><input class="inp" id="fx-source" value="${h(f.source || '')}" placeholder="مثال: سورة البقرة: 153 — أو: متفق عليه"></div>`}
      <div class="field"><label><input type="checkbox" id="fx-active" ${f.active ? 'checked' : ''} style="width:22px;height:22px;vertical-align:middle"> مفعّلة</label></div>
      <div class="btn-row"><button class="btn primary" data-act="fact-save">💾 حفظ</button>${v.isNew ? '' : '<button class="btn danger" data-act="fact-delete">حذف</button>'}</div>
    </div></div>`;
};
function syncFactDraft() {
  if (view.name !== 'factEdit') return;
  const f = view.draft, q = id => document.getElementById(id);
  f.text = q('fx-text').value.trim(); f.explain = q('fx-explain').value.trim(); f.active = q('fx-active').checked;
  if (q('fx-source')) f.source = q('fx-source').value.trim();
  if (f.type === 'quiz') document.querySelectorAll('#fx-opts .fx-opt').forEach((el, i) => { f.options[i] = el.value.trim(); });
}
Object.assign(ACTIONS, {
  'fact-filter': el => go({ ...view, ftype: el.dataset.t }),
  'fact-new': () => go({ name: 'factEdit', isNew: true, draft: { id: uid('f'), type: 'sira', level: 'general', text: '', explain: '', source: '', options: ['', '', ''], correct: 0, active: true } }),
  'fact-edit': el => { const d = clone(S.facts.find(x => x.id === el.dataset.id)); d.options ||= ['', '', '']; d.correct ??= 0; go({ name: 'factEdit', draft: d }); },
  'fact-type': el => { syncFactDraft(); view.draft.type = el.dataset.t; render(); },
  'fact-level': el => { syncFactDraft(); view.draft.level = el.dataset.l; render(); },
  'fact-correct': el => { syncFactDraft(); view.draft.correct = +el.dataset.i; render(); },
  'fact-opt-add': () => { syncFactDraft(); view.draft.options.push(''); render(); },
  'fact-opt-del': el => { syncFactDraft(); const f = view.draft, i = +el.dataset.i; f.options.splice(i, 1); if (f.correct >= f.options.length || f.correct === i) f.correct = 0; else if (f.correct > i) f.correct--; render(); },
  'fact-save': () => {
    syncFactDraft();
    const f = view.draft;
    if (!f.text) return toast('اكتب النص');
    if (f.type === 'quiz') { if (f.options.filter(Boolean).length < 2 || !f.options[f.correct]) return toast('أكمل الخيارات وحدد الإجابة الصحيحة'); }
    else { delete f.options; delete f.correct; }
    const i = S.facts.findIndex(x => x.id === f.id);
    if (i >= 0) S.facts[i] = f; else S.facts.push(f);
    save(true); toast('تم الحفظ ✓'); go({ name: 'admin', tab: 'facts' });
  },
  'fact-delete': () => { if (!confirm('حذف هذه المعلومة؟')) return; S.facts = S.facts.filter(x => x.id !== view.draft.id); save(true); go({ name: 'admin', tab: 'facts' }); },
});

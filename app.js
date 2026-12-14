// Quiz PPL(A) ENAC — vanilla JS, no dependencies.
const SUBJECTS = [
  // n = questions in the exam, min = time limit in minutes (indicative: EASA AMC as applied by Malta's TM-CAD)
  { id: 'air-law', name: 'Regolamentazione aeronautica', n: 16, min: 45 },
  { id: 'human-performance', name: 'Prestazioni umane', n: 12, min: 30 },
  { id: 'meteorology', name: 'Meteorologia', n: 12, min: 30 },
  { id: 'communications', name: 'Comunicazioni', n: 12, min: 30 },
  { id: 'principles-of-flight', name: 'Principi del volo', n: 12, min: 30 },
  { id: 'operational-procedures', name: 'Procedure operative', n: 12, min: 30 },
  { id: 'flight-performance-planning', name: 'Prestazioni e pianificazione del volo', n: 12, min: 30 },
  { id: 'aircraft-general-knowledge', name: "Conoscenza generale dell'aeromobile", n: 16, min: 45 },
  { id: 'navigation', name: 'Navigazione', n: 16, min: 60 },
];
const SUBJ = Object.fromEntries(SUBJECTS.map(s => [s.id, s]));
const PASS = 0.75;
const LETTERS = ['A', 'B', 'C', 'D'];
const WRONG_KEY = 'pplquiz.wrong';

const $ = id => document.getElementById(id);
let BANK = [];
let S = null; // current session
let lastConfig = null;
let timerId = null;

const store = {
  get() { try { return new Set(JSON.parse(localStorage.getItem(WRONG_KEY) || '[]')); } catch { return new Set(); } },
  set(set) { try { localStorage.setItem(WRONG_KEY, JSON.stringify([...set])); } catch {} },
};

function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

async function load() {
  const files = [...SUBJECTS.map(s => s.id), 'faa'];
  const parts = await Promise.all(files.map(f =>
    fetch(`data/${f}.json`).then(r => (r.ok ? r.json() : [])).catch(() => [])
      .then(arr => arr.map(q => ({ ...q, s: q.s || f })))
  ));
  BANK = parts.flat().filter(q => SUBJ[q.s] && Array.isArray(q.o) && q.o.length >= 2 && Number.isInteger(q.a));
  renderHome();
}

function bySubject(id) { return BANK.filter(q => q.s === id); }

function renderHome() {
  $('bankCount').textContent = `${BANK.length} domande`;
  $('subjectSelect').innerHTML = SUBJECTS.map(s => `<option value="${s.id}">${s.name} (${bySubject(s.id).length})</option>`).join('');
  $('customSubjects').innerHTML = '<legend>Materie</legend>' + SUBJECTS.map(s =>
    `<label class="check"><input type="checkbox" value="${s.id}" checked> ${s.name} <span class="n">(${bySubject(s.id).length})</span></label>`).join('');
  const w = store.get();
  const n = BANK.filter(q => w.has(q.id)).length;
  $('wrongCount').textContent = n ? `${n} domande da ripassare.` : 'Nessun errore salvato per ora.';
  document.querySelector('[data-start=review]').disabled = !n;
  show('home');
}

function show(view) {
  for (const v of ['home', 'quiz', 'results']) $(v).hidden = v !== view;
  window.scrollTo(0, 0);
}

// ---------- building tests ----------
function pick(pool, n) { return shuffle(pool).slice(0, n); }

function build(cfg) {
  let qs = [];
  if (cfg.mode === 'exam') {
    for (const s of SUBJECTS) qs.push(...pick(bySubject(s.id), s.n));
  } else if (cfg.mode === 'subject') {
    qs = pick(bySubject(cfg.subject), 20);
  } else if (cfg.mode === 'custom') {
    qs = pick(BANK.filter(q => cfg.subjects.includes(q.s)), cfg.count);
    qs.sort((a, b) => SUBJECTS.findIndex(s => s.id === a.s) - SUBJECTS.findIndex(s => s.id === b.s));
  } else if (cfg.mode === 'review') {
    const w = store.get();
    qs = shuffle(BANK.filter(q => w.has(q.id)));
  }
  // shuffle options, remember where the right one went
  return qs.map(q => {
    const order = shuffle(q.o.map((_, i) => i));
    return { ...q, opts: order.map(i => q.o[i]), right: order.indexOf(q.a), pick: null, flag: false };
  });
}

function start(cfg) {
  const qs = build(cfg);
  if (!qs.length) { alert('Nessuna domanda disponibile per questa scelta.'); return; }
  lastConfig = cfg;
  const seconds = cfg.mode === 'exam' && cfg.timer ? SUBJECTS.reduce((t, s) => t + s.min, 0) * 60 : 0;
  S = { cfg, qs, i: 0, feedback: cfg.feedback, end: seconds ? Date.now() + seconds * 1000 : 0, done: false };
  clearInterval(timerId);
  $('timer').hidden = !seconds;
  if (seconds) { tick(); timerId = setInterval(tick, 1000); }
  show('quiz');
  renderQ();
}

function tick() {
  const left = Math.max(0, Math.round((S.end - Date.now()) / 1000));
  const h = Math.floor(left / 3600), m = Math.floor(left % 3600 / 60), s = left % 60;
  $('timer').textContent = `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  $('timer').classList.toggle('low', left < 600);
  if (!left) { clearInterval(timerId); finish(true); }
}

// ---------- quiz view ----------
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

function renderQ(focus = true) {
  const q = S.qs[S.i];
  const answered = q.pick !== null;
  const reveal = S.feedback && answered;
  $('progressText').textContent = `Domanda ${S.i + 1} di ${S.qs.length}`;
  $('progressFill').style.width = `${(S.qs.filter(x => x.pick !== null).length / S.qs.length) * 100}%`;
  $('qSubject').textContent = SUBJ[q.s].name;
  $('qText').textContent = q.q;
  $('options').innerHTML = q.opts.map((o, k) => {
    let cls = 'opt';
    if (reveal) { if (k === q.right) cls += ' right'; else if (k === q.pick) cls += ' wrong'; }
    else if (k === q.pick) cls += ' sel';
    return `<button class="${cls}" data-k="${k}" ${reveal ? 'disabled' : ''} aria-pressed="${k === q.pick}"><span class="k">${LETTERS[k]}</span><span>${esc(o)}</span></button>`;
  }).join('');
  const fb = $('feedback');
  if (reveal) {
    const ok = q.pick === q.right;
    fb.className = 'feedback ' + (ok ? 'ok' : 'ko');
    fb.innerHTML = `<strong>${ok ? 'Giusto!' : `Sbagliato: la risposta giusta è la ${LETTERS[q.right]}.`}</strong>${esc(q.e || '')}${q.src ? `<span class="src">Fonte: ${esc(q.src)}</span>` : ''}`;
    fb.hidden = false;
  } else fb.hidden = true;
  $('prevBtn').disabled = S.i === 0;
  $('nextBtn').textContent = S.i === S.qs.length - 1 ? 'Fine' : 'Avanti →';
  $('flagBtn').setAttribute('aria-pressed', q.flag);
  $('grid').innerHTML = S.qs.map((x, k) => {
    let c = [];
    if (k === S.i) c.push('cur');
    if (x.flag) c.push('flag');
    if (x.pick !== null) c.push(S.feedback ? (x.pick === x.right ? 'g-ok' : 'g-ko') : 'done');
    return `<button class="${c.join(' ')}" data-go="${k}" aria-label="Domanda ${k + 1}${x.pick !== null ? ', risposta data' : ''}${x.flag ? ', segnata' : ''}">${k + 1}</button>`;
  }).join('');
  if (focus) $('qText').focus({ preventScroll: true });
}

function choose(k) {
  const q = S.qs[S.i];
  if (S.feedback && q.pick !== null) return;
  q.pick = k;
  renderQ(false);
  if (S.feedback) $('feedback').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function go(i) {
  if (i < 0 || i >= S.qs.length) return;
  S.i = i; renderQ(); window.scrollTo({ top: 0 });
}

function finish(timeUp = false) {
  if (!timeUp) {
    const missing = S.qs.filter(q => q.pick === null).length;
    if (missing && !confirm(`Hai ancora ${missing} domande senza risposta. Consegnare lo stesso?`)) return;
  }
  clearInterval(timerId);
  S.done = true;
  // update wrong-answers store
  const w = store.get();
  for (const q of S.qs) {
    if (q.pick === q.right) w.delete(q.id); else w.add(q.id);
  }
  store.set(w);
  renderResults(timeUp);
}

function renderResults(timeUp) {
  const rows = SUBJECTS.map(s => {
    const qs = S.qs.filter(q => q.s === s.id);
    const ok = qs.filter(q => q.pick === q.right).length;
    return { s, tot: qs.length, ok, pct: qs.length ? ok / qs.length : 0 };
  }).filter(r => r.tot);
  const tot = S.qs.length, ok = S.qs.filter(q => q.pick === q.right).length;
  const allPass = rows.every(r => r.pct >= PASS);
  $('resTitle').textContent = `${ok} su ${tot} (${Math.round(ok / tot * 100)}%) ${allPass ? '✈️ Superato' : '· Non ancora'}`;
  $('resLead').textContent = (timeUp ? 'Tempo scaduto. ' : '') +
    (allPass ? 'Hai almeno il 75% in ogni materia: all\'esame vero saresti passato.' : 'Serve almeno il 75% in ogni materia. Guarda sotto dove ripassare.');
  $('resBody').innerHTML = rows.map(r => `<tr><td>${r.s.name}</td><td>${r.ok}/${r.tot}</td><td>${Math.round(r.pct * 100)}%</td><td class="${r.pct >= PASS ? 'pass' : 'fail'}">${r.pct >= PASS ? 'Superata' : 'Da ripassare'}</td></tr>`).join('');
  $('review').innerHTML = S.qs.map(q => {
    const right = q.pick === q.right;
    return `<li class="${right ? 'correct' : ''}"><p class="rq">${esc(q.q)}</p>
      ${q.pick === null ? '<p class="ra ko">Non hai risposto.</p>' : `<p class="ra ${right ? 'ok' : 'ko'}">La tua: ${LETTERS[q.pick]}) ${esc(q.opts[q.pick])}</p>`}
      ${right ? '' : `<p class="ra ok">Giusta: ${LETTERS[q.right]}) ${esc(q.opts[q.right])}</p>`}
      <p class="re">${esc(q.e || '')}${q.src ? ` <span class="src">Fonte: ${esc(q.src)}</span>` : ''}</p></li>`;
  }).join('');
  $('review').classList.toggle('only-wrong', $('onlyWrong').checked);
  show('results');
  $('resTitle').focus();
}

// ---------- events ----------
document.addEventListener('click', e => {
  const st = e.target.closest('[data-start]');
  if (st) {
    const mode = st.dataset.start;
    if (mode === 'exam') start({ mode, timer: $('examTimer').checked, feedback: false });
    if (mode === 'subject') start({ mode, subject: $('subjectSelect').value, feedback: true });
    if (mode === 'custom') {
      const subjects = [...document.querySelectorAll('#customSubjects input:checked')].map(i => i.value);
      if (!subjects.length) { alert('Scegli almeno una materia.'); return; }
      const count = Math.max(1, Math.min(1000, parseInt($('customCount').value, 10) || 20));
      start({ mode, subjects, count, feedback: $('customFeedback').checked });
    }
    if (mode === 'review') start({ mode, feedback: true });
    return;
  }
  const opt = e.target.closest('.opt');
  if (opt && !opt.disabled) { choose(+opt.dataset.k); return; }
  const g = e.target.closest('[data-go]');
  if (g) go(+g.dataset.go);
});
$('nextBtn').onclick = () => (S.i === S.qs.length - 1 ? finish() : go(S.i + 1));
$('prevBtn').onclick = () => go(S.i - 1);
$('flagBtn').onclick = () => { S.qs[S.i].flag = !S.qs[S.i].flag; renderQ(false); };
$('finishBtn').onclick = () => finish();
$('quitBtn').onclick = () => { if (confirm('Uscire dal test? Le risposte date finora si perdono.')) { clearInterval(timerId); S = null; renderHome(); } };
$('againBtn').onclick = () => start(lastConfig.mode === 'review' ? { mode: 'review', feedback: true } : lastConfig);
$('homeBtn').onclick = () => renderHome();
$('onlyWrong').onchange = e => $('review').classList.toggle('only-wrong', e.target.checked);
$('clearWrong').onclick = () => { if (confirm('Azzerare la lista degli errori?')) { store.set(new Set()); renderHome(); } };

document.addEventListener('keydown', e => {
  if ($('quiz').hidden || e.target.matches('input, select, textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toUpperCase();
  const idx = ['1', '2', '3', '4'].indexOf(k) >= 0 ? +k - 1 : LETTERS.indexOf(k);
  if (idx >= 0 && idx < S.qs[S.i].opts.length) { e.preventDefault(); choose(idx); }
  else if (e.key === 'ArrowRight' || e.key === 'Enter' && !e.target.closest('button')) { e.preventDefault(); $('nextBtn').click(); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); go(S.i - 1); }
});
window.addEventListener('beforeunload', e => { if (S && !S.done && S.qs.some(q => q.pick !== null)) { e.preventDefault(); e.returnValue = ''; } });

load();

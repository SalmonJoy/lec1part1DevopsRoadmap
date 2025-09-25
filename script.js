/* =======================
   Helpers & persistence
======================= */
const $ = (sel, ctx=document) => ctx.querySelector(sel);
const $$ = (sel, ctx=document) => [...ctx.querySelectorAll(sel)];
const store = {
  get(k, fallback){ try{ const v = localStorage.getItem(k); return v ? JSON.parse(v) : fallback }catch{ return fallback }},
  set(k, v){ localStorage.setItem(k, JSON.stringify(v)) },
  del(k){ localStorage.removeItem(k) }
};

/* =======================
   Modal (replaces alert/confirm)
======================= */
const modal = (() => {
  function makeDialog(title, html, buttons = [{label:'OK', variant:'primary'}]) {
    const dlg = document.createElement('dialog');
    dlg.innerHTML = `
      <form method="dialog" class="dialog-card">
        <h3>${title}</h3>
        <div class="muted" style="margin-top:6px">${html}</div>
        <div class="dialog-actions" style="margin-top:12px; display:flex; gap:8px; justify-content:flex-end"></div>
      </form>
    `;
    const actions = dlg.querySelector('.dialog-actions');
    buttons.forEach((b, i) => {
      const btn = document.createElement('button');
      btn.type = 'submit';
      btn.className = 'btn ' + (b.variant === 'primary' ? 'btn-primary' : 'btn-ghost');
      btn.textContent = b.label;
      btn.addEventListener('click', () => dlg.returnValue = b.value ?? (i === 0 ? 'ok' : 'cancel'));
      actions.appendChild(btn);
    });
    document.body.appendChild(dlg);
    dlg.addEventListener('close', () => setTimeout(() => dlg.remove(), 0));
    dlg.showModal();
    return dlg;
  }

  function alert(message, title = 'Notice') {
    return new Promise(resolve => {
      const d = makeDialog(title, sanitize(message), [{label:'OK', variant:'primary', value:'ok'}]);
      d.addEventListener('close', () => resolve(true), { once: true });
    });
  }

  function confirm(message, title = 'Please confirm') {
    return new Promise(resolve => {
      const d = makeDialog(title, sanitize(message), [
        {label:'Cancel', variant:'ghost', value:'cancel'},
        {label:'Confirm', variant:'primary', value:'ok'}
      ]);
      d.addEventListener('close', () => resolve(d.returnValue === 'ok'), { once: true });
    });
  }

  function list(title, items = []) {
    const html = items.length
      ? `<ul style="margin:8px 0 0 18px">${items.map(li => `<li>${sanitize(li)}</li>`).join('')}</ul>`
      : '<em>No items</em>';
    return alert(html, title);
  }

  function sanitize(s) {
    return String(s)
      .replace(/&/g,'&amp;')
      .replace(/</g,'&lt;')
      .replace(/>/g,'&gt;');
  }

  return { alert, confirm, list };
})();

/* =======================
   Toast (non-blocking)
======================= */
function toast(msg){
  const t = document.createElement('div');
  t.textContent = msg;
  t.style.position = 'fixed'; t.style.bottom = '20px'; t.style.left = '50%';
  t.style.transform = 'translateX(-50%)'; t.style.padding = '10px 14px';
  t.style.background = 'rgba(0,0,0,0.8)'; t.style.color = '#fff';
  t.style.borderRadius = '10px'; t.style.zIndex = '9999';
  t.style.boxShadow = '0 10px 30px rgba(0,0,0,.35)';
  document.body.appendChild(t);
  setTimeout(()=> t.remove(), 1500);
}

/* =======================
   Theme
======================= */
const themeToggle = $('#themeToggle');
if (themeToggle) {
  const key = 'devops-theme';
  const preferred = store.get(key, 'dark');
  applyTheme(preferred);
  themeToggle.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    themeToggle.setAttribute('aria-pressed', String(next === 'light'));
    store.set(key, next);
  });
}
function applyTheme(mode) {
  document.documentElement.dataset.theme = mode;
  if (mode === 'light') {
    document.documentElement.style.setProperty('--bg', '#0b0f14');
    document.documentElement.style.setProperty('--card', 'rgba(255,255,255,0.10)');
    document.documentElement.style.setProperty('--muted', '#e8eef6');
    document.documentElement.style.setProperty('--text', '#ffffff');
  } else {
    document.documentElement.style.setProperty('--bg', '#0b0f14');
    document.documentElement.style.setProperty('--card', 'rgba(255,255,255,0.08)');
    document.documentElement.style.setProperty('--muted', '#c9d1d9');
    document.documentElement.style.setProperty('--text', '#e6edf3');
  }
}

/* =======================
   Nav & reveal
======================= */
const nav = $('.site-nav');
const navToggle = $('.nav-toggle');
if (navToggle) {
  navToggle.addEventListener('click', () => {
    const expanded = navToggle.getAttribute('aria-expanded') === 'true' || false;
    navToggle.setAttribute('aria-expanded', String(!expanded));
    nav.setAttribute('aria-expanded', String(!expanded));
    if (!expanded) $('#navList a')?.focus();
  });
  // close on ESC
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.getAttribute('aria-expanded') === 'true') {
      navToggle.click();
      navToggle.focus();
    }
  });
}
const sections = $$('main, section');
const links = $$('.site-nav a');
const linkById = new Map(links.map(a => [a.getAttribute('href'), a]));
const ob = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const id = `#${entry.target.id}`;
      links.forEach(a => a.classList.remove('active'));
      const active = linkById.get(id);
      if (active) active.classList.add('active');
    }
  });
}, { threshold: 0.5 });
sections.forEach(s => s.id && ob.observe(s));

const revealEls = $$('.reveal');
const ro = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('in-view');
      ro.unobserve(e.target);
    }
  });
}, { threshold: 0.15 });
revealEls.forEach(el => ro.observe(el));

/* =======================
   Search & Tag Filtering
======================= */
const searchInput = $('#searchInput');
const chipButtons = $$('.chip');
const timeline = $('#timeline');
function filterTimeline(){
  const q = (searchInput?.value || '').toLowerCase().trim();
  const activeTag = chipButtons.find(c => c.classList.contains('chip-active'))?.dataset.tag || 'all';
  $$('.timeline-item', timeline).forEach(item => {
    const text = item.innerText.toLowerCase();
    const tags = (item.dataset.tags || '').toLowerCase();
    const matchText = !q || text.includes(q);
    const matchTag = activeTag === 'all' || tags.includes(activeTag.toLowerCase());
    item.style.display = (matchText && matchTag) ? '' : 'none';
  });
}
searchInput?.addEventListener('input', filterTimeline);
chipButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    chipButtons.forEach(b => b.classList.remove('chip-active'));
    btn.classList.add('chip-active');
    filterTimeline();
  });
});
window.addEventListener('keydown', (e) => {
  if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) {
    e.preventDefault(); searchInput?.focus();
  }
});

/* =======================
   Drawers & Bookmarks
======================= */
$$('.more').forEach(btn => {
  btn.addEventListener('click', () => {
    const target = document.getElementById(btn.dataset.target);
    if (!target) return;
    const open = target.style.display === 'block';
    target.style.display = open ? 'none' : 'block';
    btn.textContent = open ? 'See tasks' : 'Hide tasks';
  });
});

const bookmarksKey = 'devops-bookmarks';
const bookmarks = new Set(store.get(bookmarksKey, []));
function updateBookmarkBtn(btn, id){
  btn.textContent = bookmarks.has(id) ? '★' : '☆';
  btn.setAttribute('aria-pressed', String(bookmarks.has(id)));
}
$$('.timeline-item').forEach((li, idx) => {
  const btn = li.querySelector('.bookmark');
  if (!btn) return;
  const id = `phase-${idx+1}`;
  updateBookmarkBtn(btn, id);
  btn.addEventListener('click', () => {
    if (bookmarks.has(id)) bookmarks.delete(id); else bookmarks.add(id);
    store.set(bookmarksKey, [...bookmarks]);
    updateBookmarkBtn(btn, id);
  });
});

$('#showBookmarks')?.addEventListener('click', () => {
  const ids = store.get(bookmarksKey, []);
  if (!ids.length) { modal.alert('No bookmarks yet. Use ☆ to bookmark a phase.', 'Bookmarks'); return; }
  modal.list('Bookmarked Phases', ids);
});

/* =======================
   Tasks & Progress
======================= */
const tasksKey = 'devops-tasks';
const savedTasks = store.get(tasksKey, {});
const tasklists = $$('.tasklist');

tasklists.forEach(list => {
  const phase = list.dataset.phase;
  const boxes = $$('input[type="checkbox"]', list);
  // restore
  boxes.forEach((box, i) => {
    const key = `${phase}-${i}`;
    if (savedTasks[key]) box.checked = true;
    box.addEventListener('change', () => {
      savedTasks[key] = box.checked;
      store.set(tasksKey, savedTasks);
      computeProgress();
    });
  });
});

function computeProgress(){
  const allBoxes = $$('input[type="checkbox"]', timeline);
  const done = allBoxes.filter(b => b.checked).length;
  const total = allBoxes.length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  $('#progressBar').style.width = pct + '%';
  const pbar = $('.progress[role="progressbar"]');
  pbar?.setAttribute('aria-valuenow', String(pct));
  $('#progressCount').textContent = String(done);
  $('#progressTotal').textContent = String(total);
}
computeProgress();

$('#resetProgress')?.addEventListener('click', async () => {
  const ok = await modal.confirm('Reset all task progress?', 'Reset Progress');
  if (!ok) return;
  store.del(tasksKey);
  $$('input[type="checkbox"]', timeline).forEach(b => b.checked = false);
  computeProgress();
});

/* =======================
   Counters in Hero
======================= */
const counters = $$('.stat-number');
let countersRun = false;
const co = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting && !countersRun) {
      countersRun = true;
      counters.forEach(el => {
        const end = parseInt(el.dataset.count, 10) || 0;
        animateNumber(el, end, 1000);
      });
      co.disconnect();
    }
  });
}, { threshold: 0.4 });
counters[0] && co.observe(counters[0]);

function animateNumber(el, end, duration = 1000) {
  const start = 0;
  const startTs = performance.now();
  function frame(ts) {
    const p = Math.min(1, (ts - startTs) / duration);
    const val = Math.floor(start + (end - start) * (1 - Math.pow(1 - p, 3)));
    el.textContent = val;
    if (p < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

/* =======================
   Cheatsheet copy
======================= */
$('#copyCheat')?.addEventListener('click', async () => {
  const text = $('#cheatsheet').innerText;
  try{
    await navigator.clipboard.writeText(text);
    toast('Cheatsheet copied!');
  }catch{
    fallbackCopy(text);
  }
});
function fallbackCopy(text){
  const ta = document.createElement('textarea');
  ta.value = text; document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); toast('Cheatsheet copied!'); }
  finally { document.body.removeChild(ta); }
}

/* =======================
   Study Plan generator
======================= */
const hoursRange = $('#hours');
const hoursVal = $('#hoursVal');
const paceSel = $('#pace');
const genBtn = $('#genPlan');
const planList = $('#planList');

hoursRange?.addEventListener('input', () => hoursVal.textContent = hoursRange.value);

const studyKey = 'devops-studyplan';
$('#savePlan')?.addEventListener('click', () => {
  const items = $$('#planList li').map(li => li.textContent);
  store.set(studyKey, items);
  toast('Study plan saved!');
});
$('#clearPlan')?.addEventListener('click', () => { planList.innerHTML=''; store.del(studyKey); });
$('#printPlan')?.addEventListener('click', () => { window.print(); });

// Default weekly weights per phase (rough)
const phaseWeeks = [2,2,3,2,1,1,2,1];
genBtn?.addEventListener('click', () => {
  const hrs = Math.max(1, parseInt(hoursRange?.value ?? '8', 10)); // guard
  const pace = paceSel?.value || 'balanced';
  const paceMul = pace === 'fast' ? 0.8 : pace === 'deep' ? 1.25 : 1.0;

  planList.innerHTML = '';
  let week = 1;
  phaseWeeks.forEach((base, i) => {
    const adjRaw = base * paceMul * (8 / hrs);
    const adj = Math.max(1, Math.round(adjRaw));
    const end = week + adj - 1;
    const label = (adj === 1) ? `Week ${week}: Phase ${i+1}` : `Weeks ${week}–${end}: Phase ${i+1}`;
    const li = document.createElement('li');
    li.textContent = label;
    planList.appendChild(li);
    week = end + 1;
  });
});

/* =======================
   Flashcards
======================= */
const cards = [
  { q: 'What is a Pod?', a: 'The smallest deployable unit in Kubernetes, one or more containers sharing network/storage.' },
  { q: 'Service vs Ingress?', a: 'Service exposes pods internally (and optionally externally). Ingress routes external HTTP(S) to Services with rules.' },
  { q: 'ConfigMap vs Secret?', a: 'Both provide config to pods; Secret is for sensitive data (base64-encoded, can be KMS-encrypted).' },
  { q: 'Liveness vs Readiness probe?', a: 'Liveness: restart if unhealthy; Readiness: traffic only when ready; Startup: time to initialize.' },
  { q: 'HPA purpose?', a: 'Autoscale replicas based on metrics (e.g., CPU) to match demand.' },
  { q: 'RBAC?', a: 'Role-Based Access Control to authorize API requests for users/service accounts.' },
];
let idx = 0, flipped = false;
const flashCard = $('#flashCard');
const prevCard = $('#prevCard');
const nextCard = $('#nextCard');
const flipBtn = $('#flipCard');
const shuffleBtn = $('#shuffleCards');

function renderCard(){
  flipped = false; flashCard.classList.remove('flipped');
  flashCard.textContent = cards[idx].q;
}
function flip(){
  flipped = !flipped; flashCard.classList.toggle('flipped', flipped);
  flashCard.textContent = flipped ? cards[idx].a : cards[idx].q;
}
flashCard?.addEventListener('click', flip);
flipBtn?.addEventListener('click', flip);
prevCard?.addEventListener('click', ()=> { idx = (idx-1+cards.length)%cards.length; renderCard(); });
nextCard?.addEventListener('click', ()=> { idx = (idx+1)%cards.length; renderCard(); });
shuffleBtn?.addEventListener('click', ()=> { cards.sort(()=>Math.random()-0.5); idx=0; renderCard(); });
window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') prevCard?.click();
  if (e.key === 'ArrowRight') nextCard?.click();
});
renderCard();

/* =======================
   Quiz
======================= */
const quizForm = $('#quizForm');
const quizAns = { q1:'b', q2:'c', q3:'c' };
quizForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  let correct = 0;
  Object.keys(quizAns).forEach(q => {
    const val = (new FormData(quizForm)).get(q);
    const fb = $(`.feedback[data-for="${q}"]`);
    if (val === quizAns[q]) { correct++; fb.textContent = '✅ Correct'; fb.style.color = '#9eff6e'; }
    else { fb.textContent = '❌ Incorrect'; fb.style.color = '#ff7a7a'; }
  });
  $('#quizScore').textContent = `Score: ${correct} / ${Object.keys(quizAns).length}`;
});

/* =======================
   Notes
======================= */
const notesKey = 'devops-notes';
const notesArea = $('#notesArea');
if (notesArea){
  notesArea.value = store.get(notesKey, '');
  notesArea.addEventListener('input', () => store.set(notesKey, notesArea.value));
}
$('#clearNotes')?.addEventListener('click', async () => {
  const ok = await modal.confirm('Clear all notes?', 'Clear Notes');
  if (!ok) return;
  notesArea.value = ''; store.del(notesKey);
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'n' && !/input|textarea|select/i.test(document.activeElement.tagName)) {
    e.preventDefault(); notesArea?.focus();
  }
  if (e.key === '?' && !/input|textarea|select/i.test(document.activeElement.tagName)) {
    e.preventDefault(); $('#helpDialog')?.showModal();
  }
});

/* =======================
   Import / Export
======================= */
$('#exportBtn')?.addEventListener('click', () => {
  const data = {
    tasks: store.get(tasksKey, {}),
    bookmarks: store.get(bookmarksKey, []),
    studyplan: store.get(studyKey, []),
    notes: store.get(notesKey, '')
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'devops-roadmap-progress.json';
  a.click();
  URL.revokeObjectURL(a.href);
});

$('#importInput')?.addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const text = await file.text();
  try{
    const data = JSON.parse(text);
    if (data.tasks) store.set(tasksKey, data.tasks);
    if (data.bookmarks) store.set(bookmarksKey, data.bookmarks);
    if (data.studyplan) store.set(studyKey, data.studyplan);
    if (typeof data.notes === 'string') store.set(notesKey, data.notes);
    location.reload();
  }catch(err){
    modal.alert('That file could not be read. Make sure it is a valid JSON export.', 'Import Failed');
  }
});

/* =======================
   Tooltip tap support
======================= */
document.addEventListener('click', (e) => {
  const mark = e.target.closest('mark[data-def]');
  // close all others
  $$('mark[data-def].open').forEach(m => { if (m !== mark) m.classList.remove('open'); });
  if (mark) {
    mark.classList.toggle('open');
  }
});

/* =======================
   Reduced motion respect
======================= */
if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.querySelectorAll('*').forEach(el => { el.style.animation = 'none'; el.style.transition = 'none'; });
}

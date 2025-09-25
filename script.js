// Smooth active-link highlighting + mobile nav
const nav = document.querySelector('.site-nav');
const navToggle = document.querySelector('.nav-toggle');
const navList = document.getElementById('navList');

if (navToggle) {
  navToggle.addEventListener('click', () => {
    const expanded = navToggle.getAttribute('aria-expanded') === 'true' || false;
    navToggle.setAttribute('aria-expanded', String(!expanded));
    nav.setAttribute('aria-expanded', String(!expanded));
  });
}

const sections = [...document.querySelectorAll('main, section')];
const links = [...document.querySelectorAll('.site-nav a')];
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

// Reveal-on-scroll
const revealEls = document.querySelectorAll('.reveal');
const ro = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('in-view');
      ro.unobserve(e.target);
    }
  });
}, { threshold: 0.15 });
revealEls.forEach(el => ro.observe(el));

// Drawer toggles in timeline
document.querySelectorAll('.more').forEach(btn => {
  btn.addEventListener('click', () => {
    const target = document.getElementById(btn.dataset.target);
    if (!target) return;
    const open = target.style.display === 'block';
    target.style.display = open ? 'none' : 'block';
    btn.textContent = open ? 'See tasks' : 'Hide tasks';
  });
});

// Animated counters in hero
const counters = document.querySelectorAll('.stat-number');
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
counters.length && co.observe(counters[0]);

function animateNumber(el, end, duration = 1000) {
  const start = 0;
  const startTs = performance.now();
  function frame(ts) {
    const p = Math.min(1, (ts - startTs) / duration);
    const val = Math.floor(start + (end - start) * easeOutCubic(p));
    el.textContent = val;
    if (p < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
function easeOutCubic(t){ return 1 - Math.pow(1 - t, 3); }

// Progress demo
const progressBar = document.getElementById('progressBar');
document.querySelectorAll('[data-inc]').forEach(btn => {
  btn.addEventListener('click', () => {
    const inc = parseInt(btn.dataset.inc, 10);
    const current = parseInt(progressBar.style.width || '0', 10);
    const next = Math.max(0, Math.min(100, current + inc));
    progressBar.style.width = next + '%';
  });
});

// Theme toggle (simple light/dark accent flip)
const themeToggle = document.getElementById('themeToggle');
if (themeToggle) {
  const key = 'devops-theme';
  const preferred = localStorage.getItem(key) || 'dark';
  applyTheme(preferred);
  themeToggle.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    themeToggle.setAttribute('aria-pressed', String(next === 'light'));
    localStorage.setItem(key, next);
  });
}

function applyTheme(mode) {
  document.documentElement.dataset.theme = mode;
  if (mode === 'light') {
    document.documentElement.style.setProperty('--bg', '#0b0f14'); // keep deep bg for vibrance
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

// Respect reduced motion
if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.querySelectorAll('*').forEach(el => el.style.animation = 'none');
}

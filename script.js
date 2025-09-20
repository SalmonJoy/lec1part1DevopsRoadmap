/* script.js
   Added loader logic + existing roadmap logic
*/

document.addEventListener('DOMContentLoaded', () => {
  const loader = document.getElementById('loader');

  // Show loader only on first load
  const seen = localStorage.getItem('k8s-loader-seen');
  if (!seen) {
    setTimeout(() => {
      loader.setAttribute('aria-hidden', 'true');
      localStorage.setItem('k8s-loader-seen', '1');
    }, 5000); // 5s delay
  } else {
    loader.setAttribute('aria-hidden', 'true');
  }

  /* ---------------- Existing Roadmap Logic ---------------- */

  const timelineEl = document.getElementById('timeline');
  const resourceGrid = document.getElementById('resource-grid');
  const completedCountEl = document.getElementById('completed-count');
  const progressBar = document.getElementById('progress-bar');
  const progressPercentEl = document.getElementById('progress-percent');
  const modal = document.getElementById('milestone-modal');
  const modalTitle = document.getElementById('modal-title');
  const modalDesc = document.getElementById('modal-description');
  const modalRes = document.getElementById('modal-resources');
  const markCompleteBtn = document.getElementById('mark-complete');
  const modalCloseBtns = document.querySelectorAll('#modal-close, #modal-close-2');
  const resetBtn = document.getElementById('reset-btn');
  const themeToggle = document.getElementById('theme-toggle');
  const yearEl = document.getElementById('year');

  yearEl.textContent = new Date().getFullYear();

  // Milestones (unchanged, omitted for brevity — keep same as before)
  const milestones = [ /* ... same as previous script.js ... */ ];

  // load saved progress from localStorage
  const saved = JSON.parse(localStorage.getItem('k8s-roadmap-progress') || '{}');
  milestones.forEach(m => { m.complete = !!saved[m.id]; });

  function buildTimeline() {
    timelineEl.innerHTML = '';
    milestones.forEach((m, idx) => {
      const el = document.createElement('article');
      el.className = 'milestone';
      if (m.complete) el.classList.add('completed');
      el.setAttribute('tabindex', '0');
      el.setAttribute('role', 'button');
      el.setAttribute('data-id', m.id);
      el.innerHTML = `
        <div class="icon" style="background:${m.color}; color:white;">${idx+1}</div>
        <div class="content">
          <h4>${m.title}</h4>
          <p>${m.short}</p>
        </div>
        <div class="meta">
          <small>${m.complete ? 'Completed' : 'Not started'}</small>
        </div>
      `;
      el.addEventListener('click', () => openModal(m.id));
      el.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openModal(m.id); }
      });
      timelineEl.appendChild(el);
    });
    updateProgressUI();
  }

  function buildResourceGrid() {
    resourceGrid.innerHTML = '';
    const picks = milestones.flatMap(m => m.resources.map(r => ({...r, from: m.title}))).slice(0, 8);
    picks.forEach(r => {
      const card = document.createElement('a');
      card.className = 'resource-card';
      card.href = r.url;
      card.target = '_blank';
      card.rel = 'noopener noreferrer';
      card.innerHTML = `<strong>${r.title}</strong><div style="font-size:13px;color:var(--muted);margin-top:6px">${r.from}</div>`;
      resourceGrid.appendChild(card);
    });
  }

  function openModal(id) {
    const m = milestones.find(x => x.id === id);
    modalTitle.textContent = m.title;
    modalDesc.textContent = m.description;
    modalRes.innerHTML = '';
    m.resources.forEach(r => {
      const li = document.createElement('li');
      li.innerHTML = `<a href="${r.url}" target="_blank" rel="noopener" style="color:inherit">${r.title}</a>`;
      modalRes.appendChild(li);
    });
    markCompleteBtn.dataset.id = m.id;
    modal.setAttribute('aria-hidden', 'false');
  }

  function closeModal() { modal.setAttribute('aria-hidden', 'true'); }
  function markComplete(id) {
    const m = milestones.find(x => x.id === id);
    if (!m) return;
    m.complete = true;
    saveProgress();
    buildTimeline();
    closeModal();
    progressBar.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(1.02)' }, { transform: 'scaleX(1)' }], {
      duration: 600, easing: 'ease-out'
    });
  }
  function saveProgress() {
    const data = {};
    milestones.forEach(m => { if (m.complete) data[m.id] = true; });
    localStorage.setItem('k8s-roadmap-progress', JSON.stringify(data));
  }
  function resetProgress() {
    milestones.forEach(m => m.complete = false);
    saveProgress();
    buildTimeline();
  }
  function updateProgressUI() {
    const total = milestones.length;
    const completed = milestones.filter(m => m.complete).length;
    const percent = Math.round((completed / total) * 100);
    completedCountEl.textContent = completed;
    progressPercentEl.textContent = `${percent}%`;
    progressBar.style.width = `${percent}%`;
  }

  markCompleteBtn.addEventListener('click', () => markComplete(markCompleteBtn.dataset.id));
  modalCloseBtns.forEach(b => b.addEventListener('click', closeModal));
  resetBtn.addEventListener('click', () => { if (confirm('Reset roadmap progress?')) resetProgress(); });
  window.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') closeModal(); });

  themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('light');
    const isLight = document.body.classList.contains('light');
    themeToggle.textContent = isLight ? '🌞' : '🌙';
    localStorage.setItem('k8s-theme-light', isLight ? '1' : '0');
  });
  const pref = localStorage.getItem('k8s-theme-light');
  if (pref === '1') { document.body.classList.add('light'); themeToggle.textContent = '🌞'; }
  else { themeToggle.textContent = '🌙'; }

  buildTimeline();
  buildResourceGrid();
});

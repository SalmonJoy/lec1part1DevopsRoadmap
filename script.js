/* script.js
   Builds the roadmap, handles modal, progress, marking complete, theme toggle.
*/

document.addEventListener('DOMContentLoaded', () => {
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

  // Roadmap definition (order matters)
  const milestones = [
    {
      id: 'm1',
      title: 'Kubernetes Fundamentals',
      short: 'Pods, Services, Deployments, Namespaces',
      description: 'Understand core concepts: pods, labels, replica sets, deployments, services, configMaps, secrets, and namespaces. Practice with kubectl and the official docs.',
      resources: [
        { title: 'Kubernetes Official Concepts', url: 'https://kubernetes.io/docs/concepts/' },
        { title: 'kubectl Basics', url: 'https://kubernetes.io/docs/reference/kubectl/overview/' }
      ],
      color: 'linear-gradient(90deg,#ff9a76,#ff6fa6)'
    },
    {
      id: 'm2',
      title: 'Local Clusters & Hands-on Labs',
      short: 'kind, minikube, k3s, interactive labs',
      description: 'Create local clusters using kind, minikube or k3s. Build sample apps, deploy manifests, iterate quickly. Learn how to inspect resources and debug.\n\nProject: Deploy a sample microservices app.',
      resources: [
        { title: 'kind Quickstart', url: 'https://kind.sigs.k8s.io/' },
        { title: 'k3s — Lightweight K8s', url: 'https://k3s.io/' }
      ],
      color: 'linear-gradient(90deg,#7de3c4,#2d9cdb)'
    },
    {
      id: 'm3',
      title: 'CI/CD Integration',
      short: 'GitOps, GitHub Actions, ArgoCD, Tekton',
      description: 'Connect your repo to automated pipelines: build, test, containerize, and deploy. Explore GitOps patterns with ArgoCD and automated pipelines with Tekton or GitHub Actions.',
      resources: [
        { title: 'ArgoCD', url: 'https://argo-cd.readthedocs.io/' },
        { title: 'GitHub Actions for Kubernetes', url: 'https://docs.github.com/actions/deploying-to-your-cloud-provider/continuous-deployment-to-kubernetes' }
      ],
      color: 'linear-gradient(90deg,#ffd166,#ff7eb6)'
    },
    {
      id: 'm4',
      title: 'Networking & Service Mesh',
      short: 'CNI, Ingress, load balancing, Istio, Linkerd',
      description: 'Learn kube-proxy, CNI plugins, Ingress controllers and service meshes for traffic management, retries, and observability. Hands-on: install Istio/Linkerd and observe traffic flows.',
      resources: [
        { title: 'CNI Plugins', url: 'https://www.cni.dev/' },
        { title: 'Istio', url: 'https://istio.io/' }
      ],
      color: 'linear-gradient(90deg,#00b4d8,#7b2ff7)'
    },
    {
      id: 'm5',
      title: 'Storage & Stateful Workloads',
      short: 'PersistentVolumes, CSI, databases on K8s',
      description: 'Understand PV/PVC, StorageClasses, dynamic provisioning and CSI drivers. Deploy stateful apps with proper backups and disaster recovery strategies.',
      resources: [
        { title: 'Kubernetes Storage Concepts', url: 'https://kubernetes.io/docs/concepts/storage/' }
      ],
      color: 'linear-gradient(90deg,#a0e9ff,#7be2a1)'
    },
    {
      id: 'm6',
      title: 'Observability & Monitoring',
      short: 'Prometheus, Grafana, OpenTelemetry, logging',
      description: 'Set up Prometheus + Grafana, instrument apps with OpenTelemetry, centralize logs and alerts. Practice SLOs/SLIs and alerting strategies.',
      resources: [
        { title: 'Prometheus', url: 'https://prometheus.io/' },
        { title: 'OpenTelemetry', url: 'https://opentelemetry.io/' }
      ],
      color: 'linear-gradient(90deg,#ffd89b,#19547b)'
    },
    {
      id: 'm7',
      title: 'Security & Policies',
      short: 'RBAC, PSP/PSA, OPA, image signing',
      description: 'Implement RBAC, PodSecurityAdmission, network policies, and policy-as-code with OPA/Gatekeeper. Use image signing and vulnerability scanning in the pipeline.',
      resources: [
        { title: 'Kubernetes Security', url: 'https://kubernetes.io/docs/concepts/security/' },
        { title: 'OPA Gatekeeper', url: 'https://www.openpolicyagent.org/' }
      ],
      color: 'linear-gradient(90deg,#ff8a00,#e52e71)'
    },
    {
      id: 'm8',
      title: 'Cluster Ops & Scaling',
      short: 'Autoscaling, multi-cluster, disaster recovery',
      description: 'Operate clusters at scale: autoscaling (HPA/VPA/Cluster-Autoscaler), backups, upgrades, and multi-cluster strategies. Learn cost optimization and runbooks.',
      resources: [
        { title: 'Cluster Autoscaler', url: 'https://github.com/kubernetes/autoscaler' }
      ],
      color: 'linear-gradient(90deg,#7b2ff7,#00b4d8)'
    }
  ];

  // load saved progress from localStorage
  const saved = JSON.parse(localStorage.getItem('k8s-roadmap-progress') || '{}');
  milestones.forEach(m => {
    m.complete = !!saved[m.id];
  });

  // Build timeline items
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
      // click/focus handler to open the modal
      el.addEventListener('click', () => openModal(m.id));
      el.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openModal(m.id); }
      });
      timelineEl.appendChild(el);
    });

    updateProgressUI();
  }

  // Build resource grid (top picks)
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

  // Modal open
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

  // Close modal
  function closeModal() {
    modal.setAttribute('aria-hidden', 'true');
  }

  // Mark milestone complete
  function markComplete(id) {
    const m = milestones.find(x => x.id === id);
    if (!m) return;
    m.complete = true;
    saveProgress();
    buildTimeline();
    closeModal();
    // subtle celebratory animation: pulse progress bar
    progressBar.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(1.02)' }, { transform: 'scaleX(1)' }], {
      duration: 600,
      easing: 'ease-out'
    });
  }

  // Save progress
  function saveProgress() {
    const data = {};
    milestones.forEach(m => { if (m.complete) data[m.id] = true; });
    localStorage.setItem('k8s-roadmap-progress', JSON.stringify(data));
  }

  // Reset
  function resetProgress() {
    milestones.forEach(m => m.complete = false);
    saveProgress();
    buildTimeline();
  }

  // Update progress UI
  function updateProgressUI() {
    const total = milestones.length;
    const completed = milestones.filter(m => m.complete).length;
    const percent = Math.round((completed / total) * 100);
    completedCountEl.textContent = completed;
    progressPercentEl.textContent = `${percent}%`;
    progressBar.style.width = `${percent}%`;
  }

  // Event listeners
  markCompleteBtn.addEventListener('click', () => markComplete(markCompleteBtn.dataset.id));
  modalCloseBtns.forEach(b => b.addEventListener('click', closeModal));
  resetBtn.addEventListener('click', () => {
    if (confirm('Reset roadmap progress?')) resetProgress();
  });
  window.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') closeModal();
  });

  // Theme toggle
  themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('light');
    const isLight = document.body.classList.contains('light');
    themeToggle.textContent = isLight ? '🌞' : '🌙';
    // store preference
    localStorage.setItem('k8s-theme-light', isLight ? '1' : '0');
  });

  // Load theme preference
  const pref = localStorage.getItem('k8s-theme-light');
  if (pref === '1') {
    document.body.classList.add('light');
    themeToggle.textContent = '🌞';
  } else {
    themeToggle.textContent = '🌙';
  }

  // Initialize
  buildTimeline();
  buildResourceGrid();

  // slight entrance animation for hero illustration
  document.querySelectorAll('.illu-svg, .timeline .milestone').forEach((el, i) => {
    el.style.opacity = '0';
    setTimeout(() => {
      el.style.transition = 'opacity .6s ease, transform .6s ease';
      el.style.opacity = '1';
      el.style.transform = 'translateY(0)';
    }, 120 + i * 80);
  });

});

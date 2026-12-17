import { resolveResponsiveImage } from './adaptive.js';

let lastFocusedElement = null;
let listenersBound = false;

function getConfig() {
  return window.__PORTFOLIO_CONFIG__ || { formEndpoint: '', email: 'Shubhamtiwariinbox@gmail.com' };
}

function showToast(message) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = 'bg-[#141413] text-[#F5F2EB] px-5 py-3 rounded-full font-mono text-xs font-semibold shadow-2xl flex items-center gap-2.5 transform translate-y-4 opacity-0 transition-all duration-300 pointer-events-auto border border-white/15';
  toast.innerHTML = `<span class="text-[#E0532C]">●</span><span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => toast.classList.remove('translate-y-4', 'opacity-0'), 10);
  setTimeout(() => {
    toast.classList.add('translate-y-4', 'opacity-0');
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

function setFieldError(inputId, errId, msg) {
  const input = document.getElementById(inputId);
  const err = document.getElementById(errId);
  if (!input || !err) return;
  if (msg) {
    input.setAttribute('aria-invalid', 'true');
    input.classList.add('border-[#C03818]');
    err.textContent = msg;
    err.classList.remove('hidden');
  } else {
    input.removeAttribute('aria-invalid');
    input.classList.remove('border-[#C03818]');
    err.textContent = '';
    err.classList.add('hidden');
  }
}

function clearContactErrors() {
  setFieldError('contact-name', 'err-contact-name', '');
  setFieldError('contact-email', 'err-contact-email', '');
  setFieldError('contact-message', 'err-contact-message', '');
}

function setFormStatus(type, msg) {
  const statusEl = document.getElementById('contact-form-status');
  if (!statusEl) return;
  if (!msg) {
    statusEl.className = 'hidden p-3 rounded-xl text-xs font-medium';
    statusEl.textContent = '';
    return;
  }
  statusEl.textContent = msg;
  statusEl.className = type === 'error'
    ? 'p-3 rounded-xl text-xs font-semibold bg-[#C03818]/10 border border-[#C03818]/30 text-[#9B2910]'
    : 'p-3 rounded-xl text-xs font-semibold bg-emerald-500/10 border border-emerald-700/30 text-emerald-900';
}

function bindContactFieldListeners() {
  if (listenersBound) return;
  listenersBound = true;

  ['contact-name', 'contact-email', 'contact-message'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', () => setFieldError(id, `err-${id}`, ''));
    el.addEventListener('focus', () => {
      setTimeout(() => el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 250);
    });
  });

  const form = document.getElementById('contact-form');
  if (form) form.addEventListener('submit', submitContactForm);
}

export function openProjectModal(item) {
  if (!item || typeof item !== 'object') return;
  lastFocusedElement = document.activeElement;

  const category = item.subtitle || '';
  const title = item.title || 'PROJECT DETAILS';
  const catEl = document.getElementById('modal-project-category');
  const titleEl = document.getElementById('modal-project-title');
  if (catEl) {
    catEl.innerText = category;
    catEl.hidden = !category;
  }
  if (titleEl) titleEl.innerText = title;

  const imgSrc = resolveResponsiveImage(item, window.innerWidth < 768);
  const projectUrl = typeof item.link === 'string' ? item.link.trim() : '';

  let html = '';
  if (imgSrc) {
    html += `
      <div class="w-full aspect-[16/10] rounded-2xl overflow-hidden border border-[#DDD8CC] bg-[#EAE5D9] shadow-inner">
        <img src="${imgSrc}" alt="${item.alt || title}" width="1344" height="756" loading="lazy" decoding="async" class="w-full h-full object-cover object-center" onerror="this.style.opacity='0'" />
      </div>
    `;
  }
  if (item.description) {
    html += `<p class="text-neutral-700 leading-relaxed font-normal text-sm sm:text-base text-center max-w-xl mx-auto">${item.description}</p>`;
  }
  if (item.stats) {
    html += `
      <div class="bg-white p-4 rounded-2xl border border-[#DDD8CC] text-center">
        <p class="text-xs sm:text-sm text-[#141413] font-medium">${item.stats}</p>
      </div>
    `;
  }
  if (item.deliverables && item.deliverables.length) {
    html += `
      <div>
        <ul class="list-disc pl-5 space-y-1 text-xs sm:text-sm text-neutral-700 max-w-md mx-auto">
          ${item.deliverables.map((d) => `<li>${d}</li>`).join('')}
        </ul>
      </div>
    `;
  }
  if (item.tools && item.tools.length) {
    html += `
      <div>
        <div class="flex flex-wrap justify-center gap-2">
          ${item.tools.map((t) => `<span class="px-3 py-1 bg-white border border-[#DDD8CC] text-[#141413] font-mono text-[11px] font-semibold rounded-full">${t}</span>`).join('')}
        </div>
      </div>
    `;
  }

  if (projectUrl) {
    html += `
      <div class="pt-2 flex justify-center items-center">
        <a href="${projectUrl}" target="_blank" rel="noopener noreferrer" class="min-h-[44px] inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-[#141413] hover:bg-[#E0532C] text-white text-xs font-bold uppercase tracking-wider transition-all shadow-md">
          <span>View Project</span><span aria-hidden="true">↗</span>
        </a>
      </div>
    `;
  } else {
    html += `
      <div class="pt-2 flex justify-center items-center">
        <button type="button" disabled aria-disabled="true" title="Coming soon" class="min-h-[44px] inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full border border-[#C9C3B6] bg-white/70 text-[#57554F] font-mono text-xs font-bold uppercase tracking-wider opacity-70 cursor-not-allowed">
          Coming soon
        </button>
      </div>
    `;
  }

  const bodyEl = document.getElementById('modal-project-body');
  if (bodyEl) bodyEl.innerHTML = html;

  const modal = document.getElementById('project-modal');
  const card = document.getElementById('project-modal-card');
  if (!modal || !card) return;

  modal.classList.remove('pointer-events-none');
  void modal.offsetWidth;
  requestAnimationFrame(() => {
    modal.classList.remove('opacity-0');
    card.classList.remove('opacity-0', 'scale-[0.94]', 'translate-y-4');
    card.classList.add('opacity-100', 'scale-100', 'translate-y-0');
    document.getElementById('project-modal-close')?.focus();
  });
}

export function closeProjectModal() {
  const modal = document.getElementById('project-modal');
  const card = document.getElementById('project-modal-card');
  if (!modal || !card) return;

  window.flexCarouselInstance?.closeFocus?.();
  modal.classList.add('opacity-0');
  card.classList.remove('opacity-100', 'scale-100', 'translate-y-0');
  card.classList.add('opacity-0', 'scale-[0.94]', 'translate-y-4');
  setTimeout(() => {
    if (modal.classList.contains('opacity-0')) {
      modal.classList.add('pointer-events-none');
      if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
        lastFocusedElement.focus();
      }
    }
  }, 360);
}

export function openContactModal(serviceHint) {
  bindContactFieldListeners();
  lastFocusedElement = document.activeElement;
  clearContactErrors();
  setFormStatus('', '');

  const cfg = getConfig();
  const submitBtn = document.getElementById('contact-submit-btn');
  if (submitBtn) {
    const hasEndpoint = typeof cfg.formEndpoint === 'string' && cfg.formEndpoint.trim().length > 0;
    submitBtn.disabled = false;
    submitBtn.textContent = hasEndpoint ? 'SEND MESSAGE ↗' : 'OPEN EMAIL APP ↗';
  }

  if (serviceHint) {
    const select = document.getElementById('contact-service');
    if (select) {
      for (let i = 0; i < select.options.length; i++) {
        if (select.options[i].text.includes(serviceHint) || select.options[i].value.includes(serviceHint)) {
          select.selectedIndex = i;
          break;
        }
      }
    }
  }

  const modal = document.getElementById('contact-modal');
  const card = document.getElementById('contact-modal-card');
  if (!modal || !card) return;
  modal.classList.remove('opacity-0', 'pointer-events-none');
  card.classList.remove('scale-95');
  card.classList.add('scale-100');
  setTimeout(() => document.getElementById('contact-name')?.focus(), 80);
}

export function closeContactModal() {
  const modal = document.getElementById('contact-modal');
  const card = document.getElementById('contact-modal-card');
  if (!modal || !card) return;
  modal.classList.add('opacity-0', 'pointer-events-none');
  card.classList.remove('scale-100');
  card.classList.add('scale-95');
  if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
    lastFocusedElement.focus();
  }
}

export async function submitContactForm(e) {
  e.preventDefault();
  clearContactErrors();
  setFormStatus('', '');

  const name = document.getElementById('contact-name').value.trim();
  const senderEmail = document.getElementById('contact-email').value.trim();
  const service = document.getElementById('contact-service').value;
  const message = document.getElementById('contact-message').value.trim();
  const cfg = getConfig();

  let valid = true;
  if (name.length < 2) {
    setFieldError('contact-name', 'err-contact-name', 'Please enter your name (at least 2 characters).');
    valid = false;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail)) {
    setFieldError('contact-email', 'err-contact-email', 'Please enter a valid email address so Shubham can reply.');
    valid = false;
  }
  if (message.length < 10) {
    setFieldError('contact-message', 'err-contact-message', 'Please add a short message (at least 10 characters).');
    valid = false;
  }
  if (!valid) return;

  const endpoint = typeof cfg.formEndpoint === 'string' ? cfg.formEndpoint.trim() : '';
  const submitBtn = document.getElementById('contact-submit-btn');

  if (endpoint) {
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'SENDING...';
    }
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ name, email: senderEmail, scope: service, message })
      });
      if (!response.ok) throw new Error(`Request failed (${response.status})`);
      setFormStatus('success', `Thank you, ${name}! Your message has been sent.`);
      showToast('Message sent successfully!');
      document.getElementById('contact-form').reset();
    } catch (_) {
      setFormStatus('error', `Could not send via form endpoint right now. Please try Copy Email or email ${cfg.email}.`);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'SEND MESSAGE ↗';
      }
    }
    return;
  }

  const subject = encodeURIComponent(`[Portfolio Inquiry] ${service} — ${name}`);
  const body = encodeURIComponent(`Hi Shubham,\n\nName: ${name}\nEmail: ${senderEmail}\nScope: ${service}\n\n${message}`);
  window.location.href = `mailto:${cfg.email}?subject=${subject}&body=${body}`;

  setFormStatus('success', `Opening email app for ${name} — or copy ${cfg.email}.`);
  showToast(`Email draft opened for ${name}.`);
  document.getElementById('contact-form').reset();
}

export function copyContactEmail(triggerBtn) {
  const email = getConfig().email || 'Shubhamtiwariinbox@gmail.com';
  const fallbackCopy = () => {
    const ta = document.createElement('textarea');
    ta.value = email;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (_) {}
    document.body.removeChild(ta);
  };

  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(email).catch(fallbackCopy);
  } else {
    fallbackCopy();
  }

  if (triggerBtn && triggerBtn.tagName === 'BUTTON') {
    const orig = triggerBtn.textContent;
    triggerBtn.textContent = 'COPIED ✓';
    setTimeout(() => { triggerBtn.textContent = orig; }, 1800);
  }
  showToast(`Copied email: ${email}`);
}

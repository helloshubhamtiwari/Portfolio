import { applyLiteClass, isLiteMode, setLiteMode, onLiteModeChange, startFpsMonitor } from './adaptive.js';

(function initPortfolio() {
  const cfg = window.__PORTFOLIO_CONFIG__ || {};
  const PROJECTS = Array.isArray(cfg.projects) ? cfg.projects : [];

  // Apply adaptive Lite mode state immediately
  applyLiteClass(isLiteMode());
  startFpsMonitor();

  // Slim non-blocking progress bar (appears ONLY if page load exceeds 1s, auto-hides <= 4s)
  (function initSlimLoader() {
    const barWrap = document.getElementById('st-slim-loader');
    const barFill = document.getElementById('st-slim-loader-bar');
    if (!barWrap || !barFill || document.readyState === 'complete') {
      barWrap?.remove();
      return;
    }
    let finished = false;
    function hideLoader() {
      if (finished) return;
      finished = true;
      barFill.style.transform = 'scaleX(1)';
      setTimeout(() => {
        barWrap.classList.remove('is-visible');
        setTimeout(() => barWrap.remove(), 300);
      }, 150);
    }
    const showTimer = setTimeout(() => {
      if (!finished) {
        barWrap.classList.add('is-visible');
        barFill.style.transform = 'scaleX(0.65)';
      }
    }, 1000);
    const maxTimer = setTimeout(hideLoader, 4000);
    window.addEventListener('load', () => {
      clearTimeout(showTimer);
      clearTimeout(maxTimer);
      hideLoader();
    }, { once: true });
  })();

  // Copyright year
  const yearEl = document.getElementById('copyright-year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Graceful image error fallback across static <img> tags
  document.querySelectorAll('img').forEach((img) => {
    img.addEventListener('error', () => {
      img.style.opacity = '0';
    }, { once: true });
  });

  // Hero subtle mouse parallax (desktop fine pointer only, non-lite, paused offscreen/hidden)
  (function initHeroParallax() {
    const heroSection = document.getElementById('home');
    const titleLayer = document.getElementById('hero-title-parallax');
    const portraitLayer = document.getElementById('hero-portrait-parallax');
    if (!heroSection || !titleLayer || !portraitLayer) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (prefersReduced || !canHover) return;

    let targetX = 0, targetY = 0, currentX = 0, currentY = 0;
    let rafId = 0;
    let inView = true;

    function updateParallax() {
      rafId = 0;
      if (!inView || document.hidden || isLiteMode()) {
        titleLayer.style.transform = '';
        portraitLayer.style.transform = '';
        return;
      }
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;

      const scrollRatio = Math.min(Math.max(window.scrollY / (window.innerHeight || 800), 0), 1);
      titleLayer.style.transform = `translate3d(${(-currentX * 8).toFixed(2)}px, ${(scrollRatio * 36 - currentY * 5).toFixed(2)}px, 0)`;
      portraitLayer.style.transform = `translate3d(${(currentX * 11).toFixed(2)}px, ${(scrollRatio * -16 + currentY * 7).toFixed(2)}px, 0)`;

      if (Math.abs(targetX - currentX) > 0.002 || Math.abs(targetY - currentY) > 0.002) {
        rafId = requestAnimationFrame(updateParallax);
      }
    }

    function schedule() {
      if (!rafId && inView && !document.hidden && !isLiteMode()) {
        rafId = requestAnimationFrame(updateParallax);
      }
    }

    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (!inView && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    });
    io.observe(heroSection);

    heroSection.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || isLiteMode()) return;
      const rect = heroSection.getBoundingClientRect();
      targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      targetY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      schedule();
    }, { passive: true });

    heroSection.addEventListener('pointerleave', () => {
      targetX = 0;
      targetY = 0;
      schedule();
    }, { passive: true });

    window.addEventListener('scroll', schedule, { passive: true });
    onLiteModeChange((lite) => {
      if (lite) {
        titleLayer.style.transform = '';
        portraitLayer.style.transform = '';
      }
    });
  })();

  // Lazy-loaded Modals Controller
  let modalsPromise = null;
  function loadModals() {
    if (!modalsPromise) {
      modalsPromise = import('./modals.js').catch((err) => {
        modalsPromise = null;
        throw err;
      });
    }
    return modalsPromise;
  }

  window.openProjectModal = (item) => loadModals().then((m) => m.openProjectModal(item)).catch(() => {});
  window.closeProjectModal = () => loadModals().then((m) => m.closeProjectModal()).catch(() => {});
  window.openContactModal = (hint) => loadModals().then((m) => m.openContactModal(hint)).catch(() => {});
  window.closeContactModal = () => loadModals().then((m) => m.closeContactModal()).catch(() => {});
  window.bookSpecificService = (name) => loadModals().then((m) => m.openContactModal(name)).catch(() => {});
  window.copyContactEmail = (btn) => loadModals().then((m) => m.copyContactEmail(btn)).catch(() => {});

  // Mobile Menu Drawer
  window.toggleMobileMenu = function toggleMobileMenu() {
    const drawer = document.getElementById('mobile-drawer');
    const content = document.getElementById('mobile-drawer-content');
    const menuBtn = document.getElementById('mobile-menu-btn');
    if (!drawer || !content) return;
    const isOpen = !drawer.classList.contains('pointer-events-none');

    if (isOpen) {
      drawer.classList.add('opacity-0', 'pointer-events-none');
      content.classList.add('translate-x-full');
      if (menuBtn) {
        menuBtn.setAttribute('aria-expanded', 'false');
        menuBtn.focus();
      }
    } else {
      drawer.classList.remove('opacity-0', 'pointer-events-none');
      content.classList.remove('translate-x-full');
      if (menuBtn) menuBtn.setAttribute('aria-expanded', 'true');
      setTimeout(() => document.getElementById('mobile-menu-close')?.focus(), 80);
    }
  };

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const projectModal = document.getElementById('project-modal');
    if (projectModal && !projectModal.classList.contains('pointer-events-none')) {
      window.closeProjectModal();
    }
    const contactModal = document.getElementById('contact-modal');
    if (contactModal && !contactModal.classList.contains('pointer-events-none')) {
      window.closeContactModal();
    }
    const drawer = document.getElementById('mobile-drawer');
    if (drawer && !drawer.classList.contains('pointer-events-none')) {
      window.toggleMobileMenu();
    }
  });

  // 4-Pillar UI/UX Principles Tab Switcher (works over static SSR panels!)
  window.switchUxPillar = function switchUxPillar(pillarIdx) {
    for (let i = 0; i < 4; i++) {
      const tab = document.getElementById(`ux-tab-${i}`);
      const panel = document.getElementById(`ux-panel-${i}`);
      const active = i === pillarIdx;
      if (tab) {
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
        tab.className = active
          ? 'min-h-[44px] px-4 py-2 rounded-full bg-[#141413] text-white font-mono text-xs font-semibold transition-colors'
          : 'min-h-[44px] px-4 py-2 rounded-full border border-[#DDD8CC] bg-[#F5F2EB] text-[#141413] hover:border-[#141413] font-mono text-xs font-semibold transition-colors';
      }
      if (panel) {
        panel.hidden = !active;
      }
    }
  };

  // Capabilities Accordion
  window.toggleService = function toggleService(index) {
    const items = document.querySelectorAll('.accordion-item');
    items.forEach((item, i) => {
      const btn = item.querySelector('button[aria-expanded]');
      const title = item.querySelector('.item-title');
      const icon = item.querySelector('.item-icon');
      const iconSvg = icon?.querySelector('svg');
      const currentlyActive = item.classList.contains('active');
      const shouldOpen = i === index ? !currentlyActive : false;

      if (shouldOpen) {
        item.classList.add('active', 'bg-[#141413]', 'text-[#F5F2EB]', 'shadow-xl');
        item.classList.remove('bg-white', 'text-[#141413]', 'border-[#DDD8CC]');
        if (btn) btn.setAttribute('aria-expanded', 'true');
        if (title) title.className = 'item-title text-xs sm:text-sm font-bold tracking-widest uppercase text-white text-left';
        if (icon) icon.className = 'item-icon w-9 h-9 rounded-full border border-neutral-700 flex items-center justify-center transition-transform rotate-180 shrink-0';
        if (iconSvg) iconSvg.className = 'w-4 h-4 text-white';
      } else {
        item.classList.remove('active', 'bg-[#141413]', 'text-[#F5F2EB]', 'shadow-xl');
        item.classList.add('bg-white', 'text-[#141413]', 'border-[#DDD8CC]');
        if (btn) btn.setAttribute('aria-expanded', 'false');
        if (title) title.className = 'item-title text-xs sm:text-sm font-bold tracking-widest uppercase text-[#141413] text-left';
        if (icon) icon.className = 'item-icon w-9 h-9 rounded-full border border-[#DDD8CC] flex items-center justify-center transition-transform rotate-0 shrink-0';
        if (iconSvg) iconSvg.className = 'w-4 h-4 text-[#141413]';
      }
    });
  };

  window.selectService = function selectService(index) {
    const item = document.getElementById(`service-${index}`);
    if (item && !item.classList.contains('active')) {
      window.toggleService(index);
    }
  };

  // Helper to update "INSPECT CASE STUDY" & "OPEN SELECTED PROJECT" buttons
  function renderProjectActionButton(slotId, item, activeLabel, styleType) {
    const slot = document.getElementById(slotId);
    if (!slot) return;
    const url = item && typeof item.link === 'string' ? item.link.trim() : '';

    const baseEnabled = styleType === 'primary'
      ? 'min-h-[44px] px-5 py-2.5 rounded-full bg-[#141413] hover:bg-[#E0532C] text-white font-mono text-xs font-semibold uppercase tracking-wider transition-colors inline-flex items-center gap-2'
      : 'min-h-[44px] px-5 py-2.5 rounded-full border border-[#141413] hover:bg-[#141413] hover:text-white text-[#141413] font-mono text-xs font-semibold uppercase tracking-wider transition-colors inline-flex items-center gap-2';

    const baseDisabled = 'min-h-[44px] px-5 py-2.5 rounded-full border border-[#C9C3B6] bg-white/70 text-[#57554F] font-mono text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 opacity-65 cursor-not-allowed';

    if (url) {
      slot.innerHTML = `<a href="${url}" target="_blank" rel="noopener noreferrer" class="${baseEnabled}"><span>${activeLabel}</span><span aria-hidden="true">↗</span></a>`;
    } else {
      slot.innerHTML = `<button type="button" disabled aria-disabled="true" title="Coming soon" class="${baseDisabled}"><span>Coming soon</span></button>`;
    }
  }

  function renderDots(containerId, count, activeIndex, onPick, labelPrefix) {
    const wrap = document.getElementById(containerId);
    if (!wrap) return;
    wrap.innerHTML = '';
    for (let i = 0; i < count; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.role = 'tab';
      btn.setAttribute('aria-selected', i === activeIndex ? 'true' : 'false');
      btn.setAttribute('aria-label', `${labelPrefix} ${i + 1}`);
      btn.className = 'w-11 h-11 flex items-center justify-center rounded-full';
      const dot = document.createElement('span');
      dot.className = i === activeIndex
        ? 'block h-2 w-6 rounded-full bg-[#E0532C] transition-all'
        : 'block h-2 w-2 rounded-full bg-[#C9C3B6] transition-all';
      btn.appendChild(dot);
      btn.addEventListener('click', () => onPick(i));
      wrap.appendChild(btn);
    }
  }

  // Lightweight 2D controller for Featured Work (used in Lite mode or if WebGL unavailable)
  function initLiteFlexSlider() {
    const container = document.getElementById('flex-carousel-container');
    const track = container?.querySelector('[data-ssr-track]');
    if (!container || !track) return null;

    let activeIdx = 0;
    const cards = Array.from(track.querySelectorAll('article'));

    function sync(idx) {
      activeIdx = Math.min(Math.max(idx, 0), PROJECTS.length - 1);
      const item = PROJECTS[activeIdx];
      const titleEl = document.getElementById('flex-active-title');
      if (titleEl && item) titleEl.textContent = item.title;
      renderDots('flex-dots', PROJECTS.length, activeIdx, goTo, 'Featured project');
      renderProjectActionButton('flex-inspect-slot', item, 'INSPECT CASE STUDY', 'primary');
    }

    function goTo(idx) {
      const clamped = Math.min(Math.max(idx, 0), cards.length - 1);
      const card = cards[clamped];
      if (card) {
        const left = card.offsetLeft - (track.clientWidth - card.clientWidth) / 2;
        track.scrollTo({ left: Math.max(0, left), behavior: isLiteMode() ? 'auto' : 'smooth' });
      }
      sync(clamped);
    }

    cards.forEach((c, idx) => {
      c.onclick = () => window.openProjectModal(PROJECTS[idx]);
    });

    const prevBtn = document.getElementById('flex-prev-btn');
    const nextBtn = document.getElementById('flex-next-btn');
    const onPrev = () => goTo(activeIdx - 1);
    const onNext = () => goTo(activeIdx + 1);
    prevBtn?.addEventListener('click', onPrev);
    nextBtn?.addEventListener('click', onNext);
    sync(0);

    return {
      destroy: () => {
        prevBtn?.removeEventListener('click', onPrev);
        nextBtn?.removeEventListener('click', onNext);
      }
    };
  }

  // Click delegation on SSR archive cards before/during Lite mode
  document.querySelectorAll('[data-project-index]').forEach((el) => {
    el.addEventListener('click', () => {
      const idx = Number(el.getAttribute('data-project-index'));
      if (PROJECTS[idx]) window.openProjectModal(PROJECTS[idx]);
    });
  });

  // Navbar active state + footer reveal observer
  (function initObservers() {
    const sections = document.querySelectorAll('#home, #about, #experience, #projects, #services');
    const navLinks = {
      home: document.getElementById('nav-home'),
      about: document.getElementById('nav-about'),
      experience: document.getElementById('nav-experience'),
      projects: document.getElementById('nav-projects'),
      services: document.getElementById('nav-services')
    };

    const navObs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.getAttribute('id');
        Object.keys(navLinks).forEach((k) => {
          if (!navLinks[k]) return;
          if (k === id) navLinks[k].classList.add('text-[#141413]', 'underline', 'decoration-[#E0532C]', 'decoration-2', 'underline-offset-8');
          else navLinks[k].classList.remove('text-[#141413]', 'underline', 'decoration-[#E0532C]', 'decoration-2', 'underline-offset-8');
        });
      });
    }, { rootMargin: '-20% 0px -60% 0px' });
    sections.forEach((s) => navObs.observe(s));

    const footer = document.getElementById('contact');
    if (footer) {
      const footerObs = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) footer.classList.add('footer-section-active');
          else footer.classList.remove('footer-section-active');
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
      footerObs.observe(footer);
    }
  })();

  // Lazy-loaded heavy sections (IntersectionObserver + Lite Mode sync)
  let aboutCtrl = null;
  let expCtrl = null;
  let flexCtrl = null;
  let flexLiteCtrl = null;
  let wheelCtrl = null;

  function observeOnceNear(el, rootMargin, loaderFn) {
    if (!el) return;
    let loaded = false;
    const run = () => {
      if (loaded) return;
      loaded = true;
      io.disconnect();
      loaderFn();
    };
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) run();
    }, { rootMargin });
    io.observe(el);
    return run;
  }

  // 1. About ScrollExpandMedia
  const aboutEl = document.getElementById('about');
  const mountAbout = async () => {
    if (isLiteMode()) return;
    try {
      const { initScrollExpandMedia } = await import('./scroll-expand-media.js');
      aboutCtrl = initScrollExpandMedia();
    } catch (_) {}
  };
  observeOnceNear(aboutEl, '350px 0px', mountAbout);

  // 2. Experience Section (Timeline)
  const expEl = document.getElementById('experience');
  const mountExperience = async () => {
    try {
      const { initExperienceSection } = await import('./experience-section.js');
      expCtrl = initExperienceSection();
    } catch (_) {}
  };
  observeOnceNear(expEl, '350px 0px', mountExperience);

  // 3. Featured Work (FlexCarousel WebGL or Lite 2D Cards)
  const projectsEl = document.getElementById('projects');
  function syncFlexUI(index, item, instance) {
    const total = PROJECTS.length;
    const idx = Math.min(Math.max(index ?? 0, 0), total - 1);
    const activeItem = item || PROJECTS[idx];
    const titleEl = document.getElementById('flex-active-title');
    if (titleEl && activeItem) titleEl.textContent = activeItem.title;
    renderDots('flex-dots', total, idx, (t) => instance?.goTo(t), 'Featured project');
    renderProjectActionButton('flex-inspect-slot', activeItem, 'INSPECT CASE STUDY', 'primary');
  }

  let flexPrevBtnHandler = null;
  let flexNextBtnHandler = null;
  let flexKeyHandler = null;

  async function mountProjects() {
    const container = document.getElementById('flex-carousel-container');
    if (!container) return;

    if (isLiteMode()) {
      flexCtrl?.destroy?.();
      flexCtrl = null;
      window.flexCarouselInstance = null;
      if (!flexLiteCtrl) flexLiteCtrl = initLiteFlexSlider();
      return;
    }

    flexLiteCtrl?.destroy?.();
    flexLiteCtrl = null;

    if (flexCtrl) return;
    try {
      const { initFlexCarousel } = await import('./flex-carousel.js');
      let inst = null;
      inst = initFlexCarousel(container, {
        items: PROJECTS,
        preset: 'liquid',
        intro: 'rise',
        cardHeight: 0.5,
        gap: 12,
        squeeze: 0.2,
        focusOnClick: true,
        captions: true,
        onChange: (index, item) => syncFlexUI(index, item, inst),
        onSelect: (index, item) => window.openProjectModal(item)
      });
      if (!inst) {
        flexLiteCtrl = initLiteFlexSlider();
        return;
      }
      flexCtrl = inst;
      window.flexCarouselInstance = inst;
      syncFlexUI(0, PROJECTS[0], inst);

      const prevBtn = document.getElementById('flex-prev-btn');
      const nextBtn = document.getElementById('flex-next-btn');
      const wrap = document.getElementById('projects-content');
      if (flexPrevBtnHandler) prevBtn?.removeEventListener('click', flexPrevBtnHandler);
      if (flexNextBtnHandler) nextBtn?.removeEventListener('click', flexNextBtnHandler);
      if (flexKeyHandler) wrap?.removeEventListener('keydown', flexKeyHandler);

      flexPrevBtnHandler = () => inst?.prev();
      flexNextBtnHandler = () => inst?.next();
      flexKeyHandler = (e) => {
        if (e.target === container) return;
        if (e.key === 'ArrowRight') { e.preventDefault(); inst?.next(); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); inst?.prev(); }
      };
      prevBtn?.addEventListener('click', flexPrevBtnHandler);
      nextBtn?.addEventListener('click', flexNextBtnHandler);
      wrap?.addEventListener('keydown', flexKeyHandler);
    } catch (_) {
      flexLiteCtrl = initLiteFlexSlider();
    }
  }
  const triggerProjects = observeOnceNear(projectsEl, '350px 0px', mountProjects);
  renderDots('flex-dots', PROJECTS.length, 0, (idx) => flexCtrl?.goTo(idx), 'Featured project');
  renderProjectActionButton('flex-inspect-slot', PROJECTS[0], 'INSPECT CASE STUDY', 'primary');

  // 4. Design & UI Archive (WorksWheel 3D Drum or 2D Cards)
  const archiveEl = document.getElementById('landing-pages');
  function syncWheelUI(index, item, inst) {
    const total = PROJECTS.length;
    const idx = Math.min(Math.max(index ?? 0, 0), total - 1);
    const activeItem = item || PROJECTS[idx];
    renderDots('works-wheel-dots', total, idx, (t) => inst?.goTo(t), 'Archive project');
    renderProjectActionButton('works-wheel-inspect-slot', activeItem, 'OPEN SELECTED PROJECT', 'secondary');
  }

  let wheelMounted = false;
  async function mountArchive() {
    if (wheelMounted) return;
    wheelMounted = true;
    const container = document.getElementById('works-wheel-container');
    if (!container) return;
    try {
      const { initWorksWheel } = await import('./works-wheel.js');
      let inst = null;
      inst = initWorksWheel(container, {
        items: PROJECTS,
        label: 'Design & UI Archive',
        onChange: (index, item) => syncWheelUI(index, item, inst),
        onSelect: (index, item) => window.openProjectModal(item)
      });
      wheelCtrl = inst;
      window.worksWheelInstance = inst;
      syncWheelUI(0, PROJECTS[0], inst);
      document.getElementById('works-wheel-prev-btn')?.addEventListener('click', () => inst?.prev());
      document.getElementById('works-wheel-next-btn')?.addEventListener('click', () => inst?.next());
    } catch (_) {}
  }
  const triggerArchive = observeOnceNear(archiveEl, '350px 0px', mountArchive);
  renderDots('works-wheel-dots', PROJECTS.length, 0, (idx) => wheelCtrl?.goTo(idx), 'Archive project');
  renderProjectActionButton('works-wheel-inspect-slot', PROJECTS[0], 'OPEN SELECTED PROJECT', 'secondary');

  // If user jumps via nav links before scrolling, ensure section mounts smoothly
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', () => {
      const hash = link.getAttribute('href');
      if (hash === '#projects') triggerProjects?.();
      else if (hash === '#landing-pages') triggerArchive?.();
    });
  });

  // React to live Lite Mode toggles (from footer button or FPS fallback)
  onLiteModeChange(async (lite) => {
    if (aboutCtrl) aboutCtrl.syncMode();
    else if (!lite) mountAbout();

    expCtrl?.syncMode();

    if (flexCtrl || flexLiteCtrl) {
      await mountProjects();
    }

    wheelCtrl?.syncMode();
  });

  // Footer Lite Mode toggle button
  const liteToggle = document.getElementById('lite-mode-toggle');
  if (liteToggle) {
    liteToggle.addEventListener('click', () => {
      setLiteMode(!isLiteMode(), true);
    });
  }

  // Register Service Worker after page load without blocking first paint
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      const registerSw = () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      };
      if ('requestIdleCallback' in window) {
        requestIdleCallback(registerSw, { timeout: 2500 });
      } else {
        setTimeout(registerSw, 1200);
      }
    }, { once: true });
  }
})();

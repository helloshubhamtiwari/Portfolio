/**
 * ExperienceSection — "Where I've Been"
 * Desktop (>= 768px): Sticky Horizontal Spatial Canvas controlled by Vertical Scroll
 * Mobile (< 768px): Non-pinned Swipeable Timeline Cards with Dots & Prev/Next Buttons
 */

export async function initExperienceSection() {
  const section = document.getElementById('experience');
  if (!section) return;

  const viewport = document.getElementById('exp-sticky-viewport');
  const stage = document.getElementById('exp-horizontal-stage');
  if (!stage || !viewport) return;

  const panels = Array.from(stage.querySelectorAll('.exp-panel'));
  const tickerTop = document.getElementById('exp-ticker-top');
  const tickerBottom = document.getElementById('exp-ticker-bottom');
  const hudProgress = document.getElementById('exp-hud-progress');
  const hudPhase = document.getElementById('exp-hud-phase');
  const dateBgs = document.querySelectorAll('.exp-date-bg');
  const jumpButtons = document.querySelectorAll('.exp-jump-btn');
  const mobilePrevBtn = document.getElementById('exp-mobile-prev');
  const mobileNextBtn = document.getElementById('exp-mobile-next');
  const mobileDots = document.querySelectorAll('.exp-mobile-dot');

  const phaseLabels = [
    '01 / UI/UX DESIGNER & FRONTEND DEVELOPER',
    '02 / BCA, SPECIALIZATION IN UI/UX DESIGN',
    '03 / SHIPFINEX DUBAI'
  ];

  let prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Resolve StringTune runtime cleanly without cursor hijacking on touch
  let StringTuneClass = null;
  let StringProgress = null;
  let StringProgressPart = null;
  let StringParallax = null;
  let StringMagnetic = null;

  try {
    const mod = await import('./assets/string-tune.mjs');
    StringTuneClass = mod.StringTune || mod.default;
    StringProgress = mod.StringProgress;
    StringProgressPart = mod.StringProgressPart;
    StringParallax = mod.StringParallax;
    StringMagnetic = mod.StringMagnetic;
  } catch (err) {
    const ST = window.StringTune?.StringTune || window.StringTune;
    if (ST) {
      StringTuneClass = ST;
      StringProgress = window.StringTune.StringProgress || ST.StringProgress;
      StringProgressPart = window.StringTune.StringProgressPart || ST.StringProgressPart;
      StringParallax = window.StringTune.StringParallax || ST.StringParallax;
      StringMagnetic = window.StringTune.StringMagnetic || ST.StringMagnetic;
    }
  }

  let stringTune = null;
  if (StringTuneClass && !prefersReducedMotion) {
    stringTune = typeof StringTuneClass.getInstance === 'function'
      ? StringTuneClass.getInstance()
      : StringTuneClass;

    stringTune.scrollDesktopMode = 'default';
    stringTune.scrollMobileMode = 'default';

    if (StringProgress) stringTune.use(StringProgress);
    if (StringProgressPart) stringTune.use(StringProgressPart);
    if (StringParallax) stringTune.use(StringParallax);
    if (canHover && StringMagnetic) stringTune.use(StringMagnetic);

    try {
      stringTune.start(60);
    } catch (_) {}

    stringTune.scrollDesktopMode = 'default';
    stringTune.scrollMobileMode = 'default';
  }

  let isMobile = window.innerWidth < 768;
  let activeSlide = 0;
  const maxSlide = Math.max(panels.length - 1, 0);

  // Desktop physics state
  let currentTranslateX = 0;
  let targetTranslateX = 0;
  let currentProgress = 0;
  let targetProgress = 0;
  let isTicking = false;

  function getDimensions() {
    const totalDist = Math.max(0, section.offsetHeight - window.innerHeight);
    const stageWidth = stage.scrollWidth;
    const maxTranslate = Math.max(0, stageWidth - window.innerWidth);
    return { totalDist, maxTranslate };
  }

  let { totalDist, maxTranslate } = getDimensions();

  function updateMobileUI(slideIndex, dragOffsetPx = 0) {
    activeSlide = Math.min(Math.max(slideIndex, 0), maxSlide);
    const pct = maxSlide > 0 ? ((activeSlide + 1) / panels.length) * 100 : 100;

    stage.style.transition = (dragOffsetPx !== 0 || prefersReducedMotion)
      ? 'none'
      : 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)';
    const w = viewport.clientWidth || window.innerWidth;
    const tx = -(activeSlide * w) + dragOffsetPx;
    stage.style.transform = `translate3d(${tx.toFixed(1)}px, 0, 0)`;

    if (hudProgress) hudProgress.style.width = `${pct.toFixed(1)}%`;
    if (hudPhase) hudPhase.textContent = phaseLabels[activeSlide] || phaseLabels[0];

    mobileDots.forEach((dot, idx) => {
      const inner = dot.querySelector('span');
      dot.setAttribute('aria-selected', idx === activeSlide ? 'true' : 'false');
      if (inner) {
        inner.className = idx === activeSlide
          ? 'block h-2 w-6 rounded-full bg-[#E0532C] transition-all'
          : 'block h-2 w-2 rounded-full bg-white/30 transition-all';
      }
    });

    jumpButtons.forEach((btn, idx) => {
      const btnSlide = Number(btn.getAttribute('data-slide-index') ?? (idx + 1));
      const isCurrent = btnSlide === activeSlide;
      if (isCurrent) {
        btn.classList.add('text-white', 'bg-white/20', 'border-white/40');
        btn.classList.remove('text-neutral-400', 'border-white/10');
      } else {
        btn.classList.remove('text-white', 'bg-white/20', 'border-white/40');
        btn.classList.add('text-neutral-400', 'border-white/10');
      }
    });

    if (mobilePrevBtn) {
      mobilePrevBtn.disabled = activeSlide === 0;
      mobilePrevBtn.classList.toggle('opacity-40', activeSlide === 0);
    }
    if (mobileNextBtn) {
      mobileNextBtn.disabled = activeSlide === maxSlide;
      mobileNextBtn.classList.toggle('opacity-40', activeSlide === maxSlide);
    }
  }

  function applyLayoutMode() {
    isMobile = window.innerWidth < 768;

    if (prefersReducedMotion && !isMobile) {
      section.style.height = 'auto';
      viewport.style.position = 'relative';
      viewport.style.height = 'auto';
      stage.style.transition = 'none';
      stage.style.transform = 'none';
      stage.style.width = '100%';
      stage.style.flexDirection = 'column';
      panels.forEach((p) => { p.style.width = '100%'; });
      if (hudProgress) hudProgress.style.width = '100%';
      return;
    }

    if (isMobile) {
      // Mobile: no pinned scroll-jacking, horizontal swipeable card deck
      section.style.height = 'auto';
      viewport.style.position = 'relative';
      viewport.style.height = 'auto';
      stage.style.flexDirection = 'row';
      stage.style.width = `${panels.length * 100}%`;
      const vw = viewport.clientWidth || window.innerWidth;
      panels.forEach((p) => { p.style.width = `${vw}px`; });
      dateBgs.forEach((d) => { d.style.transform = 'none'; });
      if (tickerTop) tickerTop.style.transform = 'none';
      if (tickerBottom) tickerBottom.style.transform = 'none';
      updateMobileUI(activeSlide);
    } else {
      // Desktop: restore sticky horizontal scroll canvas
      section.style.height = '280svh';
      viewport.style.position = '';
      viewport.style.height = '';
      stage.style.transition = 'none';
      stage.style.flexDirection = 'row';
      stage.style.width = '290vw';
      panels.forEach((p) => { p.style.width = ''; });
      ({ totalDist, maxTranslate } = getDimensions());
      onScroll();
    }
  }

  function renderFrame() {
    isTicking = false;
    if (isMobile || prefersReducedMotion) return;

    currentProgress += (targetProgress - currentProgress) * 0.09;
    currentTranslateX += (targetTranslateX - currentTranslateX) * 0.09;

    stage.style.transform = `translate3d(${currentTranslateX.toFixed(2)}px, 0, 0)`;

    dateBgs.forEach((dateEl) => {
      const factor = parseFloat(dateEl.getAttribute('data-parallax-factor') || '0.15');
      const dateOffset = -currentTranslateX * factor;
      dateEl.style.transform = `translate3d(${dateOffset.toFixed(2)}px, 0, 0)`;
    });

    if (tickerTop) {
      tickerTop.style.transform = `translate3d(${(currentTranslateX * 0.35).toFixed(2)}px, 0, 0)`;
    }
    if (tickerBottom) {
      tickerBottom.style.transform = `translate3d(${(-currentTranslateX * 0.25).toFixed(2)}px, 0, 0)`;
    }

    if (hudProgress) {
      hudProgress.style.width = `${(currentProgress * 100).toFixed(1)}%`;
    }

    if (hudPhase) {
      if (currentProgress < 0.30) {
        hudPhase.textContent = phaseLabels[0];
      } else if (currentProgress < 0.65) {
        hudPhase.textContent = phaseLabels[1];
      } else {
        hudPhase.textContent = phaseLabels[2];
      }
    }

    jumpButtons.forEach((btn) => {
      const btnTarget = parseFloat(btn.getAttribute('data-target-progress') || '0');
      const isCurrent = Math.abs(currentProgress - btnTarget) < 0.20;
      if (isCurrent) {
        btn.classList.add('text-white', 'bg-white/20', 'border-white/40');
        btn.classList.remove('text-neutral-400', 'border-white/10');
      } else {
        btn.classList.remove('text-white', 'bg-white/20', 'border-white/40');
        btn.classList.add('text-neutral-400', 'border-white/10');
      }
    });

    if (Math.abs(targetTranslateX - currentTranslateX) > 0.1 || Math.abs(targetProgress - currentProgress) > 0.001) {
      requestAnimationFrame(renderFrame);
      isTicking = true;
    }
  }

  function onScroll() {
    if (isMobile || prefersReducedMotion) return;
    const rect = section.getBoundingClientRect();
    const scrolled = -rect.top;
    if (totalDist <= 0) return;

    const rawProgress = scrolled / totalDist;
    targetProgress = Math.min(Math.max(rawProgress, 0), 1);
    targetTranslateX = -targetProgress * maxTranslate;

    if (!isTicking) {
      isTicking = true;
      requestAnimationFrame(renderFrame);
    }
  }

  // Pointer Events swipe for mobile cards (touch-action: pan-y + 40px threshold)
  const SWIPE_THRESHOLD = 40;
  let pDown = false;
  let pId = -1;
  let startX = 0;
  let startY = 0;
  let swiping = false;

  stage.style.touchAction = 'pan-y';

  stage.addEventListener('pointerdown', (e) => {
    if (!isMobile || (e.button !== undefined && e.button > 0)) return;
    pDown = true;
    pId = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    swiping = false;
  });

  stage.addEventListener('pointermove', (e) => {
    if (!isMobile || !pDown || e.pointerId !== pId) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    if (!swiping) {
      if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) {
        pDown = false;
        return;
      }
      if (Math.abs(dx) > 10) {
        swiping = true;
      }
    }

    if (swiping) {
      updateMobileUI(activeSlide, dx * 0.45);
    }
  });

  function endSwipe(e) {
    if (!isMobile || !pDown || e.pointerId !== pId) return;
    pDown = false;
    const dx = e.clientX - startX;
    if (swiping && Math.abs(dx) >= SWIPE_THRESHOLD) {
      updateMobileUI(dx < 0 ? activeSlide + 1 : activeSlide - 1, 0);
    } else {
      updateMobileUI(activeSlide, 0);
    }
    swiping = false;
  }

  stage.addEventListener('pointerup', endSwipe);
  stage.addEventListener('pointercancel', endSwipe);

  mobilePrevBtn?.addEventListener('click', () => updateMobileUI(activeSlide - 1));
  mobileNextBtn?.addEventListener('click', () => updateMobileUI(activeSlide + 1));
  mobileDots.forEach((dot, idx) => {
    dot.addEventListener('click', () => updateMobileUI(idx));
  });

  jumpButtons.forEach((btn, idx) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      if (isMobile) {
        const slideIdx = Number(btn.getAttribute('data-slide-index') ?? (idx + 1));
        updateMobileUI(slideIdx);
        return;
      }
      const p = parseFloat(btn.getAttribute('data-target-progress') || '0');
      const sectionTop = section.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({
        top: sectionTop + p * totalDist,
        behavior: prefersReducedMotion ? 'auto' : 'smooth'
      });
    });
  });

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', applyLayoutMode, { passive: true });
  reducedMq.addEventListener?.('change', (e) => {
    prefersReducedMotion = e.matches;
    applyLayoutMode();
  });

  if (stringTune) {
    stringTune.on('scroll', onScroll);
  }

  applyLayoutMode();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initExperienceSection);
} else {
  initExperienceSection();
}

import { isLiteMode } from './adaptive.js';

export function initExperienceSection() {
  const section = document.getElementById('experience');
  if (!section) return null;

  const viewport = document.getElementById('exp-sticky-viewport');
  const stage = document.getElementById('exp-horizontal-stage');
  if (!stage || !viewport) return null;

  const panels = Array.from(stage.querySelectorAll('.exp-panel'));
  const tickerTop = document.getElementById('exp-ticker-top');
  const tickerBottom = document.getElementById('exp-ticker-bottom');
  const hudProgress = document.getElementById('exp-hud-progress');
  const dateBgs = document.querySelectorAll('.exp-date-bg');
  const jumpButtons = document.querySelectorAll('.exp-jump-btn');
  const mobilePrevBtn = document.getElementById('exp-mobile-prev');
  const mobileNextBtn = document.getElementById('exp-mobile-next');
  const mobileDots = document.querySelectorAll('.exp-mobile-dot');

  let prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');

  let isMobile = window.innerWidth < 768;
  let activeSlide = 0;
  const maxSlide = Math.max(panels.length - 1, 0);

  let currentTranslateX = 0;
  let targetTranslateX = 0;
  let currentProgress = 0;
  let targetProgress = 0;
  let isTicking = false;
  let rafId = 0;
  let inView = false;

  function getDimensions() {
    const totalDist = Math.max(0, section.offsetHeight - window.innerHeight);
    const stageWidth = stage.scrollWidth;
    const maxTranslate = Math.max(0, stageWidth - window.innerWidth);
    return { totalDist, maxTranslate };
  }

  let { totalDist, maxTranslate } = getDimensions();

  function setProgressScale(ratio) {
    if (!hudProgress) return;
    const clamped = Math.min(Math.max(ratio, 0), 1);
    hudProgress.style.transform = `scaleX(${clamped.toFixed(3)})`;
  }

  function updateMobileUI(slideIndex, dragOffsetPx = 0) {
    activeSlide = Math.min(Math.max(slideIndex, 0), maxSlide);
    const pct = maxSlide > 0 ? (activeSlide + 1) / panels.length : 1;

    stage.style.transition = (dragOffsetPx !== 0 || prefersReducedMotion || isLiteMode())
      ? 'none'
      : 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)';
    const w = viewport.clientWidth || window.innerWidth;
    const tx = -(activeSlide * w) + dragOffsetPx;
    stage.style.transform = `translate3d(${tx.toFixed(1)}px, 0, 0)`;

    setProgressScale(pct);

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
      btn.classList.toggle('text-white', isCurrent);
      btn.classList.toggle('bg-white/20', isCurrent);
      btn.classList.toggle('border-white/40', isCurrent);
      btn.classList.toggle('text-neutral-400', !isCurrent);
      btn.classList.toggle('border-white/10', !isCurrent);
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
    const stacked = prefersReducedMotion || isLiteMode();

    if (stacked && !isMobile) {
      section.style.height = 'auto';
      viewport.style.position = 'relative';
      viewport.style.height = 'auto';
      stage.style.transition = 'none';
      stage.style.transform = 'none';
      stage.style.width = '100%';
      stage.style.flexDirection = 'column';
      panels.forEach((p) => { p.style.width = '100%'; });
      setProgressScale(1);
      return;
    }

    if (isMobile) {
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
      section.style.height = '';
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
    rafId = 0;
    if (isMobile || prefersReducedMotion || isLiteMode() || document.hidden || !inView) return;

    currentProgress += (targetProgress - currentProgress) * 0.09;
    currentTranslateX += (targetTranslateX - currentTranslateX) * 0.09;

    stage.style.transform = `translate3d(${currentTranslateX.toFixed(2)}px, 0, 0)`;

    dateBgs.forEach((dateEl) => {
      const factor = parseFloat(dateEl.getAttribute('data-parallax-factor') || '0.15');
      dateEl.style.transform = `translate3d(${(-currentTranslateX * factor).toFixed(2)}px, 0, 0)`;
    });

    if (tickerTop) {
      tickerTop.style.transform = `translate3d(${(currentTranslateX * 0.35).toFixed(2)}px, 0, 0)`;
    }
    if (tickerBottom) {
      tickerBottom.style.transform = `translate3d(${(-currentTranslateX * 0.25).toFixed(2)}px, 0, 0)`;
    }

    setProgressScale(currentProgress);

    jumpButtons.forEach((btn) => {
      const btnTarget = parseFloat(btn.getAttribute('data-target-progress') || '0');
      const isCurrent = Math.abs(currentProgress - btnTarget) < 0.2;
      btn.classList.toggle('text-white', isCurrent);
      btn.classList.toggle('bg-white/20', isCurrent);
      btn.classList.toggle('border-white/40', isCurrent);
      btn.classList.toggle('text-neutral-400', !isCurrent);
      btn.classList.toggle('border-white/10', !isCurrent);
    });

    if (Math.abs(targetTranslateX - currentTranslateX) > 0.1 || Math.abs(targetProgress - currentProgress) > 0.001) {
      isTicking = true;
      rafId = requestAnimationFrame(renderFrame);
    }
  }

  function onScroll() {
    if (isMobile || prefersReducedMotion || isLiteMode() || !inView || document.hidden) return;
    const rect = section.getBoundingClientRect();
    const scrolled = -rect.top;
    if (totalDist <= 0) return;

    const rawProgress = scrolled / totalDist;
    targetProgress = Math.min(Math.max(rawProgress, 0), 1);
    targetTranslateX = -targetProgress * maxTranslate;

    if (!isTicking) {
      isTicking = true;
      rafId = requestAnimationFrame(renderFrame);
    }
  }

  const SWIPE_THRESHOLD = 40;
  let pDown = false;
  let pId = -1;
  let startX = 0;
  let startY = 0;
  let swiping = false;

  stage.style.touchAction = 'pan-y';

  const onPointerDown = (e) => {
    if (!isMobile || (e.button !== undefined && e.button > 0)) return;
    pDown = true;
    pId = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    swiping = false;
  };

  const onPointerMove = (e) => {
    if (!isMobile || !pDown || e.pointerId !== pId) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    if (!swiping) {
      if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) {
        pDown = false;
        return;
      }
      if (Math.abs(dx) > 10) swiping = true;
    }

    if (swiping) updateMobileUI(activeSlide, dx * 0.45);
  };

  const endSwipe = (e) => {
    if (!isMobile || !pDown || e.pointerId !== pId) return;
    pDown = false;
    const dx = e.clientX - startX;
    if (swiping && Math.abs(dx) >= SWIPE_THRESHOLD) {
      updateMobileUI(dx < 0 ? activeSlide + 1 : activeSlide - 1, 0);
    } else {
      updateMobileUI(activeSlide, 0);
    }
    swiping = false;
  };

  stage.addEventListener('pointerdown', onPointerDown, { passive: true });
  stage.addEventListener('pointermove', onPointerMove, { passive: true });
  stage.addEventListener('pointerup', endSwipe, { passive: true });
  stage.addEventListener('pointercancel', endSwipe, { passive: true });

  const onPrevClick = () => updateMobileUI(activeSlide - 1);
  const onNextClick = () => updateMobileUI(activeSlide + 1);
  mobilePrevBtn?.addEventListener('click', onPrevClick);
  mobileNextBtn?.addEventListener('click', onNextClick);

  const dotHandlers = [];
  mobileDots.forEach((dot, idx) => {
    const h = () => updateMobileUI(idx);
    dot.addEventListener('click', h);
    dotHandlers.push([dot, h]);
  });

  const jumpHandlers = [];
  jumpButtons.forEach((btn, idx) => {
    const h = (e) => {
      e.preventDefault();
      if (isMobile) {
        const slideIdx = Number(btn.getAttribute('data-slide-index') ?? (idx + 1));
        updateMobileUI(slideIdx);
        return;
      }
      if (isLiteMode() || prefersReducedMotion) {
        panels[Number(btn.getAttribute('data-slide-index') ?? (idx + 1))]?.scrollIntoView({ behavior: 'auto' });
        return;
      }
      const p = parseFloat(btn.getAttribute('data-target-progress') || '0');
      const sectionTop = section.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: sectionTop + p * totalDist, behavior: 'smooth' });
    };
    btn.addEventListener('click', h);
    jumpHandlers.push([btn, h]);
  });

  const io = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (inView) onScroll();
    else if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
      isTicking = false;
    }
  }, { rootMargin: '200px 0px' });
  io.observe(section);

  const onVisibility = () => {
    if (document.hidden && rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
      isTicking = false;
    } else if (!document.hidden && inView && !isMobile) {
      onScroll();
    }
  };
  document.addEventListener('visibilitychange', onVisibility);

  const onReducedChange = (e) => {
    prefersReducedMotion = e.matches;
    applyLayoutMode();
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', applyLayoutMode, { passive: true });
  reducedMq.addEventListener?.('change', onReducedChange);

  applyLayoutMode();

  return {
    syncMode: () => applyLayoutMode(),
    destroy: () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', applyLayoutMode);
      reducedMq.removeEventListener?.('change', onReducedChange);
      stage.removeEventListener('pointerdown', onPointerDown);
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerup', endSwipe);
      stage.removeEventListener('pointercancel', endSwipe);
      mobilePrevBtn?.removeEventListener('click', onPrevClick);
      mobileNextBtn?.removeEventListener('click', onNextClick);
      dotHandlers.forEach(([el, h]) => el.removeEventListener('click', h));
      jumpHandlers.forEach(([el, h]) => el.removeEventListener('click', h));
    }
  };
}

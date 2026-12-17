import { isLiteMode } from './adaptive.js';

export function initScrollExpandMedia() {
  const section = document.getElementById('about');
  if (!section) return null;

  const bgImg = document.getElementById('sem-bg-img');
  const mediaContainer = document.getElementById('sem-media-container');
  const mediaBlur = document.getElementById('sem-media-blur');
  const mediaOverlay = document.getElementById('sem-media-overlay');
  const titleFirst = document.getElementById('sem-title-first');
  const titleRest = document.getElementById('sem-title-rest');
  const mediaContent = document.getElementById('sem-media-content');

  const ASPECT_RATIO = 1024 / 546;
  let isMobile = window.innerWidth < 768;
  let prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  let rafScheduled = false;
  let inView = false;

  function applyFrame(progress) {
    const lite = isLiteMode() || prefersReduced;
    if (lite) {
      if (mediaBlur) {
        mediaBlur.style.opacity = '0';
        mediaBlur.style.visibility = 'hidden';
      }
      if (mediaContainer) {
        mediaContainer.style.width = '';
        mediaContainer.style.height = '';
      }
      if (bgImg) bgImg.style.opacity = '0.35';
      if (mediaOverlay) mediaOverlay.style.opacity = '0.65';
      if (titleFirst) { titleFirst.style.transform = ''; titleFirst.style.opacity = '1'; }
      if (titleRest) { titleRest.style.transform = ''; titleRest.style.opacity = '1'; }
      if (mediaContent) {
        mediaContent.style.opacity = '1';
        mediaContent.style.pointerEvents = 'auto';
        mediaContent.style.transform = 'none';
      }
      return;
    }

    const effective = progress;
    const startW = isMobile ? 260 : 300;
    const startH = isMobile ? 320 : 400;

    let endW;
    let endH;
    if (isMobile) {
      endW = Math.min(window.innerWidth * 0.92, 460);
      endH = Math.min(Math.max(endW * 1.18, window.innerHeight * 0.68), window.innerHeight * 0.80, 560);
    } else {
      const maxWByViewport = window.innerWidth * 0.94;
      const maxWByHeight = (window.innerHeight * 0.86) * ASPECT_RATIO;
      endW = Math.min(maxWByViewport, maxWByHeight);
      endH = endW / ASPECT_RATIO;
    }

    const currentW = startW + effective * (endW - startW);
    const currentH = startH + effective * (endH - startH);
    const textTranslateX = (effective * (isMobile ? 120 : 150)).toFixed(1);

    if (mediaBlur) {
      if (effective < 0.45) {
        mediaBlur.style.visibility = 'visible';
        mediaBlur.style.opacity = Math.max(0, 1 - effective * 2.3).toFixed(3);
      } else {
        mediaBlur.style.opacity = '0';
        mediaBlur.style.visibility = 'hidden';
      }
    }

    if (mediaContainer) {
      mediaContainer.style.width = `${currentW.toFixed(1)}px`;
      mediaContainer.style.height = `${currentH.toFixed(1)}px`;
      const borderOpacity = (0.1 + (1 - effective) * 0.25).toFixed(2);
      mediaContainer.style.borderColor = `rgba(255, 255, 255, ${borderOpacity})`;
    }

    if (bgImg) bgImg.style.opacity = Math.max(0, 1 - effective * 1.3).toFixed(3);
    if (mediaOverlay) mediaOverlay.style.opacity = Math.max(0.35, 0.82 - effective * 0.35).toFixed(3);

    const titleOpacity = Math.max(0, 1 - effective * 1.6).toFixed(3);
    if (titleFirst) {
      titleFirst.style.transform = `translate3d(-${textTranslateX}vw, 0, 0)`;
      titleFirst.style.opacity = titleOpacity;
    }
    if (titleRest) {
      titleRest.style.transform = `translate3d(${textTranslateX}vw, 0, 0)`;
      titleRest.style.opacity = titleOpacity;
    }

    if (mediaContent) {
      if (effective >= 0.85) {
        const contentFade = Math.min(1, (effective - 0.85) / 0.15);
        mediaContent.style.opacity = contentFade.toFixed(3);
        mediaContent.style.pointerEvents = contentFade > 0.5 ? 'auto' : 'none';
        mediaContent.style.transform = `translate3d(0, ${((1 - contentFade) * 12).toFixed(1)}px, 0)`;
      } else {
        mediaContent.style.opacity = '0';
        mediaContent.style.pointerEvents = 'none';
        mediaContent.style.transform = 'translate3d(0, 15px, 0)';
      }
    }
  }

  function renderFrame() {
    rafScheduled = false;
    if (prefersReduced || isLiteMode()) {
      applyFrame(1);
      return;
    }
    if (document.hidden || !inView) return;

    const rect = section.getBoundingClientRect();
    const totalDist = section.offsetHeight - window.innerHeight;
    if (totalDist <= 0) return;

    const scrolled = -rect.top;
    let target = 0;
    if (scrolled > 0) {
      target = Math.min(Math.max((scrolled / totalDist) / 0.9, 0), 1);
    }
    applyFrame(target);
  }

  function onScroll() {
    if (prefersReduced || isLiteMode() || !inView || document.hidden) return;
    if (!rafScheduled) {
      rafScheduled = true;
      requestAnimationFrame(renderFrame);
    }
  }

  const onResize = () => {
    isMobile = window.innerWidth < 768;
    renderFrame();
  };

  const onReducedChange = (e) => {
    prefersReduced = e.matches;
    renderFrame();
  };

  const io = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (inView) renderFrame();
  }, { rootMargin: '120px 0px' });
  io.observe(section);

  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  reducedMq.addEventListener?.('change', onReducedChange);

  renderFrame();

  return {
    syncMode: () => applyFrame(1),
    destroy: () => {
      io.disconnect();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
      reducedMq.removeEventListener?.('change', onReducedChange);
    }
  };
}

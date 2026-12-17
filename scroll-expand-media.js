// ScrollExpandMedia Vanilla JS Component - Responsive & Reduced-Motion Aware
export function initScrollExpandMedia() {
  const section = document.getElementById('about');
  if (!section) return;

  const bgImg = document.getElementById('sem-bg-img');
  const mediaContainer = document.getElementById('sem-media-container');
  const mediaBlur = document.getElementById('sem-media-blur');
  const mediaOverlay = document.getElementById('sem-media-overlay');
  const titleFirst = document.getElementById('sem-title-first');
  const titleRest = document.getElementById('sem-title-rest');
  const dateTag = document.getElementById('sem-date');
  const scrollPrompt = document.getElementById('sem-scroll-prompt');
  const mediaContent = document.getElementById('sem-media-content');

  const ASPECT_RATIO = 1024 / 546;
  let isMobile = window.innerWidth < 768;
  let prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');

  let rafScheduled = false;

  function applyFrame(progress) {
    const effective = prefersReduced ? 1 : progress;

    const startW = isMobile ? 260 : 300;
    const startH = isMobile ? 320 : 400;

    let endW;
    let endH;
    if (isMobile) {
      // On narrow mobile viewports, keep expanded card tall enough so perimeter content fits cleanly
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

    if (bgImg) {
      bgImg.style.opacity = Math.max(0, 1 - effective * 1.3).toFixed(3);
    }

    if (mediaOverlay) {
      mediaOverlay.style.opacity = Math.max(0.35, 0.82 - effective * 0.35).toFixed(3);
    }

    const titleOpacity = Math.max(0, 1 - effective * 1.6).toFixed(3);
    if (titleFirst) {
      titleFirst.style.transform = `translateX(-${textTranslateX}vw) translateZ(0)`;
      titleFirst.style.opacity = titleOpacity;
    }
    if (titleRest) {
      titleRest.style.transform = `translateX(${textTranslateX}vw) translateZ(0)`;
      titleRest.style.opacity = titleOpacity;
    }

    const subOpacity = Math.max(0, 1 - effective * 2.8).toFixed(3);
    if (dateTag) {
      dateTag.style.transform = `translateX(-${textTranslateX}vw)`;
      dateTag.style.opacity = subOpacity;
    }
    if (scrollPrompt) {
      scrollPrompt.style.transform = `translateX(${textTranslateX}vw)`;
      scrollPrompt.style.opacity = subOpacity;
    }

    if (mediaContent) {
      if (effective >= 0.85) {
        const contentFade = Math.min(1, (effective - 0.85) / 0.15);
        mediaContent.style.opacity = contentFade.toFixed(3);
        mediaContent.style.pointerEvents = contentFade > 0.5 ? 'auto' : 'none';
        mediaContent.style.transform = `translateY(${((1 - contentFade) * 12).toFixed(1)}px)`;
      } else {
        mediaContent.style.opacity = '0';
        mediaContent.style.pointerEvents = 'none';
        mediaContent.style.transform = 'translateY(15px)';
      }
    }
  }

  function renderFrame() {
    rafScheduled = false;
    if (prefersReduced) {
      applyFrame(1);
      return;
    }
    const rect = section.getBoundingClientRect();
    const windowHeight = window.innerHeight;
    const totalDist = section.offsetHeight - windowHeight;

    if (totalDist <= 0) return;

    const scrolled = -rect.top;
    let target = 0;
    if (scrolled > 0) {
      const rawRatio = scrolled / totalDist;
      target = Math.min(Math.max(rawRatio / 0.90, 0), 1);
    }

    applyFrame(target);
  }

  function onScroll() {
    if (prefersReduced) return;
    if (!rafScheduled) {
      rafScheduled = true;
      requestAnimationFrame(renderFrame);
    }
  }

  window.addEventListener('resize', () => {
    isMobile = window.innerWidth < 768;
    renderFrame();
  }, { passive: true });

  reducedMq.addEventListener?.('change', (e) => {
    prefersReduced = e.matches;
    renderFrame();
  });

  window.addEventListener('scroll', onScroll, { passive: true });
  renderFrame();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initScrollExpandMedia);
} else {
  initScrollExpandMedia();
}

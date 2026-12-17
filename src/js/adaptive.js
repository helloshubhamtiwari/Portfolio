// Adaptive loading & Lite Mode controller with safe feature detection

const LITE_STORAGE_KEY = 'st_lite_mode';
const listeners = new Set();

let liteOverride = null;
try {
  const saved = window.localStorage && window.localStorage.getItem(LITE_STORAGE_KEY);
  if (saved === '1') liteOverride = true;
  else if (saved === '0') liteOverride = false;
} catch (_) {
  liteOverride = null;
}

export function detectLowEndDevice() {
  let saveData = false;
  let slowNetwork = false;
  let lowMemory = false;
  let lowCpu = false;
  let reducedMotion = false;

  try {
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (conn) {
      saveData = Boolean(conn.saveData);
      const eff = typeof conn.effectiveType === 'string' ? conn.effectiveType : '';
      slowNetwork = eff === 'slow-2g' || eff === '2g' || eff === '3g';
    }
  } catch (_) {}

  try {
    if (typeof navigator.deviceMemory === 'number' && navigator.deviceMemory < 4) {
      lowMemory = true;
    }
  } catch (_) {}

  try {
    if (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency < 4) {
      lowCpu = true;
    }
  } catch (_) {}

  try {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      reducedMotion = true;
    }
  } catch (_) {}

  return {
    saveData,
    slowNetwork,
    lowMemory,
    lowCpu,
    reducedMotion,
    shouldUseLite: saveData || slowNetwork || lowMemory || lowCpu || reducedMotion
  };
}

let currentLite = liteOverride !== null ? liteOverride : detectLowEndDevice().shouldUseLite;

export function isLiteMode() {
  return currentLite;
}

export function applyLiteClass(enabled) {
  const root = document.documentElement;
  if (enabled) root.classList.add('lite-mode');
  else root.classList.remove('lite-mode');

  const btn = document.getElementById('lite-mode-toggle');
  if (btn) {
    btn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    btn.textContent = enabled ? 'Lite mode: On' : 'Lite mode: Off';
  }
}

export function setLiteMode(enabled, persist = true) {
  const next = Boolean(enabled);
  if (persist) {
    liteOverride = next;
    try {
      window.localStorage && window.localStorage.setItem(LITE_STORAGE_KEY, next ? '1' : '0');
    } catch (_) {}
  }
  if (next === currentLite) {
    applyLiteClass(currentLite);
    return;
  }
  currentLite = next;
  applyLiteClass(currentLite);
  listeners.forEach((cb) => {
    try { cb(currentLite); } catch (_) {}
  });
}

export function onLiteModeChange(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/**
 * Simple rAF FPS check during the first few seconds after interactive load.
 * Switches to Lite mode automatically if frame pacing stays consistently low.
 */
export function startFpsMonitor() {
  if (currentLite || liteOverride === false || typeof requestAnimationFrame !== 'function') return;

  const startDelay = setTimeout(() => {
    if (document.hidden || currentLite) return;
    let frames = 0;
    let start = performance.now();
    let rafId = 0;

    function tick(now) {
      if (document.hidden || currentLite) return;
      frames++;
      const elapsed = now - start;
      if (elapsed >= 2200) {
        const fps = (frames * 1000) / elapsed;
        if (frames >= 10 && fps < 24) {
          setLiteMode(true, false);
        }
        return;
      }
      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);

    const onVis = () => {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId);
        document.removeEventListener('visibilitychange', onVis);
      }
    };
    document.addEventListener('visibilitychange', onVis, { once: true });
  }, 1200);

  return () => clearTimeout(startDelay);
}

let cachedFormat = null;
export function getPreferredRasterFormat() {
  if (cachedFormat) return cachedFormat;
  try {
    const canvas = document.createElement('canvas');
    if (canvas.toDataURL && canvas.toDataURL('image/webp').startsWith('data:image/webp')) {
      cachedFormat = 'webp';
      return cachedFormat;
    }
  } catch (_) {}
  cachedFormat = 'jpg';
  return cachedFormat;
}

export function resolveResponsiveImage(item, isCompact = false) {
  if (!item) return '';
  if (item.variants) {
    const fmt = getPreferredRasterFormat();
    const env = detectLowEndDevice();
    const widthKey = (isCompact || currentLite || env.saveData || env.slowNetwork) ? '480' : (window.innerWidth >= 1200 ? '1280' : '768');
    const byFmt = item.variants[fmt] || item.variants.webp || item.variants.jpg;
    if (byFmt) {
      return byFmt[widthKey] || byFmt['768'] || byFmt['480'] || Object.values(byFmt)[0];
    }
  }
  return item.coverImage || item.src || item.image || '';
}

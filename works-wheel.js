/**
 * WorksWheel - 3D Vertical Drum & Ring Portfolio Index Component (Desktop >= 768px)
 * with Mobile Swipeable Scroll-Snap Card Row (< 768px)
 */

const CARD_H = 0.38;
const CARD_MAX_W = 0.34;
const CARD_RATIO = 1.45;
const STEP = 40;
const DRUM = 2.22;
const LENS = 2.7;
const RING_R = 1.14;
const BOW = 1.82;
const TITLE = 0.115;
const INDEX = 0.038;
const CULL = 1.6;

const WHEEL_UNITS = 900;
const DRAG_UNITS = 420;
const SETTLE = 140;
const EASE = 0.12;
const SWIPE_THRESHOLD = 40;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rad = (deg) => (deg * Math.PI) / 180;
const bowAt = (drumDeg, bow) => -bow * (1 - Math.cos(rad(drumDeg)));

function place(ringDeg, drumDeg, ringR, drumR, bow, m) {
  return (
    `translateX(${m * bowAt(drumDeg, bow)}px)` +
    ` rotateZ(${(1 - m) * ringDeg}deg) translateY(${-(1 - m) * ringR}px)` +
    ` rotateX(${m * drumDeg}deg) translateZ(${m * drumR}px)`
  );
}

export const DEFAULT_WORKS = [
  {
    id: "evify",
    title: "EVify — EV Assistant",
    subtitle: "Smart EV Charging & Driving App",
    description: "End-to-end mobile product design enabling EV drivers to locate nearby stations, monitor real-time charging telemetry, and optimize driving routes with accessible contrast.",
    coverImage: "assets/projects/evify-cover.jpg",
    coverImageMobile: "assets/projects/evify-cover.jpg",
    alt: "EVify Smart EV Charging and Driving Assistant App",
    link: "",
    stats: "Accessibility-first Mobile UI • Real-time Charging Telemetry • Route Planning",
    tools: ["Figma", "User Research", "Prototyping", "Mobile UI"],
    deliverables: ["Station Map Flow", "Battery Charge Tracker", "Route Optimization UI"]
  },
  {
    id: "aurafin",
    title: "Aurafin Platform",
    subtitle: "Financial Management UI/UX",
    description: "Modern fintech dashboard experience translating complex cashflow, liquidity, and asset allocation metrics into clear, scannable visual workflows.",
    coverImage: "assets/projects/aurafin-cover.svg",
    coverImageMobile: "assets/projects/aurafin-cover.svg",
    alt: "Aurafin Financial Management Platform",
    link: "",
    stats: "Intuitive Financial Dashboards • Data Visualization • Frictionless User Flows",
    tools: ["Figma", "Wireframing", "Design Systems", "Data Viz"],
    deliverables: ["Liquidity Overview", "Cashflow Charts", "Portfolio Breakdown UI"]
  },
  {
    id: "shipfinex-dubai",
    title: "Shipfinex Dubai",
    subtitle: "Fintech UI/UX Internship (6 Months)",
    description: "Designed user interfaces and user experiences for Shipfinex Dubai, collaborating with cross-functional teams on wireframing, prototyping, and iterative usability improvements.",
    coverImage: "assets/projects/shipfinex-dubai-cover.jpg",
    coverImageMobile: "assets/projects/shipfinex-dubai-cover.jpg",
    alt: "Shipfinex Dubai Fintech Platform UI/UX",
    link: "",
    stats: "Sep 2025 – Mar 2026 • Dubai, UAE • Fintech Product Consistency",
    tools: ["Figma", "Wireframing", "Prototyping", "User Testing"],
    deliverables: ["Fintech Interface Design", "Cross-Functional Handoff", "Visual Consistency System"]
  },
  {
    id: "personal-portfolio",
    title: "Personal Portfolio Website",
    subtitle: "TypeScript Portfolio Experience",
    description: "Responsive personal portfolio website built with TypeScript to unite clean editorial aesthetics, smooth motion, and optimized frontend performance.",
    coverImage: "assets/projects/portfolio-cover.jpg",
    coverImageMobile: "assets/projects/portfolio-cover.jpg",
    alt: "Personal Portfolio Website UI and Frontend Architecture",
    link: "",
    stats: "TypeScript • Responsive Design • Smooth Micro-Interactions",
    tools: ["TypeScript", "React", "HTML5", "CSS3"],
    deliverables: ["Component Architecture", "Responsive Grid System", "Performance Tuning"]
  },
  {
    id: "design-systems-lab",
    title: "Design Systems Lab",
    subtitle: "Tokens, Wireframes & Interaction Design",
    description: "Reusable UI component libraries, typography scales, and research-backed prototyping workflows bridging Figma design systems with React and TypeScript implementation.",
    coverImage: "assets/projects/design-systems-cover.svg",
    coverImageMobile: "assets/projects/design-systems-cover.svg",
    alt: "Design Systems Lab Tokens and Wireframes",
    link: "",
    stats: "Figma • Sketch • Photoshop • Illustrator • HTML5/CSS3/JS • Git & GitHub",
    tools: ["Figma", "Sketch", "Illustrator", "React"],
    deliverables: ["Design Token Architecture", "Interactive Prototypes", "Usability Validation"]
  }
];

function getItemImage(item, isMobile) {
  if (isMobile && item.coverImageMobile) return item.coverImageMobile;
  return item.coverImage || item.image || item.src || "";
}

export function initWorksWheel(container, options = {}) {
  if (!container) return null;

  const items = options.items && options.items.length ? options.items : DEFAULT_WORKS;
  const label = options.label || `Archive '${String(new Date().getFullYear()).slice(-2)}`;
  const onSelect = options.onSelect || null;
  const onChange = options.onChange || null;

  const count = items.length;
  const last = Math.max(count - 1, 0);

  let active = 0;
  let currentMode = null; // 'mobile' | 'desktop'
  let cleanupMode = () => {};
  let modeController = {
    goTo: () => {},
    next: () => {},
    prev: () => {},
  };

  let reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");
  const onReducedChange = (e) => { reduced = e.matches; };
  reducedMq.addEventListener?.("change", onReducedChange);

  function notifyChange(idx) {
    active = clamp(idx, 0, last);
    const counter = document.getElementById("works-wheel-counter");
    if (counter) {
      counter.textContent = `${String(active + 1).padStart(2, "0")} / ${String(count).padStart(2, "0")}`;
    }
    onChange?.(active, items[active]);
  }

  // ================================================================
  // MOBILE VIEW (< 768px): Swipeable Horizontal Scroll-Snap Cards
  // ================================================================
  function mountMobile() {
    container.innerHTML = "";
    container.className = "relative w-full overflow-hidden select-none";

    const wrapper = document.createElement("div");
    wrapper.className = "flex flex-col gap-4 w-full";

    const track = document.createElement("div");
    track.setAttribute("role", "listbox");
    track.setAttribute("aria-label", label);
    track.className = "flex gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory px-1 py-2";
    track.style.touchAction = "pan-y";
    track.style.scrollBehavior = reduced ? "auto" : "smooth";

    const cardEls = [];

    items.forEach((item, i) => {
      const card = document.createElement("button");
      card.type = "button";
      card.id = `works-mobile-card-${i}`;
      card.role = "option";
      card.setAttribute("aria-selected", i === active ? "true" : "false");
      card.className = "snap-center shrink-0 w-[84vw] max-w-[340px] rounded-2xl bg-white border border-[#DDD8CC] overflow-hidden text-left shadow-sm focus-visible:outline-none";

      const imgWrap = document.createElement("div");
      imgWrap.className = "w-full aspect-[16/10] bg-[#EAE5D9] overflow-hidden";

      const img = document.createElement("img");
      img.src = getItemImage(item, true);
      img.alt = item.alt || item.title;
      img.loading = "lazy";
      img.decoding = "async";
      img.width = 1344;
      img.height = 840;
      img.draggable = false;
      img.className = "w-full h-full object-cover object-center pointer-events-none";
      imgWrap.appendChild(img);

      const body = document.createElement("div");
      body.className = "p-4 flex flex-col gap-1.5";
      body.innerHTML = `
        <div class="flex items-center justify-between gap-2">
          <span class="font-mono text-[11px] font-bold text-[#E0532C]">${String(i + 1).padStart(2, "0")} / ${String(count).padStart(2, "0")}</span>
          <span class="font-mono text-[10px] uppercase tracking-wider text-[#57554F]">TAP TO INSPECT</span>
        </div>
        <h3 class="text-base font-black uppercase tracking-tight text-[#141413] truncate">${item.title}</h3>
        <p class="text-xs text-[#57554F] truncate">${item.subtitle || ""}</p>
      `;

      card.appendChild(imgWrap);
      card.appendChild(body);

      card.addEventListener("click", () => {
        if (mobileDragged) return;
        scrollToCard(i);
        onSelect?.(i, item);
      });

      track.appendChild(card);
      cardEls.push(card);
    });

    wrapper.appendChild(track);

    const hint = document.createElement("p");
    hint.className = "text-center font-mono text-[11px] uppercase tracking-wider text-[#57554F]";
    hint.textContent = "SWIPE LEFT OR RIGHT TO BROWSE";
    wrapper.appendChild(hint);

    container.appendChild(wrapper);

    function scrollToCard(idx) {
      const clamped = clamp(idx, 0, last);
      const targetCard = cardEls[clamped];
      if (targetCard) {
        const left = targetCard.offsetLeft - (track.clientWidth - targetCard.clientWidth) / 2;
        track.scrollTo({ left: Math.max(0, left), behavior: reduced ? "auto" : "smooth" });
      }
      cardEls.forEach((c, idx2) => {
        c.setAttribute("aria-selected", idx2 === clamped ? "true" : "false");
        c.classList.toggle("border-[#141413]", idx2 === clamped);
        c.classList.toggle("border-[#DDD8CC]", idx2 !== clamped);
      });
      notifyChange(clamped);
    }

    // Pointer Events swipe with 40px threshold & pan-y compatibility
    let pDown = false;
    let pId = -1;
    let startX = 0;
    let startY = 0;
    let startScrollLeft = 0;
    let mobileDragged = false;
    let lockedHorizontal = false;

    const onPointerDown = (e) => {
      if (e.button !== undefined && e.button > 0) return;
      pDown = true;
      pId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      startScrollLeft = track.scrollLeft;
      mobileDragged = false;
      lockedHorizontal = false;
    };

    const onPointerMove = (e) => {
      if (!pDown || e.pointerId !== pId) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;

      if (!lockedHorizontal) {
        if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) {
          pDown = false;
          return;
        }
        if (Math.abs(dx) > 10) {
          lockedHorizontal = true;
          mobileDragged = true;
        }
      }

      if (lockedHorizontal && e.pointerType !== "touch") {
        track.scrollLeft = startScrollLeft - dx;
      }
    };

    const onPointerEnd = (e) => {
      if (!pDown || e.pointerId !== pId) return;
      pDown = false;
      const dx = e.clientX - startX;
      if (Math.abs(dx) >= SWIPE_THRESHOLD) {
        const nextIdx = dx < 0 ? active + 1 : active - 1;
        scrollToCard(nextIdx);
      }
      setTimeout(() => { mobileDragged = false; }, 40);
    };

    // Sync active dot/counter when native scroll-snap settles
    let scrollDebounce = null;
    const onTrackScroll = () => {
      clearTimeout(scrollDebounce);
      scrollDebounce = setTimeout(() => {
        const center = track.scrollLeft + track.clientWidth / 2;
        let best = active;
        let bestDist = Infinity;
        cardEls.forEach((c, idx) => {
          const cardCenter = c.offsetLeft + c.clientWidth / 2;
          const dist = Math.abs(cardCenter - center);
          if (dist < bestDist) {
            bestDist = dist;
            best = idx;
          }
        });
        cardEls.forEach((c, idx2) => {
          c.setAttribute("aria-selected", idx2 === best ? "true" : "false");
          c.classList.toggle("border-[#141413]", idx2 === best);
          c.classList.toggle("border-[#DDD8CC]", idx2 !== best);
        });
        if (best !== active) notifyChange(best);
      }, 80);
    };

    track.addEventListener("pointerdown", onPointerDown);
    track.addEventListener("pointermove", onPointerMove);
    track.addEventListener("pointerup", onPointerEnd);
    track.addEventListener("pointercancel", onPointerEnd);
    track.addEventListener("scroll", onTrackScroll, { passive: true });

    scrollToCard(active);

    modeController = {
      goTo: (idx) => scrollToCard(idx),
      next: () => scrollToCard(active + 1),
      prev: () => scrollToCard(active - 1),
    };

    cleanupMode = () => {
      clearTimeout(scrollDebounce);
      track.removeEventListener("pointerdown", onPointerDown);
      track.removeEventListener("pointermove", onPointerMove);
      track.removeEventListener("pointerup", onPointerEnd);
      track.removeEventListener("pointercancel", onPointerEnd);
      track.removeEventListener("scroll", onTrackScroll);
    };
  }

  // ================================================================
  // DESKTOP VIEW (>= 768px): 3D Drum & Ring Index
  // ================================================================
  function mountDesktop() {
    let turn = active > 0 ? active + 1 : 0;
    let target = turn;
    let stage = { w: container.clientWidth || 800, h: container.clientHeight || 600 };

    container.innerHTML = "";
    container.className = "relative w-full h-full overflow-hidden select-none";

    const section = document.createElement("section");
    section.setAttribute("aria-label", label);
    section.className = "relative w-full h-full min-h-[24rem] overflow-hidden select-none bg-transparent text-neutral-900";

    const stageEl = document.createElement("div");
    stageEl.tabIndex = 0;
    stageEl.role = "listbox";
    stageEl.setAttribute("aria-label", label);
    stageEl.className = "works-wheel-stage absolute inset-0 outline-none focus-visible:outline-2 focus-visible:outline-[#E0532C] focus-visible:-outline-offset-4";
    stageEl.style.touchAction = "pan-y";

    const wheelEl = document.createElement("div");
    wheelEl.className = "absolute top-1/2 left-1/2 pointer-events-none";
    wheelEl.style.transformStyle = "preserve-3d";

    const cardRefs = [];
    let dragDelta = 0;

    items.forEach((item, i) => {
      const card = document.createElement("div");
      card.id = `works-wheel-${i}`;
      card.role = "option";
      card.setAttribute("aria-selected", i === active ? "true" : "false");
      card.className = "group absolute cursor-pointer pointer-events-auto [backface-visibility:hidden]";
      card.style.transformStyle = "preserve-3d";
      card.style.willChange = "transform, opacity";

      const face = document.createElement("div");
      face.className = "relative block w-full h-full overflow-hidden rounded-2xl bg-white border border-neutral-300/80 shadow-[0_20px_45px_-15px_rgba(0,0,0,0.12),0_4px_12px_rgba(0,0,0,0.06)] transition-all duration-300 hover:shadow-[0_28px_50px_-10px_rgba(0,0,0,0.22)] hover:border-neutral-500";
      face.style.willChange = "transform";
      face.style.transformOrigin = "center center";

      const img = document.createElement("img");
      img.src = getItemImage(item, false);
      img.alt = item.alt || item.title;
      img.draggable = false;
      img.loading = "lazy";
      img.decoding = "async";
      img.width = 1344;
      img.height = 756;
      img.className = "w-full h-full object-cover object-center select-none pointer-events-none";

      face.appendChild(img);

      const gradientOverlay = document.createElement("div");
      gradientOverlay.className = "pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent";
      face.appendChild(gradientOverlay);

      const cardInfo = document.createElement("div");
      cardInfo.className = "pointer-events-none absolute left-3.5 bottom-3.5 right-3.5 flex items-center";
      cardInfo.innerHTML = `
        <span class="text-[11px] font-mono tracking-wider text-white drop-shadow-sm font-semibold truncate max-w-full">
          ${item.title}
        </span>
      `;
      face.appendChild(cardInfo);

      card.appendChild(face);

      card.addEventListener("click", () => {
        if (dragDelta > 10) return;
        if (active === i) {
          onSelect?.(i, item);
        } else {
          to(i + 1);
        }
      });

      wheelEl.appendChild(card);
      cardRefs.push(card);
    });

    stageEl.appendChild(wheelEl);
    section.appendChild(stageEl);

    const labelEl = document.createElement("div");
    labelEl.className = "pointer-events-none absolute inset-0 grid place-items-center tracking-tight font-black uppercase text-center text-[#141413] select-none z-10 transition-opacity duration-300";
    labelEl.textContent = label;
    section.appendChild(labelEl);

    const titleEl = document.createElement("div");
    titleEl.className = "pointer-events-none absolute top-1/2 left-[5%] md:left-[7%] -translate-y-1/2 tracking-tight font-black uppercase text-[#141413] opacity-0 select-none z-10 max-w-[38%] leading-[1.05]";
    titleEl.textContent = items[active] ? items[active].title : "";
    section.appendChild(titleEl);

    const indexList = document.createElement("ol");
    indexList.className = "text-neutral-500 absolute top-[6%] right-[3%] text-right leading-[1.2] z-20 space-y-0.5 select-none font-mono";
    const indexButtons = [];

    items.forEach((item, i) => {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = item.title;
      btn.className = "cursor-pointer transition-all duration-200 min-h-[44px] px-2 py-2 rounded-md text-xs tracking-wider outline-none text-[#57554F] hover:text-[#141413] inline-flex items-center justify-end ml-auto";
      if (i === active) {
        btn.className = "cursor-pointer transition-all duration-200 min-h-[44px] px-2 py-2 rounded-md text-xs tracking-wider outline-none text-[#141413] font-bold inline-flex items-center justify-end ml-auto underline decoration-[#E0532C] decoration-2 underline-offset-4";
      }
      btn.addEventListener("click", () => {
        to(i + 1);
      });
      li.appendChild(btn);
      indexList.appendChild(li);
      indexButtons.push(btn);
    });
    section.appendChild(indexList);

    const hintPill = document.createElement("div");
    hintPill.className = "pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 border border-[#DDD8CC] shadow-sm backdrop-blur-md text-[11px] font-mono text-[#57554F] uppercase tracking-wider";
    hintPill.innerHTML = `
      <svg class="w-3 h-3 text-[#57554F]" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M19 14l-7 7m0 0l-7-7m7 7V3" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <span>SCROLL, SWIPE OR DRAG DRUM TO CYCLE</span>
    `;
    section.appendChild(hintPill);

    container.appendChild(section);

    let currentMetrics = calculateMetrics();

    function calculateMetrics() {
      const w = stage.w || 800;
      const h = stage.h || 600;
      const cardW = Math.min(h * CARD_H * CARD_RATIO, w * CARD_MAX_W);
      const cardH = cardW / CARD_RATIO;
      const drumR = cardH * DRUM;
      const ringR = cardH * RING_R;
      const ringScale = count
        ? clamp((((2 * Math.PI * ringR) / count) * 0.82) / (cardW || 1), 0.16, 1)
        : 1;

      return {
        cardW,
        cardH,
        ringR,
        ringScale,
        drumR,
        bow: cardH * BOW,
        depth: cardH * LENS,
        title: Math.max(22, cardH * TITLE),
        index: Math.max(10, cardH * INDEX),
      };
    }

    function applyMetrics() {
      stage = { w: stageEl.clientWidth || 800, h: stageEl.clientHeight || 600 };
      currentMetrics = calculateMetrics();
      stageEl.style.perspective = `${currentMetrics.depth}px`;

      cardRefs.forEach((card) => {
        card.style.width = `${currentMetrics.cardW}px`;
        card.style.height = `${currentMetrics.cardH}px`;
        card.style.marginLeft = `${-currentMetrics.cardW / 2}px`;
        card.style.marginTop = `${-currentMetrics.cardH / 2}px`;
      });

      labelEl.style.fontSize = `${currentMetrics.title}px`;
      titleEl.style.fontSize = `${currentMetrics.title * 0.9}px`;
    }

    applyMetrics();

    function to(next) {
      target = clamp(next, 0, last + 1);
    }

    let settlingTimer = null;
    const onWheel = (event) => {
      const delta = event.deltaY;
      const next = target + delta / WHEEL_UNITS;
      if (next > 0 && next < last + 1) {
        event.preventDefault();
      }
      to(next);
      clearTimeout(settlingTimer);
      settlingTimer = setTimeout(() => {
        to(Math.round(target));
      }, SETTLE);
    };
    stageEl.addEventListener("wheel", onWheel, { passive: false });

    // Pointer drag + horizontal swipe on touch without hijacking vertical scroll
    let isPointerDown = false;
    let pointerId = -1;
    let isTouch = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let downX = 0;

    const onPointerDown = (event) => {
      if (event.button !== undefined && event.button > 0) return;
      isPointerDown = true;
      pointerId = event.pointerId;
      isTouch = event.pointerType === "touch";
      dragStartX = event.clientX;
      dragStartY = event.clientY;
      downX = event.clientX;
      dragDelta = 0;
      if (!isTouch) {
        try { stageEl.setPointerCapture(event.pointerId); } catch (_) {}
      }
    };

    const onPointerMove = (event) => {
      if (!isPointerDown || event.pointerId !== pointerId) return;
      const dx = event.clientX - dragStartX;
      const dy = event.clientY - dragStartY;

      if (isTouch) {
        // Touch: horizontal swipe cycles cards while vertical swipe scrolls page naturally
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx) && dragDelta < 12) {
          isPointerDown = false;
          return;
        }
        if (Math.abs(dx) > 6) {
          dragDelta += Math.abs(dx);
          to(target - dx / 220);
          dragStartX = event.clientX;
        }
      } else {
        dragDelta += Math.abs(dy);
        to(target - dy / DRAG_UNITS);
        dragStartY = event.clientY;
      }
    };

    const endDrag = (event) => {
      if (!isPointerDown || event.pointerId !== pointerId) return;
      isPointerDown = false;
      try { stageEl.releasePointerCapture(event.pointerId); } catch (_) {}
      const totalSwipeX = event.clientX - downX;
      if (isTouch && Math.abs(totalSwipeX) >= SWIPE_THRESHOLD) {
        to(clamp((active + 1) + (totalSwipeX < 0 ? 1 : -1), 1, last + 1));
      } else if (target > 1) {
        to(Math.round(target));
      }
    };

    stageEl.addEventListener("pointerdown", onPointerDown);
    stageEl.addEventListener("pointermove", onPointerMove);
    stageEl.addEventListener("pointerup", endDrag);
    stageEl.addEventListener("pointercancel", endDrag);

    const onKeyDown = (event) => {
      if (event.key === "ArrowDown" || event.key === "ArrowRight") {
        event.preventDefault();
        to(Math.round(target) + 1);
      } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
        event.preventDefault();
        to(Math.round(target) - 1);
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        const item = items[active];
        if (item) onSelect?.(active, item);
      }
    };
    stageEl.addEventListener("keydown", onKeyDown);

    function updateActiveUI(near) {
      stageEl.setAttribute("aria-activedescendant", `works-wheel-${near}`);
      cardRefs.forEach((card, idx) => {
        card.setAttribute("aria-selected", idx === near ? "true" : "false");
      });

      indexButtons.forEach((btn, idx) => {
        if (idx === near) {
          btn.className = "cursor-pointer transition-all duration-200 min-h-[44px] px-2 py-2 rounded-md text-xs tracking-wider outline-none text-[#141413] font-bold inline-flex items-center justify-end ml-auto underline decoration-[#E0532C] decoration-2 underline-offset-4";
        } else {
          btn.className = "cursor-pointer transition-all duration-200 min-h-[44px] px-2 py-2 rounded-md text-xs tracking-wider outline-none text-[#57554F] hover:text-[#141413] inline-flex items-center justify-end ml-auto";
        }
      });

      if (items[near]) {
        titleEl.textContent = items[near].title;
      }
      notifyChange(near);
    }
    updateActiveUI(active);

    let frameId = 0;
    let isRunning = true;

    const draw = () => {
      if (!isRunning) return;
      frameId = requestAnimationFrame(draw);

      const gap = target - turn;
      if (Math.abs(gap) < 0.0005) {
        turn = target;
      } else {
        turn += gap * (reduced ? 1 : EASE);
      }

      const t = turn;
      const m = reduced ? 1 : clamp(t, 0, 1);
      const pos = Math.max(0, t - 1);

      const { ringR, ringScale, drumR, bow } = currentMetrics;

      if (wheelEl) {
        wheelEl.style.transform = `translateZ(${-m * drumR}px)`;
      }

      for (let i = 0; i < count; i++) {
        const d = i - pos;
        const drumDeg = reduced ? 0 : d * STEP;
        const card = cardRefs[i];
        if (card) {
          card.style.transform = reduced
            ? `translateX(${d * (currentMetrics.cardW + 24)}px)`
            : place(d * (360 / count), drumDeg, ringR, drumR, bow, m);
          card.style.opacity = m > 0.5 && Math.abs(d) > CULL ? "0" : "1";
          card.style.zIndex = String(Math.round(100 - Math.abs(d) * 2));
        }
        const face = card ? card.firstElementChild : null;
        if (face) {
          face.style.transform = `scale(${lerp(ringScale, 1, m)})`;
        }
      }

      if (labelEl) labelEl.style.opacity = String(1 - m);
      if (titleEl) titleEl.style.opacity = String(m);

      const near = clamp(Math.round(pos), 0, last);
      if (near !== active) {
        updateActiveUI(near);
      }
    };

    frameId = requestAnimationFrame(draw);

    modeController = {
      goTo: (idx) => to(clamp(idx, 0, last) + 1),
      next: () => to(Math.min(last + 1, Math.max(1, Math.round(target) + 1))),
      prev: () => to(Math.max(1, Math.round(target) - 1)),
    };

    cleanupMode = () => {
      isRunning = false;
      cancelAnimationFrame(frameId);
      clearTimeout(settlingTimer);
      stageEl.removeEventListener("wheel", onWheel);
      stageEl.removeEventListener("pointerdown", onPointerDown);
      stageEl.removeEventListener("pointermove", onPointerMove);
      stageEl.removeEventListener("pointerup", endDrag);
      stageEl.removeEventListener("pointercancel", endDrag);
      stageEl.removeEventListener("keydown", onKeyDown);
    };

    return applyMetrics;
  }

  let applyDesktopMetrics = null;

  function syncViewportMode() {
    const desiredMode = window.innerWidth < 768 ? "mobile" : "desktop";
    if (desiredMode !== currentMode) {
      cleanupMode();
      currentMode = desiredMode;
      applyDesktopMetrics = null;
      if (desiredMode === "mobile") {
        mountMobile();
      } else {
        applyDesktopMetrics = mountDesktop();
      }
    } else if (desiredMode === "desktop" && applyDesktopMetrics) {
      applyDesktopMetrics();
    }
  }

  syncViewportMode();

  const ro = new ResizeObserver(() => {
    syncViewportMode();
  });
  ro.observe(container);
  window.addEventListener("resize", syncViewportMode, { passive: true });

  return {
    goTo: (idx) => modeController.goTo(idx),
    next: () => modeController.next(),
    prev: () => modeController.prev(),
    selectActive: () => {
      const item = items[active];
      if (item) onSelect?.(active, item);
    },
    getActive: () => active,
    destroy: () => {
      cleanupMode();
      ro.disconnect();
      window.removeEventListener("resize", syncViewportMode);
      reducedMq.removeEventListener?.("change", onReducedChange);
    }
  };
}

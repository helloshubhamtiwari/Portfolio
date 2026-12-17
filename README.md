# Shubham Tiwari — Portfolio

Personal portfolio of **Shubham Tiwari**, a **UI/UX Designer & Frontend Developer** based in Ludhiana, Punjab, India (BCA, specialization in UI/UX Design at Chandigarh University; UI/UX internship at Shipfinex Dubai).

## Overview

A responsive, mobile-first editorial portfolio built with Tailwind CSS, OGL WebGL, and modular vanilla JavaScript. Designed to work cleanly across desktop (mouse, keyboard, and wheel) and mobile (touch, swipe, and `44×44px` tap targets) while honoring `prefers-reduced-motion`.

## Key Sections & Features

- **Editorial Kinetic Hero**: `clamp()` fluid typography, masked character cascade reveal, centered monochrome portrait cutout, and Resume download trigger.
- **About (`ScrollExpandMedia`)**: Scroll-driven expansion card with GPU-composited unblur and responsive perimeter layout.
- **Journey (`#experience`)**: Desktop sticky horizontal timeline (`>= 768px`) transitioning cleanly into non-pinned swipeable cards with dot indicators and Prev/Next buttons on mobile (`< 768px`).
- **Featured Work (`FlexCarousel`)**: OGL WebGL carousel with Pointer Events swipe (`touch-action: pan-y`, 40px swipe threshold), reduced curve/tilt on mobile, keyboard arrow navigation, dot indicators, and centralized `PROJECTS` data.
- **Design & UI Archive (`WorksWheel`)**: 3D vertical drum index on desktop (`>= 768px`) and a swipeable horizontal scroll-snap card row on mobile (`< 768px`).
- **Skills, 20 UI/UX Principles & Capabilities**: Bento stack grid, interactive 4-pillar UX philosophy explorer, and accessible accordion.
- **Contact Modal**: Supports `FORM_ENDPOINT` (Formspree/EmailJS `fetch`) with automatic fallback to `mailto:Shubhamtiwariinbox@gmail.com` plus one-click copy email.

## Quick Configuration (`index.html`)

All customizable links and project metadata live in one config block at the top of `<body>` in `index.html`:
- `RESUME_LINK` — Google Drive / PDF URL for all Resume buttons.
- `FORM_ENDPOINT` — Formspree or EmailJS endpoint for the contact form.
- `PROJECTS` — Unified project array (`id`, `title`, `subtitle`, `coverImage`, `coverImageMobile`, `link`, `alt`) backed by images in `/assets/projects/`.

## Local Development

```bash
python3 server.py 8080
# or
npm start
```

Open `http://localhost:8080`.

## Connect

- **GitHub**: [@helloshubhamtiwari](https://github.com/helloshubhamtiwari)
- **LinkedIn**: [shubamtiwari-dev](https://www.linkedin.com/in/shubamtiwari-dev)
- **Email**: `Shubhamtiwariinbox@gmail.com`

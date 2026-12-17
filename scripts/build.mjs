import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';
import esbuild from 'esbuild';
import { minify as minifyHtml } from 'html-minifier-terser';
import { SITE_URL as RAW_SITE_URL, RESUME_LINK, FORM_ENDPOINT, PERSON, PROJECTS } from '../site.config.js';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const SRC = path.join(ROOT, 'src');

const SITE_URL = RAW_SITE_URL.trim().replace(/\/+$/, '');
const LASTMOD = new Date().toISOString().slice(0, 10);

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildIcoFromPngBuffers(entries) {
  // entries: Array<{ width, height, buf }>
  const count = entries.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type 1 = ICO
  header.writeUInt16LE(count, 4);

  const dirEntries = [];
  let offset = 6 + count * 16;
  for (const e of entries) {
    const dir = Buffer.alloc(16);
    dir.writeUInt8(e.width >= 256 ? 0 : e.width, 0);
    dir.writeUInt8(e.height >= 256 ? 0 : e.height, 1);
    dir.writeUInt8(0, 2);
    dir.writeUInt8(0, 3);
    dir.writeUInt16LE(1, 4);
    dir.writeUInt16LE(32, 6);
    dir.writeUInt32LE(e.buf.length, 8);
    dir.writeUInt32LE(offset, 12);
    dirEntries.push(dir);
    offset += e.buf.length;
  }
  return Buffer.concat([header, ...dirEntries, ...entries.map((e) => e.buf)]);
}

async function generateFavicons(iconsDir) {
  const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#141413"/><text x="27" y="43" text-anchor="middle" fill="#F5F2EB" font-family="system-ui,-apple-system,sans-serif" font-size="28" font-weight="900">ST</text><circle cx="50" cy="41" r="5" fill="#E0532C"/></svg>`;
  fs.writeFileSync(path.join(iconsDir, 'favicon.svg'), faviconSvg);

  const svgBuf = Buffer.from(faviconSvg);
  const sizes = [16, 32, 48, 180, 192, 512];
  const pngMap = {};

  for (const size of sizes) {
    const buf = await sharp(svgBuf).resize(size, size).png({ compressionLevel: 9 }).toBuffer();
    pngMap[size] = buf;
  }

  fs.writeFileSync(path.join(iconsDir, 'favicon-16x16.png'), pngMap[16]);
  fs.writeFileSync(path.join(iconsDir, 'favicon-32x32.png'), pngMap[32]);
  fs.writeFileSync(path.join(iconsDir, 'apple-touch-icon.png'), pngMap[180]);
  fs.writeFileSync(path.join(iconsDir, 'icon-192.png'), pngMap[192]);
  fs.writeFileSync(path.join(iconsDir, 'icon-512.png'), pngMap[512]);

  const icoBuf = buildIcoFromPngBuffers([
    { width: 16, height: 16, buf: pngMap[16] },
    { width: 32, height: 32, buf: pngMap[32] },
    { width: 48, height: 48, buf: pngMap[48] }
  ]);
  fs.writeFileSync(path.join(DIST, 'favicon.ico'), icoBuf);
}

async function processRasterImage({ srcPath, outDir, baseName, targetWidths = [480, 768, 1280, 1920], hasAlpha = false }) {
  const meta = await sharp(srcPath).metadata();
  const origW = meta.width || 1280;
  const origH = meta.height || 720;

  // Deduplicate responsive widths without upscaling past source resolution
  const widths = [...new Set(targetWidths.map((w) => Math.min(w, origW)))].sort((a, b) => a - b);

  const variants = { avif: {}, webp: {}, fallback: {} };
  const fallbackExt = hasAlpha ? 'png' : 'jpg';

  for (const w of widths) {
    const avifName = `${baseName}-${w}.avif`;
    const webpName = `${baseName}-${w}.webp`;
    const fbName = `${baseName}-${w}.${fallbackExt}`;

    await sharp(srcPath)
      .resize(w, null, { withoutEnlargement: true })
      .avif({ quality: hasAlpha ? 60 : 55 })
      .toFile(path.join(outDir, avifName));

    await sharp(srcPath)
      .resize(w, null, { withoutEnlargement: true })
      .webp({ quality: 78, alphaQuality: hasAlpha ? 85 : 80 })
      .toFile(path.join(outDir, webpName));

    if (hasAlpha) {
      await sharp(srcPath)
        .resize(w, null, { withoutEnlargement: true })
        .png({ palette: true, quality: 80, compressionLevel: 9 })
        .toFile(path.join(outDir, fbName));
    } else {
      await sharp(srcPath)
        .resize(w, null, { withoutEnlargement: true })
        .jpeg({ quality: 78, mozjpeg: true })
        .toFile(path.join(outDir, fbName));
    }

    variants.avif[w] = `assets/img/${avifName}`;
    variants.webp[w] = `assets/img/${webpName}`;
    variants.fallback[w] = `assets/img/${fbName}`;
  }

  // Compute dominant color & tiny 24px blurred LQIP data URI
  const stats = await sharp(srcPath).stats();
  const [r, g, b] = stats.channels.slice(0, 3).map((c) => Math.round(c.mean));
  const dominantHex = `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  const dominantRgb = [r / 255, g / 255, b / 255];

  const lqipBuf = await sharp(srcPath)
    .resize(24, null, { withoutEnlargement: true })
    .blur(1.5)
    .webp({ quality: 35 })
    .toBuffer();
  const lqip = `data:image/webp;base64,${lqipBuf.toString('base64')}`;

  return { width: origW, height: origH, widths, variants, fallbackExt, dominantHex, dominantRgb, lqip };
}

function makeSrcset(map) {
  return Object.entries(map)
    .sort((a, b) => Number(a[0]) - Number(b[0]))
    .map(([w, url]) => `${url} ${w}w`)
    .join(', ');
}

function renderPicture({ asset, alt, sizes, className, imgId = '', eager = false, ariaHidden = false, useLqip = true, extraStyle = '' }) {
  const avifSrcset = makeSrcset(asset.variants.avif);
  const webpSrcset = makeSrcset(asset.variants.webp);
  const fbSrcset = makeSrcset(asset.variants.fallback);
  const largestW = asset.widths[asset.widths.length - 1];
  const fallbackSrc = asset.variants.fallback[largestW];

  const loadingAttr = eager ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"';
  const idAttr = imgId ? `id="${imgId}"` : '';
  const hiddenAttr = ariaHidden ? 'aria-hidden="true"' : '';
  const styleParts = [];
  if (useLqip) {
    styleParts.push(`background-color:${asset.dominantHex};background-image:url('${asset.lqip}');background-size:cover;background-position:center;`);
  }
  if (extraStyle) styleParts.push(extraStyle);
  const styleAttr = styleParts.length ? `style="${styleParts.join('')}"` : '';

  return `<picture class="block w-full h-full">
    <source type="image/avif" srcset="${avifSrcset}" sizes="${sizes}">
    <source type="image/webp" srcset="${webpSrcset}" sizes="${sizes}">
    <img ${idAttr} src="${fallbackSrc}" srcset="${fbSrcset}" sizes="${sizes}" alt="${escapeHtml(alt)}" width="${asset.width}" height="${asset.height}" ${loadingAttr} decoding="async" ${hiddenAttr} class="${className}" ${styleAttr} />
  </picture>`;
}

function buildJsonLd() {
  const person = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: PERSON.name,
    jobTitle: PERSON.jobTitle,
    url: `${SITE_URL}/`,
    image: `${SITE_URL}/assets/og-image.jpg`,
    email: `mailto:${PERSON.email}`,
    address: {
      '@type': 'PostalAddress',
      addressLocality: PERSON.locality,
      addressRegion: PERSON.region,
      addressCountry: PERSON.country
    },
    alumniOf: {
      '@type': 'CollegeOrUniversity',
      name: PERSON.alumniOf
    },
    knowsAbout: PERSON.knowsAbout,
    sameAs: PERSON.sameAs
  };

  const website = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: `${PERSON.name} — ${PERSON.jobTitle}`,
    url: `${SITE_URL}/`,
    author: {
      '@type': 'Person',
      name: PERSON.name
    },
    inLanguage: 'en'
  };

  // Validate JSON strictly
  const personJson = JSON.stringify(JSON.parse(JSON.stringify(person)));
  const websiteJson = JSON.stringify(JSON.parse(JSON.stringify(website)));

  return `<script type="application/ld+json">${personJson}</script>\n  <script type="application/ld+json">${websiteJson}</script>`;
}

function buildSsrProjectsHtml(projectsWithAssets) {
  const featuredCards = projectsWithAssets.map((p, idx) => {
    const mediaHtml = p._rasterAsset
      ? renderPicture({
          asset: p._rasterAsset,
          alt: p.alt,
          sizes: '(max-width: 639px) 84vw, (max-width: 1023px) 520px, 640px',
          className: 'w-full h-full object-cover object-center'
        })
      : `<img src="${p.coverImage}" alt="${escapeHtml(p.alt)}" width="1600" height="900" loading="lazy" decoding="async" class="w-full h-full object-cover object-center bg-[#141413]" />`;

    return `
      <article data-project-index="${idx}" class="snap-center shrink-0 w-[84%] sm:w-[460px] md:w-[560px] h-[310px] sm:h-[410px] md:h-[470px] rounded-2xl bg-white border border-[#DDD8CC] overflow-hidden flex flex-col justify-between shadow-sm cursor-pointer hover:border-[#141413] transition-colors">
        <div class="w-full flex-1 overflow-hidden bg-[#EAE5D9]">${mediaHtml}</div>
        <div class="p-4 sm:p-5 bg-white border-t border-[#DDD8CC]">
          <h3 class="text-base sm:text-lg font-black uppercase tracking-tight text-[#141413] truncate">${escapeHtml(p.title)}</h3>
          <p class="text-xs font-medium text-[#57554F] truncate mt-0.5">${escapeHtml(p.subtitle)}</p>
          <p class="text-xs text-[#57554F] line-clamp-1 mt-1">${escapeHtml(p.description)}</p>
        </div>
      </article>`;
  }).join('\n');

  const archiveCards = projectsWithAssets.map((p, idx) => {
    const mediaHtml = p._rasterAsset
      ? renderPicture({
          asset: p._rasterAsset,
          alt: p.alt,
          sizes: '(max-width: 639px) 84vw, 340px',
          className: 'w-full h-full object-cover object-center'
        })
      : `<img src="${p.coverImage}" alt="${escapeHtml(p.alt)}" width="1600" height="900" loading="lazy" decoding="async" class="w-full h-full object-cover object-center bg-[#141413]" />`;

    return `
      <article data-project-index="${idx}" class="snap-center shrink-0 w-[84vw] max-w-[340px] md:w-[270px] rounded-2xl bg-white border border-[#DDD8CC] overflow-hidden text-left shadow-sm cursor-pointer hover:border-[#141413] transition-colors">
        <div class="w-full aspect-[16/10] bg-[#EAE5D9] overflow-hidden">${mediaHtml}</div>
        <div class="p-4 flex flex-col gap-1">
          <h3 class="text-base font-black uppercase tracking-tight text-[#141413] truncate">${escapeHtml(p.title)}</h3>
          <p class="text-xs text-[#57554F] truncate">${escapeHtml(p.subtitle)}</p>
        </div>
      </article>`;
  }).join('\n');

  return {
    featuredSsr: `<div data-ssr-track class="flex gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory h-full items-center px-4 sm:px-6">${featuredCards}</div>`,
    archiveSsr: `<div data-ssr-archive class="flex gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory px-1 py-4 md:py-16 md:justify-start lg:justify-center items-center h-full">${archiveCards}</div>`
  };
}

function generateHostingConfigs() {
  let host = 'PASTE_YOUR_FINAL_DOMAIN_HERE';
  let isWwwCanonical = false;
  try {
    const parsed = new URL(SITE_URL);
    host = parsed.hostname;
    isWwwCanonical = host.startsWith('www.');
  } catch (_) {}

  const apexHost = isWwwCanonical ? host.replace(/^www\./, '') : host;
  const wwwHost = isWwwCanonical ? host : `www.${host}`;
  const altHost = isWwwCanonical ? apexHost : wwwHost;

  // Netlify _headers
  const netlifyHeaders = `/assets/chunks/*
  Cache-Control: public, max-age=31536000, immutable

/assets/fonts/*
  Cache-Control: public, max-age=31536000, immutable

/assets/img/*
  Cache-Control: public, max-age=31536000, immutable

/assets/icons/*
  Cache-Control: public, max-age=31536000, immutable

/assets/*.js
  Cache-Control: public, max-age=31536000, immutable

/assets/*.css
  Cache-Control: public, max-age=31536000, immutable

/assets/Shubham-Tiwari-Resume.pdf
  Cache-Control: public, max-age=86400

/assets/og-image.jpg
  Cache-Control: public, max-age=86400

/sw.js
  Cache-Control: public, max-age=0, must-revalidate

/index.html
  Cache-Control: public, max-age=0, must-revalidate

/
  Cache-Control: public, max-age=0, must-revalidate

/404.html
  Cache-Control: public, max-age=300

/robots.txt
  Cache-Control: public, max-age=3600

/sitemap.xml
  Cache-Control: public, max-age=3600
`;
  fs.writeFileSync(path.join(DIST, '_headers'), netlifyHeaders);

  // Netlify _redirects
  const netlifyRedirects = `# Canonical HTTPS and host redirects derived from SITE_URL (${SITE_URL})
http://${host}/*  https://${host}/:splat  301!
http://${altHost}/*  https://${host}/:splat  301!
https://${altHost}/*  https://${host}/:splat  301!
`;
  fs.writeFileSync(path.join(DIST, '_redirects'), netlifyRedirects);

  // Root netlify.toml
  const netlifyToml = `[build]
  command = "npm run build"
  publish = "dist"

[[redirects]]
  from = "http://${host}/*"
  to = "https://${host}/:splat"
  status = 301
  force = true

[[redirects]]
  from = "http://${altHost}/*"
  to = "https://${host}/:splat"
  status = 301
  force = true

[[redirects]]
  from = "https://${altHost}/*"
  to = "https://${host}/:splat"
  status = 301
  force = true
`;
  fs.writeFileSync(path.join(ROOT, 'netlify.toml'), netlifyToml);

  // Root vercel.json
  const vercelJson = {
    buildCommand: 'npm run build',
    outputDirectory: 'dist',
    cleanUrls: true,
    trailingSlash: false,
    redirects: [
      {
        source: '/:path*',
        has: [{ type: 'host', value: altHost }],
        destination: `${SITE_URL}/:path*`,
        permanent: true
      }
    ],
    headers: [
      {
        source: '/assets/(chunks|fonts|img|icons)/(.*)',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }]
      },
      {
        source: '/assets/(app|styles)\\.[a-f0-9]+\\.(js|css)',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }]
      },
      {
        source: '/sw.js',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }]
      },
      {
        source: '/(.*)\\.html',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }]
      },
      {
        source: '/',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }]
      }
    ]
  };
  fs.writeFileSync(path.join(ROOT, 'vercel.json'), JSON.stringify(vercelJson, null, 2) + '\n');
}

async function main() {
  const startTime = Date.now();
  fs.rmSync(DIST, { recursive: true, force: true });

  const assetsDist = path.join(DIST, 'assets');
  const fontsDir = path.join(assetsDist, 'fonts');
  const imgDir = path.join(assetsDist, 'img');
  const iconsDir = path.join(assetsDist, 'icons');
  const projDir = path.join(assetsDist, 'projects');
  [DIST, assetsDist, fontsDir, imgDir, iconsDir, projDir].forEach(ensureDir);

  // 1. Copy Resume PDF + optimize OG Image
  fs.copyFileSync(path.join(ROOT, 'assets/Shubham-Tiwari-Resume.pdf'), path.join(assetsDist, 'Shubham-Tiwari-Resume.pdf'));
  await sharp(path.join(ROOT, 'assets/og-image.jpg'))
    .resize(1200, 630, { fit: 'cover' })
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(path.join(assetsDist, 'og-image.jpg'));

  // 2. Copy self-hosted Latin-only WOFF2 fonts
  fs.copyFileSync(
    path.join(ROOT, 'node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2'),
    path.join(fontsDir, 'plus-jakarta-sans-latin.woff2')
  );
  fs.copyFileSync(
    path.join(ROOT, 'node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2'),
    path.join(fontsDir, 'instrument-serif-latin-italic.woff2')
  );
  fs.copyFileSync(
    path.join(ROOT, 'node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2'),
    path.join(fontsDir, 'jetbrains-mono-latin.woff2')
  );

  // 3. Generate Favicons
  await generateFavicons(iconsDir);

  // 4. Optimize Images (AVIF + WebP + JPG/PNG fallbacks + responsive sizes + LQIP)
  const heroAsset = await processRasterImage({
    srcPath: path.join(ROOT, 'assets/shubham_portrait_cutout.png'),
    outDir: imgDir,
    baseName: 'hero-portrait',
    targetWidths: [480, 768, 1280, 1920],
    hasAlpha: true
  });

  const aboutBgAsset = await processRasterImage({
    srcPath: path.join(ROOT, 'assets/shubham_about_bg.jpg'),
    outDir: imgDir,
    baseName: 'about-bg',
    targetWidths: [480, 768, 1280, 1920],
    hasAlpha: false
  });

  const aboutFocusAsset = await processRasterImage({
    srcPath: path.join(ROOT, 'assets/shubham_about_focus.jpg'),
    outDir: imgDir,
    baseName: 'about-focus',
    targetWidths: [480, 768, 1280, 1920],
    hasAlpha: false
  });

  const projectsWithAssets = [];
  for (const proj of PROJECTS) {
    const srcImgPath = path.join(ROOT, proj.coverImage);
    if (proj.coverImage.endsWith('.svg')) {
      const outSvgName = path.basename(proj.coverImage);
      const rawSvg = fs.readFileSync(srcImgPath, 'utf8').replace(/>\s+</g, '><').trim();
      fs.writeFileSync(path.join(projDir, outSvgName), rawSvg);
      projectsWithAssets.push({
        ...proj,
        coverImage: `assets/projects/${outSvgName}`,
        dominantRgb: [0.1, 0.1, 0.1]
      });
    } else {
      const asset = await processRasterImage({
        srcPath: srcImgPath,
        outDir: imgDir,
        baseName: `project-${proj.imageKey}`,
        targetWidths: [480, 768, 1280, 1920],
        hasAlpha: false
      });
      projectsWithAssets.push({
        ...proj,
        coverImage: asset.variants.fallback[asset.widths[asset.widths.length - 1]],
        variants: { webp: asset.variants.webp, jpg: asset.variants.fallback },
        dominantRgb: asset.dominantRgb,
        lqip: asset.lqip,
        _rasterAsset: asset
      });
    }
  }

  // 5. Render <picture> elements, preload, SSR cards, JSON-LD, runtime config
  const heroSizes = '(max-width: 639px) 235px, (max-width: 767px) 320px, (max-width: 1023px) 370px, 410px';
  const heroPicture = renderPicture({
    asset: heroAsset,
    alt: 'Portrait of Shubham Tiwari, UI/UX Designer and Frontend Developer',
    sizes: heroSizes,
    className: 'w-full h-full object-contain object-bottom pointer-events-none select-none',
    eager: true,
    useLqip: false
  });
  const heroPreload = `<link rel="preload" as="image" type="image/avif" imagesrcset="${makeSrcset(heroAsset.variants.avif)}" imagesizes="${heroSizes}" fetchpriority="high">`;

  const aboutBgPicture = renderPicture({
    asset: aboutBgAsset,
    alt: 'Minimalist brutalist architectural horizon backdrop',
    sizes: '100vw',
    className: 'w-full h-full object-cover object-center',
    eager: false
  });

  const aboutFocusPicture = renderPicture({
    asset: aboutFocusAsset,
    imgId: 'sem-media-img',
    alt: 'Shubham Tiwari working on UI/UX design and frontend interfaces',
    sizes: '(max-width: 767px) 92vw, 70vw',
    className: 'w-full h-full object-cover rounded-xl transition-none',
    eager: false,
    extraStyle: 'transform: scale(1.02) translateZ(0); transform-origin: center; backface-visibility: hidden;'
  });

  const { featuredSsr, archiveSsr } = buildSsrProjectsHtml(projectsWithAssets);

  const clientProjects = projectsWithAssets.map(({ _rasterAsset, ...rest }) => rest);
  const portfolioConfigScript = `<script>window.__PORTFOLIO_CONFIG__=${JSON.stringify({
    siteUrl: SITE_URL,
    resumeLink: RESUME_LINK,
    formEndpoint: FORM_ENDPOINT,
    email: PERSON.email,
    projects: clientProjects
  })};</script>`;

  let htmlTemplate = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');
  htmlTemplate = htmlTemplate
    .replaceAll('{{SITE_URL}}', SITE_URL)
    .replaceAll('{{RESUME_LINK}}', RESUME_LINK)
    .replace('{{HERO_PRELOAD}}', heroPreload)
    .replace('{{JSON_LD}}', buildJsonLd())
    .replace('{{HERO_PICTURE}}', heroPicture)
    .replace('{{ABOUT_BG_PICTURE}}', aboutBgPicture)
    .replace('{{ABOUT_FOCUS_PICTURE}}', aboutFocusPicture)
    .replace('{{ABOUT_FOCUS_BLUR_SRC}}', aboutFocusAsset.lqip)
    .replace('{{FEATURED_PROJECTS_SSR}}', featuredSsr)
    .replace('{{ARCHIVE_PROJECTS_SSR}}', archiveSsr)
    .replace('{{PORTFOLIO_CONFIG_SCRIPT}}', portfolioConfigScript);

  // Write intermediate HTML for Tailwind scan + above-the-fold critical CSS scan
  const tempScanDir = path.join(ROOT, '.tmp-build');
  ensureDir(tempScanDir);
  const fullScanHtml = path.join(tempScanDir, 'full.html');
  const critScanHtml = path.join(tempScanDir, 'crit.html');
  fs.writeFileSync(fullScanHtml, htmlTemplate);

  // Above-the-fold snippet: header + hero section + noscript
  const heroEndIdx = htmlTemplate.indexOf('<!-- END: Hero Section -->');
  const aboveFoldHtml = heroEndIdx > 0 ? htmlTemplate.slice(0, heroEndIdx) : htmlTemplate.slice(0, 6000);
  fs.writeFileSync(critScanHtml, aboveFoldHtml);

  // 6. Compile Critical CSS & Full CSS via Tailwind v3 CLI + esbuild minification
  const twBin = path.join(ROOT, 'node_modules/tailwindcss/lib/cli.js');
  const critCssRawPath = path.join(tempScanDir, 'crit.css');
  const fullCssRawPath = path.join(tempScanDir, 'full.css');

  // Temporary critical CSS source importing base/utilities for above-the-fold scan
  const critInputCss = `@tailwind base;\n@tailwind components;\n@tailwind utilities;\n` + fs.readFileSync(path.join(SRC, 'css/critical-base.css'), 'utf8');
  const critInputPath = path.join(tempScanDir, 'crit-input.css');
  fs.writeFileSync(critInputPath, critInputCss);

  // Full CSS merges critical-base.css + tailwind.css (avoiding duplicating @font-face in full stylesheet since inline critical CSS already declares them)
  const fullCssContent = fs.readFileSync(path.join(SRC, 'css/tailwind.css'), 'utf8');
  const fullInputPath = path.join(tempScanDir, 'full-input.css');
  fs.writeFileSync(fullInputPath, fullCssContent);

  const critTwConfigPath = path.join(tempScanDir, 'tailwind.crit.cjs');
  fs.writeFileSync(critTwConfigPath, `const base = require(${JSON.stringify(path.join(ROOT, 'tailwind.config.cjs'))});\nmodule.exports = { ...base, plugins: [] };\n`);

  execFileSync(process.execPath, [
    twBin,
    '-c', critTwConfigPath,
    '-i', critInputPath,
    '-o', critCssRawPath,
    '--content', `${critScanHtml}`,
    '--minify'
  ], { stdio: 'inherit' });

  execFileSync(process.execPath, [
    twBin,
    '-c', path.join(ROOT, 'tailwind.config.cjs'),
    '-i', fullInputPath,
    '-o', fullCssRawPath,
    '--content', `${fullScanHtml},${path.join(SRC, 'js/*.js')}`,
    '--minify'
  ], { stdio: 'inherit' });

  const critCssMin = (await esbuild.transform(fs.readFileSync(critCssRawPath, 'utf8'), { loader: 'css', minify: true })).code.trim();
  const fullCssMin = (await esbuild.transform(fs.readFileSync(fullCssRawPath, 'utf8'), { loader: 'css', minify: true })).code.trim();

  const fullCssHash = crypto.createHash('sha256').update(fullCssMin).digest('hex').slice(0, 8);
  const fullCssFilename = `styles.${fullCssHash}.css`;
  fs.writeFileSync(path.join(assetsDist, fullCssFilename), fullCssMin);

  // 7. Bundle & Code-Split JS with esbuild
  const jsResult = await esbuild.build({
    entryPoints: [path.join(SRC, 'js/app.js')],
    outdir: assetsDist,
    bundle: true,
    splitting: true,
    format: 'esm',
    target: ['es2020'],
    minify: true,
    treeShaking: true,
    entryNames: '[name].[hash]',
    chunkNames: 'chunks/[name].[hash]',
    metafile: true
  });

  const outKeys = Object.keys(jsResult.metafile.outputs);
  const mainJsOut = outKeys.find((k) => /assets[/\\]app\.[A-Z0-9]+\.js$/i.test(k));
  const mainJsRel = mainJsOut ? path.relative(DIST, mainJsOut).replace(/\\/g, '/') : 'assets/app.js';

  // 8. Finalize & Minify index.html and 404.html
  const finalHtmlRaw = htmlTemplate
    .replace('{{CRITICAL_CSS}}', critCssMin)
    .replaceAll('{{FULL_CSS_HREF}}', `assets/${fullCssFilename}`)
    .replace('{{MAIN_JS_HREF}}', mainJsRel);

  const finalHtmlMin = await minifyHtml(finalHtmlRaw, {
    collapseWhitespace: true,
    conservativeCollapse: true,
    removeComments: true,
    minifyJS: false,
    minifyCSS: false
  });
  fs.writeFileSync(path.join(DIST, 'index.html'), finalHtmlMin);

  const notFoundRaw = fs.readFileSync(path.join(SRC, '404.html'), 'utf8');
  const notFoundMin = await minifyHtml(notFoundRaw, {
    collapseWhitespace: true,
    removeComments: true,
    minifyCSS: true
  });
  fs.writeFileSync(path.join(DIST, '404.html'), notFoundMin);

  // 9. Generate robots.txt, sitemap.xml, manifest.webmanifest, sw.js
  fs.writeFileSync(
    path.join(DIST, 'robots.txt'),
    `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`
  );

  fs.writeFileSync(
    path.join(DIST, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${SITE_URL}/</loc>\n    <lastmod>${LASTMOD}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>1.0</priority>\n  </url>\n</urlset>\n`
  );

  fs.copyFileSync(path.join(SRC, 'manifest.webmanifest'), path.join(DIST, 'manifest.webmanifest'));

  const precacheList = [
    '/',
    '/index.html',
    '/manifest.webmanifest',
    `/assets/${fullCssFilename}`,
    `/${mainJsRel}`,
    '/assets/fonts/plus-jakarta-sans-latin.woff2',
    '/assets/fonts/instrument-serif-latin-italic.woff2',
    '/assets/fonts/jetbrains-mono-latin.woff2',
    '/assets/icons/favicon.svg'
  ];
  const swBuildHash = crypto.createHash('sha256').update(finalHtmlMin + fullCssHash + mainJsRel).digest('hex').slice(0, 10);
  const swSrc = fs.readFileSync(path.join(SRC, 'sw.js'), 'utf8')
    .replace('{{CACHE_VERSION}}', swBuildHash)
    .replace('{{PRECACHE_URLS}}', JSON.stringify(precacheList));
  const swMin = (await esbuild.transform(swSrc, { loader: 'js', minify: true })).code;
  fs.writeFileSync(path.join(DIST, 'sw.js'), swMin);

  // 10. Hosting configs (netlify.toml, vercel.json, _headers, _redirects)
  generateHostingConfigs();

  fs.rmSync(tempScanDir, { recursive: true, force: true });

  // 11. Build-time SEO & Domain Hygiene Validation
  const filesToAudit = ['index.html', '404.html', 'robots.txt', 'sitemap.xml', 'manifest.webmanifest', 'sw.js'];
  const forbidden = ['localhost', '127.0.0.1', 'shubhamtiwari.live', 'behance'];
  for (const rel of filesToAudit) {
    const content = fs.readFileSync(path.join(DIST, rel), 'utf8').toLowerCase();
    for (const term of forbidden) {
      if (content.includes(term)) {
        throw new Error(`Forbidden reference "${term}" found in built dist/${rel}`);
      }
    }
  }

  // Output size report
  const heroMinAvif = fs.statSync(path.join(DIST, heroAsset.variants.avif[480])).size;
  const heroMaxAvif = fs.statSync(path.join(DIST, heroAsset.variants.avif[heroAsset.widths[heroAsset.widths.length - 1]])).size;
  console.log(`\nBuild complete in ${Date.now() - startTime}ms -> dist/`);
  console.log(`- index.html: ${(Buffer.byteLength(finalHtmlMin) / 1024).toFixed(1)} KB (critical CSS: ${(Buffer.byteLength(critCssMin) / 1024).toFixed(1)} KB inline)`);
  console.log(`- ${fullCssFilename}: ${(Buffer.byteLength(fullCssMin) / 1024).toFixed(1)} KB`);
  console.log(`- ${mainJsRel}: ${(fs.statSync(path.join(DIST, mainJsRel)).size / 1024).toFixed(1)} KB`);
  console.log(`- Hero AVIF: ${(heroMinAvif / 1024).toFixed(1)} KB (480w) / ${(heroMaxAvif / 1024).toFixed(1)} KB (800w)`);
  console.log('- JS Chunks:');
  for (const [outFile, info] of Object.entries(jsResult.metafile.outputs)) {
    console.log(`    ${path.relative(DIST, outFile)}: ${(info.bytes / 1024).toFixed(1)} KB`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

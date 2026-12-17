// ============================================================================
// TOP-LEVEL PORTFOLIO CONFIGURATION
// Update SITE_URL before deploying to production, then run: npm run build
// ============================================================================
export const SITE_URL = "https://PASTE_YOUR_FINAL_DOMAIN_HERE"; // used for canonical, sitemap, OG and schema

// Resume PDF path (attached resume in /assets) or external Google Drive URL
export const RESUME_LINK = "assets/Shubham-Tiwari-Resume.pdf";

// Optional Formspree / EmailJS POST endpoint (leave "" to use mailto fallback)
export const FORM_ENDPOINT = "";

export const PERSON = {
  name: "Shubham Tiwari",
  jobTitle: "UI/UX Designer & Frontend Developer",
  email: "Shubhamtiwariinbox@gmail.com",
  locality: "Ludhiana",
  region: "Punjab",
  country: "IN",
  alumniOf: "Chandigarh University",
  knowsAbout: [
    "UI/UX Design",
    "Figma",
    "React",
    "TypeScript",
    "Web Design"
  ],
  sameAs: [
    "https://github.com/helloshubhamtiwari",
    "https://www.linkedin.com/in/shubamtiwari-dev"
  ]
};

export const PROJECTS = [
  {
    id: "evify",
    title: "EVify — EV Assistant",
    subtitle: "Smart EV Charging & Driving App",
    imageKey: "evify",
    coverImage: "assets/projects/evify-cover.jpg",
    link: "",
    alt: "EVify Smart EV Charging and Driving Assistant mobile app UI showing station discovery map and live battery telemetry",
    description: "Designed a comprehensive mobile application for electric vehicle owners to find charging stations, track charging status, and optimize driving routes with a focus on accessibility and seamless UX.",
    deliverables: [
      "Station Discovery Map",
      "Live Charging Telemetry",
      "Route Optimization Flow",
      "Accessible Mobile Design System"
    ],
    tools: ["Figma", "Prototyping", "User Research", "Design Systems"],
    stats: "Focused on accessibility, intuitive route planning, and real-time charging clarity."
  },
  {
    id: "aurafin",
    title: "Aurafin Platform",
    subtitle: "Financial Management UI/UX",
    imageKey: "aurafin",
    coverImage: "assets/projects/aurafin-cover.svg",
    link: "",
    alt: "Aurafin Financial Management Platform dashboard UI showing liquidity telemetry and cashflow charts",
    description: "Developed UI/UX design for a modern financial management platform, focusing on intuitive dashboards, clear data visualization, and smooth user flows for complex financial operations.",
    deliverables: [
      "Executive Financial Dashboard",
      "Data Visualization System",
      "Simplified Transaction Flows",
      "Responsive Web Interface"
    ],
    tools: ["Figma", "Wireframing", "Interaction Design", "Design Systems"],
    stats: "Streamlined complex financial workflows into clean, scannable visual hierarchies."
  },
  {
    id: "shipfinex-dubai",
    title: "Shipfinex Dubai",
    subtitle: "Fintech UI/UX Internship",
    imageKey: "shipfinex",
    coverImage: "assets/projects/shipfinex-dubai-cover.jpg",
    link: "",
    alt: "Shipfinex Dubai Fintech Platform UI/UX internship case study showcasing fintech product workflows",
    description: "Completed a 6-month UI/UX internship at Shipfinex Dubai, a fintech company. Designed platform interfaces focusing on usability and visual consistency while collaborating with cross-functional teams.",
    deliverables: [
      "Platform Interface Design",
      "Wireframing & Prototyping",
      "Iterative User Feedback Loops",
      "Visual Consistency Audit"
    ],
    tools: ["Figma", "Prototyping", "User Testing", "Design Systems"],
    stats: "Sep 2025 – Mar 2026 • Recognized for punctuality, dedication, and inquisitive problem solving."
  },
  {
    id: "personal-portfolio",
    title: "Personal Portfolio Website",
    subtitle: "TypeScript Portfolio Experience",
    imageKey: "portfolio",
    coverImage: "assets/projects/portfolio-cover.jpg",
    link: "",
    alt: "Personal Portfolio Website monochrome editorial UI and TypeScript frontend architecture",
    description: "A modern, responsive portfolio website showcasing design and frontend engineering work. Built with TypeScript for clean architecture, smooth animations, and optimized performance.",
    deliverables: [
      "Responsive Grid Architecture",
      "TypeScript Interactive Components",
      "Smooth Motion System",
      "Performance Optimization"
    ],
    tools: ["TypeScript", "React", "HTML5 / CSS3", "Figma"],
    stats: "Bridging design thinking with production-ready frontend development."
  },
  {
    id: "design-systems-lab",
    title: "Design Systems Lab",
    subtitle: "Tokens, Wireframes & Interaction Design",
    imageKey: "design-systems",
    coverImage: "assets/projects/design-systems-cover.svg",
    link: "",
    alt: "Design Systems Lab displaying modular color tokens, typography scales, and wireframe components",
    description: "Reusable UI component libraries, typography scales, and research-backed prototyping workflows bridging Figma design systems with React and TypeScript implementation.",
    deliverables: [
      "Design Token Architecture",
      "Interactive Prototypes",
      "Usability Validation"
    ],
    tools: ["Figma", "Sketch", "Illustrator", "React"],
    stats: "Figma • Sketch • Photoshop • Illustrator • TypeScript • React"
  }
];

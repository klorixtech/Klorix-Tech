// KLORIX TECH — Static SEO Landing Pages & Sitemap Generator
// Generates clean, non-hash, crawler-readable HTML landing pages (with full meta tags,
// OpenGraph cards, Schema.org JSON-LD, semantic content, FAQs & internal links) for BOTH
// root (GitHub Pages: https://klorixtech.com/...) AND /public/ (Vite/Vercel builds).

import fs from 'node:fs';
import path from 'node:path';

const DOMAIN = 'https://klorixtech.com';
const TODAY = '2026-12-22';
const OG_IMAGE = `${DOMAIN}/assets/aistudio/Logo_3bc2080d.png`;
const FAVICON = `${DOMAIN}/assets/aistudio/KLogo_8b62477f.png`;

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const PAGES = [
  // === HUB PAGES ===
  {
    path: 'tools',
    freq: 'weekly',
    pri: '0.95',
    badge: 'FREE & PRO TOOLS',
    title: 'Free & Pro Tools — Keyword Research, CV Maker, Reels & QR Studio | KLORIX TECH',
    h1: 'KLORIX Free & Pro Online Tools',
    description:
      'Use KLORIX Free Keyword Research Tool, CV & Resume Maker, Animated Reels Maker Studio, QR Code Studio, KLORIX Panel, and KLORIX Stock — built for creators, marketers, and freelancers in Bangladesh & worldwide.',
    keywords: 'KLORIX Tools, Free Keyword Research Tool, Free CV Maker Bangladesh, Animated Reels Maker, Free QR Code Generator, KLORIX Panel, KLORIX Stock, ক্লোরিক্স টুলস',
    ctaLabel: 'Open All Tools Hub →',
    ctaUrl: `${DOMAIN}/#/tools`,
    highlights: [
      'KLORIX Free Keyword Research Tool — Live Google, YouTube, Shopping & News data with CSV export',
      'KLORIX CV & Resume Maker — 12 ATS templates, photo upload, AI Auto-Fill & PDF export',
      'KLORIX Reels Maker Studio — Bangla AI scripts & voice-to-animated 1080×1920 MP4 Reels',
      'KLORIX QR Code Studio — Direct offline QR, Full Contact Card (vCard), logo & dynamic tracking',
    ],
    schema: {
      '@type': 'CollectionPage',
      name: 'KLORIX TECH Tools',
      url: `${DOMAIN}/tools/`,
    },
  },
  {
    path: 'services',
    freq: 'weekly',
    pri: '0.9',
    badge: 'DIGITAL AGENCY SERVICES',
    title: 'Digital Marketing, Design, Video, Web & App Services | KLORIX TECH',
    h1: 'KLORIX Agency Services',
    description:
      'Professional Digital Marketing (Meta & Google Ads from ৳1,000 + ৳40/ad), SEO, Graphic Design, Video Editing, Websites, School/College/University Management Systems, and Mobile/Desktop Apps.',
    keywords: 'KLORIX Services, Meta Ads Bangladesh, Google Ads Bangladesh, SEO Service BD, Graphic Design, Video Editing, Web Development, School Management System, App Development',
    ctaLabel: 'Explore & Order Services →',
    ctaUrl: `${DOMAIN}/#/services`,
    highlights: [
      'Digital Marketing: Meta Ads, Google Ads (min ৳1,000 + ৳40/ad), Technical SEO & Social Management',
      'Graphic Design: Logo & Brand Kit, YouTube Thumbnails, Banners, Mockups & Print Signage',
      'Video Editing: Reels/Shorts/TikTok, YouTube Promo, Vlog/Podcast & Motion Ad Commercials',
      'Web & Apps: Static/Dynamic Websites, E-Commerce, School/College/University ERP, Android/iOS & PC Apps',
    ],
    schema: {
      '@type': 'Service',
      name: 'KLORIX TECH Agency Services',
      areaServed: 'Worldwide',
      url: `${DOMAIN}/services/`,
    },
  },
  {
    path: 'products',
    freq: 'weekly',
    pri: '0.9',
    badge: 'DIGITAL STORE',
    title: 'Digital Products Store — Free Blogger Theme, Canva Pro & AI Tools | KLORIX TECH',
    h1: 'KLORIX Digital Products Store',
    description:
      'Download free Blogger portfolio themes with instant 1-click XML download and order verified Canva Pro, CapCut Pro, Gemini Pro, Adobe Creative Cloud, Figma Pro, and AI tools.',
    keywords: 'KLORIX Store, Free Blogger Portfolio Theme, Canva Pro BD, CapCut Pro, Gemini Pro, Adobe Creative Cloud, Figma Pro, AI Tools Bangladesh',
    ctaLabel: 'Browse Digital Store →',
    ctaUrl: `${DOMAIN}/#/products`,
    highlights: [
      'Dark Tech Portfolio — Free Blogger XML Theme (1-click instant download)',
      'AI Pro Subscriptions: Muse AI, Gemini Pro, Claude API passes',
      'Creative Licenses: Canva Pro, CapCut Pro, Figma Pro, Adobe Creative Cloud',
      'Fast checkout via KLORIX Wallet or direct bKash / Nagad / Rocket',
    ],
    schema: {
      '@type': 'CollectionPage',
      name: 'KLORIX Digital Products Store',
      url: `${DOMAIN}/products/`,
    },
  },
  {
    path: 'members',
    freq: 'weekly',
    pri: '0.8',
    badge: 'CORE TEAM',
    title: 'Official Core Team & Portfolios | KLORIX TECH',
    h1: 'Official KLORIX TECH Core Team',
    description:
      'Meet the verified specialists, AI engineers, designers, video editors, marketers, and developers behind KLORIX TECH.',
    keywords: 'KLORIX Team, Tahasin Ahammed, KLORIX Members, Digital Agency Team Bangladesh',
    ctaLabel: 'View Official Team →',
    ctaUrl: `${DOMAIN}/#/members`,
    highlights: [
      'Verified KLORIX specialist portfolios with live project showcases',
      'Direct contact & project assignment through the KLORIX Desk',
    ],
    schema: { '@type': 'CollectionPage', name: 'KLORIX Core Team', url: `${DOMAIN}/members/` },
  },
  {
    path: 'community',
    freq: 'weekly',
    pri: '0.8',
    badge: 'CREATOR COMMUNITY',
    title: 'Community Creators & Specialists | KLORIX TECH',
    h1: 'KLORIX Community Portfolios',
    description:
      'Discover independent creators, freelancers, designers, and engineers who built their public portfolios on KLORIX TECH.',
    keywords: 'KLORIX Community, Freelancer Portfolio Bangladesh, Creator Network',
    ctaLabel: 'Open Community →',
    ctaUrl: `${DOMAIN}/#/community`,
    highlights: [
      'Public member portfolios built and customized live in KLORIX Studio',
      'Approved profiles automatically listed for client discovery',
    ],
    schema: { '@type': 'CollectionPage', name: 'KLORIX Community', url: `${DOMAIN}/community/` },
  },
  {
    path: 'certificates',
    freq: 'monthly',
    pri: '0.7',
    badge: 'VERIFICATION',
    title: 'Verify Official Certificates | KLORIX TECH',
    h1: 'KLORIX Certificate Verification Portal',
    description:
      'Instantly verify authentic course and training certificates issued by KLORIX TECH using the unique certificate ID.',
    keywords: 'KLORIX Certificate Verify, Course Certificate Verification Bangladesh',
    ctaLabel: 'Verify a Certificate →',
    ctaUrl: `${DOMAIN}/#/certificates`,
    highlights: [
      'Instant authenticity check by unique certificate code',
      'Printable official verification view for recruiters & employers',
    ],
    schema: { '@type': 'WebPage', name: 'KLORIX Certificate Verification', url: `${DOMAIN}/certificates/` },
  },

  // === INDIVIDUAL TOOL PAGES (All 6 KLORIX Tools) ===
  {
    path: 'tools/keyword-research',
    freq: 'weekly',
    pri: '0.95',
    badge: 'FREE IN-HOUSE TOOL',
    title: 'Free Keyword Research Tool (Google, YouTube & SEO) | KLORIX TECH',
    h1: 'KLORIX Free Keyword Research Tool',
    description:
      'Discover real live keywords from Google Web, YouTube, Shopping & News with 12-month trend data, Search Intent, Keyword Difficulty (KD), CPC estimates, Topic Clusters, and 1-click CSV export — 100% Free with zero API keys.',
    keywords: 'Free Keyword Research Tool, KLORIX Keyword Research, Google Keyword Tool Free, YouTube Keyword Research, SEO Keyword Finder Bangladesh, ফ্রি কিওয়ার্ড রিসার্চ টুল, ক্লোরিক্স কিওয়ার্ড রিসার্চ',
    ctaLabel: 'Launch Keyword Research Tool →',
    ctaUrl: `${DOMAIN}/#/tool/tool_inhouse_keyword_research`,
    highlights: [
      'Real-time multi-engine suggestions: Google Web, YouTube, Shopping & News',
      '12-month trend signals, LSI variations & Topic Cluster grouping',
      'Search Intent, Difficulty (KD), CPC estimates & Quick-Win opportunities',
      'Deep A–Z keyword expansion with 1-click CSV download — 100% Free',
    ],
    faq: [
      { q: 'Is KLORIX Keyword Research Tool completely free?', a: 'Yes, it is 100% free with zero API keys needed — just sign in with your free KLORIX account.' },
      { q: 'Which search engines does it support?', a: 'It pulls live suggestions from Google Web, YouTube, Shopping, and News.' },
    ],
    schema: {
      '@type': 'SoftwareApplication',
      name: 'KLORIX Free Keyword Research Tool',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      url: `${DOMAIN}/tools/keyword-research/`,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'BDT' },
    },
  },
  {
    path: 'tools/cv-maker',
    freq: 'weekly',
    pri: '0.95',
    badge: 'FREE IN-HOUSE TOOL',
    title: 'Free CV & Resume Maker Online (12 ATS Templates & AI) | KLORIX TECH',
    h1: 'KLORIX CV & Resume Maker',
    description:
      'Create a crisp 1-page A4 CV or Resume online with 12 modern & ATS-friendly templates, live photo cropping, Gemini AI Auto-Fill (3 free uses), and instant PNG & PDF export — 100% Free.',
    keywords: 'Free CV Maker Online, ATS Resume Builder Bangladesh, KLORIX CV Maker, PDF CV Generator, Free Resume Maker BD, সিভি মেকার, ফ্রি সিভি বানানোর ওয়েবসাইট',
    ctaLabel: 'Launch CV & Resume Maker →',
    ctaUrl: `${DOMAIN}/#/tool/tool_inhouse_cv_maker`,
    highlights: [
      '12 modern, executive & ATS-friendly 1-page A4 CV templates',
      'Interactive photo crop & face-position adjuster',
      'AI Auto-Fill & Smart Rewrite (3 free uses per Gmail account)',
      'Instant high-resolution PNG and print-ready A4 PDF export',
    ],
    faq: [
      { q: 'Can I download my CV as PDF for free?', a: 'Yes, both PNG and print-ready 1-page A4 PDF exports are 100% free with no watermark.' },
      { q: 'Are the templates ATS-friendly?', a: 'Yes, KLORIX CV Maker includes clean ATS-friendly layouts alongside modern visual templates.' },
    ],
    schema: {
      '@type': 'SoftwareApplication',
      name: 'KLORIX CV & Resume Maker',
      applicationCategory: 'ProductivityApplication',
      operatingSystem: 'Web',
      url: `${DOMAIN}/tools/cv-maker/`,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'BDT' },
    },
  },
  {
    path: 'tools/reels-maker',
    freq: 'weekly',
    pri: '0.95',
    badge: 'FREE IN-HOUSE TOOL',
    title: 'Free Animated Reels Maker Studio (Bangla AI & MP4 Export) | KLORIX TECH',
    h1: 'KLORIX Reels Maker Studio',
    description:
      'Generate viral Bangla Story or Comparison Reels scripts with AI, upload your voiceover audio, auto-sync animated characters & word-highlighted captions, and export crisp 1080×1920 MP4 videos free.',
    keywords: 'KLORIX Reels Maker, Animated Reels Generator, Bangla Reels Maker, Voice to Animated Video, Word Highlight Captions, রিলস মেকার স্টুডিও, ক্লোরিক্স রিলস মেকার',
    ctaLabel: 'Launch Reels Maker Studio →',
    ctaUrl: `${DOMAIN}/#/tool/tool_inhouse_reels_maker`,
    highlights: [
      'Story & Comparison animated vertical video modes (9:16)',
      'Auto-synced animated characters & word-highlighted captions',
      'Bangla & English voiceover audio support',
      'Direct 1080×1920 HD MP4 Reels & Shorts export',
    ],
    faq: [
      { q: 'What video resolution does Reels Maker export?', a: 'It exports vertical 1080×1920 HD MP4 videos ready for Facebook Reels, YouTube Shorts, and TikTok.' },
    ],
    schema: {
      '@type': 'SoftwareApplication',
      name: 'KLORIX Reels Maker Studio',
      applicationCategory: 'MultimediaApplication',
      operatingSystem: 'Web',
      url: `${DOMAIN}/tools/reels-maker/`,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'BDT' },
    },
  },
  {
    path: 'tools/qr-code-studio',
    freq: 'weekly',
    pri: '0.95',
    badge: 'FREE IN-HOUSE TOOL',
    title: 'Free QR Code Generator with Logo, Contact Card (vCard) & Dynamic QR | KLORIX TECH',
    h1: 'KLORIX QR Code Studio',
    description:
      'Create free direct QR codes for URLs, text, WhatsApp, Wi-Fi, or Full Contact Cards (vCard) with custom logo, colors, frames, HD PNG/SVG export — plus optional dynamic tracking QR codes.',
    keywords: 'Free QR Code Generator, QR Code with Logo, vCard Contact QR Code, Dynamic QR Code Bangladesh, KLORIX QR Code Studio, ফ্রি কিউআর কোড জেনারেটর',
    ctaLabel: 'Launch QR Code Studio →',
    ctaUrl: `${DOMAIN}/#/tool/tool_inhouse_qr_studio`,
    highlights: [
      'Simple Direct Mode: permanent scannable QR codes with zero forced redirect URLs',
      'Full Contact Card (vCard): save name, phone, email, company, address & website in one scan',
      'Custom center logo upload, modern colors, shapes & mobile-responsive design',
      'Optional Advanced Dynamic Mode with editable destination & scan count + HD PNG/SVG download',
    ],
    faq: [
      { q: 'Do simple QR codes expire?', a: 'No. Simple Direct QR codes encode your data directly and work forever without any redirect.' },
      { q: 'Can I add my business logo inside the QR code?', a: 'Yes, upload any PNG/JPG logo directly in the studio and export crisp HD PNG or SVG.' },
    ],
    schema: {
      '@type': 'SoftwareApplication',
      name: 'KLORIX QR Code Studio',
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Web',
      url: `${DOMAIN}/tools/qr-code-studio/`,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'BDT' },
    },
  },
  {
    path: 'tools/klorix-panel',
    freq: 'weekly',
    pri: '0.9',
    badge: 'EXTERNAL PLATFORM',
    title: 'KLORIX Panel — SMM Panel for Facebook, YouTube, Instagram & TikTok',
    h1: 'KLORIX Panel — SMM Panel',
    description:
      'Dedicated social media marketing (SMM) panel by KLORIX TECH for followers, views, likes, and engagement packages across Facebook, YouTube, Instagram, and TikTok.',
    keywords: 'KLORIX Panel, SMM Panel Bangladesh, Social Media Marketing Panel BD, YouTube Views, Facebook Followers',
    ctaLabel: 'Open KLORIX Panel →',
    ctaUrl: 'https://klorixpanel.vercel.app/',
    secondaryLabel: 'View on KLORIX Tools',
    secondaryUrl: `${DOMAIN}/#/tool/tool_ext_klorix_panel`,
    highlights: [
      'Multi-platform packages for Facebook, YouTube, Instagram & TikTok',
      'Live order tracking inside a dedicated external portal',
      'Fast fulfillment for creators, pages & digital agencies',
    ],
    schema: {
      '@type': 'WebApplication',
      name: 'KLORIX Panel — SMM Panel',
      url: `${DOMAIN}/tools/klorix-panel/`,
    },
  },
  {
    path: 'tools/klorix-stock',
    freq: 'weekly',
    pri: '0.9',
    badge: 'EXTERNAL PLATFORM',
    title: 'KLORIX Stock — Adobe Stock Contributor Prep Studio',
    h1: 'KLORIX Stock — Adobe Stock Prep',
    description:
      'Dedicated creative preparation studio for Adobe Stock contributors — optimize, organize, and prepare images and videos faster for Adobe Stock submission.',
    keywords: 'KLORIX Stock, Adobe Stock Prep Tool, Stock Contributor Workflow, Metadata Optimization',
    ctaLabel: 'Open KLORIX Stock →',
    ctaUrl: 'https://klorix-stock.vercel.app/',
    secondaryLabel: 'View on KLORIX Tools',
    secondaryUrl: `${DOMAIN}/#/tool/tool_ext_klorix_stock`,
    highlights: [
      'Streamlined image & video preparation for Adobe Stock',
      'Contributor metadata & submission-ready workflow',
    ],
    schema: {
      '@type': 'WebApplication',
      name: 'KLORIX Stock — Adobe Stock Prep',
      url: `${DOMAIN}/tools/klorix-stock/`,
    },
  },

  // === SERVICE CATEGORY PAGES (All 22 Agency Services) ===
  {
    path: 'services/digital-marketing',
    freq: 'weekly',
    pri: '0.9',
    badge: 'AGENCY SERVICE',
    title: 'Digital Marketing, Meta Ads, Google Ads & SEO Services BD | KLORIX TECH',
    h1: 'Digital Marketing, Meta Ads, Google Ads & SEO',
    description:
      'Scale your business with KLORIX TECH Meta (Facebook) Ads & Google Ads starting from ৳1,000 minimum spend (+ ৳40/ad), Technical SEO sprints, and monthly social media management.',
    keywords: 'Facebook Ads Service Bangladesh, Meta Ads BD, Google Ads Campaign BD, Technical SEO Service, Social Media Management Bangladesh',
    ctaLabel: 'Order Digital Marketing →',
    ctaUrl: `${DOMAIN}/#/services`,
    highlights: [
      'Facebook & Meta Ads Campaign Setup — min ৳1,000 + ৳40/ad',
      'Google Ads (Search & YouTube) Campaign — min ৳1,000 + ৳40/ad',
      'Technical SEO & Google Ranking Sprint — ৳3,000 per site',
      'Monthly Social Media & Content Management — ৳8,500 per month',
    ],
    schema: { '@type': 'Service', name: 'KLORIX Digital Marketing Services', areaServed: 'Bangladesh', url: `${DOMAIN}/services/digital-marketing/` },
  },
  {
    path: 'services/graphic-design',
    freq: 'weekly',
    pri: '0.9',
    badge: 'AGENCY SERVICE',
    title: 'Graphic Design — Logo, Thumbnail, Banner & Packaging | KLORIX TECH',
    h1: 'Professional Graphic Design Services',
    description:
      'Custom Logo & Brand Identity Kits, YouTube Thumbnails, Social Post Packs, Banners, Posters, Product Mockups, Packaging, and Billboard/Print Signage by KLORIX TECH.',
    keywords: 'Graphic Design Bangladesh, Logo Design BD, YouTube Thumbnail Designer, Product Packaging Design, Banner Poster Design',
    ctaLabel: 'Order Graphic Design →',
    ctaUrl: `${DOMAIN}/#/services`,
    highlights: [
      'Logo Design & Brand Identity Kit — ৳1,500 per brand kit',
      'YouTube Thumbnail & Social Post Pack — ৳350 per design',
      'Banner, Poster & Flyer Design — ৳600 per design',
      'Product Mockup & Packaging — ৳1,200 | Billboard & Signage — ৳2,500',
    ],
    schema: { '@type': 'Service', name: 'KLORIX Graphic Design Services', areaServed: 'Worldwide', url: `${DOMAIN}/services/graphic-design/` },
  },
  {
    path: 'services/video-editing',
    freq: 'weekly',
    pri: '0.9',
    badge: 'AGENCY SERVICE',
    title: 'Video Editing — Reels, Shorts, YouTube & Motion Ads | KLORIX TECH',
    h1: 'Professional Video Editing & Motion Graphics',
    description:
      'High-retention editing for Instagram Reels, YouTube Shorts, TikTok, standard YouTube promos, vlogs, documentaries, podcasts, and motion graphic ad commercials.',
    keywords: 'Video Editing Service Bangladesh, Reels Editing BD, YouTube Video Editor, Motion Graphics Commercial',
    ctaLabel: 'Order Video Editing →',
    ctaUrl: `${DOMAIN}/#/services`,
    highlights: [
      'Reels, Shorts & TikTok Editing — ৳600 per reel',
      'Standard YouTube & Promo Video Editing — ৳1,800 per video',
      'Vlog, Documentary & Podcast Editing — ৳3,500 per episode',
      'Motion Graphics & Ad Commercial Video — ৳3,000 per commercial',
    ],
    schema: { '@type': 'Service', name: 'KLORIX Video Editing Services', areaServed: 'Worldwide', url: `${DOMAIN}/services/video-editing/` },
  },
  {
    path: 'services/web-development',
    freq: 'weekly',
    pri: '0.9',
    badge: 'AGENCY SERVICE',
    title: 'Web Development, E-Commerce & School/College Management Systems | KLORIX TECH',
    h1: 'Web Development & Management Systems',
    description:
      'Build static & full-stack websites, e-commerce online stores, and complete School, College, University, Hospital & Custom Business Management Systems.',
    keywords: 'Web Development Bangladesh, E-Commerce Website BD, School Management System, College Management System, University ERP',
    ctaLabel: 'Order Web / System Project →',
    ctaUrl: `${DOMAIN}/#/services`,
    highlights: [
      'Static Portfolio & Business Website — ৳6,000',
      'Dynamic Full-Stack Website & Admin Panel — ৳15,000',
      'E-Commerce Online Store Development — ৳18,000',
      'School (৳25,000), College (৳30,000), University (৳45,000) & Custom ERP (৳28,000)',
    ],
    schema: { '@type': 'Service', name: 'KLORIX Web & Management System Development', areaServed: 'Worldwide', url: `${DOMAIN}/services/web-development/` },
  },
  {
    path: 'services/app-development',
    freq: 'weekly',
    pri: '0.85',
    badge: 'AGENCY SERVICE',
    title: 'Android, iOS Mobile App & Windows Desktop Software Development | KLORIX TECH',
    h1: 'Mobile & Desktop App Development',
    description:
      'Custom Android & iOS mobile applications and Windows desktop PC software tailored for businesses, agencies, and institutions.',
    keywords: 'Mobile App Development Bangladesh, Android iOS App BD, Windows Desktop Software Development',
    ctaLabel: 'Order App Development →',
    ctaUrl: `${DOMAIN}/#/services`,
    highlights: [
      'Android & iOS Mobile App Development — ৳35,000 per app',
      'Windows / Desktop PC Application Development — ৳25,000 per software',
    ],
    schema: { '@type': 'Service', name: 'KLORIX Mobile & Desktop App Development', areaServed: 'Worldwide', url: `${DOMAIN}/services/app-development/` },
  },

  // === KEY DIGITAL PRODUCT PAGES ===
  {
    path: 'products/blogger-portfolio-theme',
    freq: 'monthly',
    pri: '0.9',
    badge: 'FREE TEMPLATE',
    title: 'Dark Tech Portfolio — Free Blogger XML Theme Download | KLORIX TECH',
    h1: 'Dark Tech Portfolio — Free Blogger Template',
    description:
      'Free modern Dark & Light mode Blogger XML portfolio theme for developers, AI engineers, designers & freelancers. Instant 1-click download with hero showcase, typing headline, skill bars & projects.',
    keywords: 'Free Blogger Portfolio Theme, Dark Tech Blogger Template, Portfolio XML Theme Free, ফ্রি ব্লগার পোর্টফোলিও থিম',
    ctaLabel: 'Get Free Blogger Theme →',
    ctaUrl: `${DOMAIN}/#/product/prod_blogger_portfolio_theme_free`,
    highlights: [
      '100% Free Blogger XML Theme with instant 1-click download',
      'Dark & Light mode toggle with modern responsive layout',
      'Hero portrait showcase, typing headline, skill bars & filterable projects',
      'Career timeline, social links, blog & contact section built in',
    ],
    schema: {
      '@type': 'Product',
      name: 'Dark Tech Portfolio — Blogger Template',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'BDT', availability: 'https://schema.org/InStock' },
      url: `${DOMAIN}/products/blogger-portfolio-theme/`,
    },
  },
  {
    path: 'products/ai-creative-subscriptions',
    freq: 'weekly',
    pri: '0.85',
    badge: 'DIGITAL STORE',
    title: 'Canva Pro, CapCut Pro, Gemini Pro, Figma & AI Tools | KLORIX TECH',
    h1: 'AI Pro & Creative Software Subscriptions',
    description:
      'Verified Canva Pro, CapCut Pro, Gemini Pro, Figma Pro Edu, Adobe Creative Cloud, Muse AI, and Claude API passes delivered securely by KLORIX TECH.',
    keywords: 'Canva Pro Bangladesh, CapCut Pro BD, Gemini Pro, Figma Pro Edu, Adobe Creative Cloud, Claude API',
    ctaLabel: 'Browse Subscriptions →',
    ctaUrl: `${DOMAIN}/#/products`,
    highlights: [
      'Canva Pro, CapCut Pro, Figma Pro Edu & Adobe Creative Cloud',
      'Muse AI 1M token, Gemini Pro & Claude API passes',
      'Instant ordering via KLORIX Wallet or bKash / Nagad / Rocket',
    ],
    schema: { '@type': 'CollectionPage', name: 'AI & Creative Subscriptions', url: `${DOMAIN}/products/ai-creative-subscriptions/` },
  },

  // === FOUNDER PORTFOLIO ===
  {
    path: 'portfolio/tahasin-ahammed',
    freq: 'weekly',
    pri: '0.85',
    badge: 'OFFICIAL CORE TEAM',
    title: 'Tahasin Ahammed — AI Engineer & Data Scientist | KLORIX TECH',
    h1: 'Tahasin Ahammed',
    description:
      'Official portfolio of Tahasin Ahammed — AI Engineer, Data Scientist, Robotics Specialist & Founder of Tiger Tronix at KLORIX TECH. Projects, skills, experience & contact.',
    keywords: 'Tahasin Ahammed, AI Engineer Bangladesh, Data Scientist, Robotics Specialist, KLORIX TECH, Tiger Tronix',
    ctaLabel: 'Open Interactive Portfolio →',
    ctaUrl: `${DOMAIN}/#/portfolio/tahasin-ahammed`,
    highlights: [
      'AI Engineering, Machine Learning, Deep Learning & Data Science',
      'Robotics & Hardware Automation — Founder of Tiger Tronix',
      'Full interactive portfolio with projects, skills & social profiles',
    ],
    schema: {
      '@type': 'Person',
      name: 'Tahasin Ahammed',
      jobTitle: 'AI Engineer & Data Scientist',
      url: `${DOMAIN}/portfolio/tahasin-ahammed/`,
      worksFor: { '@type': 'Organization', name: 'KLORIX TECH', url: `${DOMAIN}/` },
    },
  },
];

function renderStaticHtml(page) {
  const canonical = `${DOMAIN}/${page.path}/`;
  const relatedTools = [
    { label: 'Free Keyword Research', href: '/tools/keyword-research/' },
    { label: 'CV & Resume Maker', href: '/tools/cv-maker/' },
    { label: 'Reels Maker Studio', href: '/tools/reels-maker/' },
    { label: 'QR Code Studio', href: '/tools/qr-code-studio/' },
    { label: 'KLORIX Panel', href: '/tools/klorix-panel/' },
    { label: 'KLORIX Stock', href: '/tools/klorix-stock/' },
  ];
  const relatedServices = [
    { label: 'Digital Marketing & Ads', href: '/services/digital-marketing/' },
    { label: 'Graphic Design', href: '/services/graphic-design/' },
    { label: 'Video Editing', href: '/services/video-editing/' },
    { label: 'Web & Management Systems', href: '/services/web-development/' },
    { label: 'Mobile & Desktop Apps', href: '/services/app-development/' },
  ];
  const jsonLdGraph = [
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${DOMAIN}/` },
        ...page.path.split('/').map((seg, i, arr) => ({
          '@type': 'ListItem',
          position: i + 2,
          name: i === arr.length - 1 ? page.h1 : seg.replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase()),
          item: `${DOMAIN}/${arr.slice(0, i + 1).join('/')}/`,
        })),
      ],
    },
    page.schema,
  ];
  if (page.faq && page.faq.length) {
    jsonLdGraph.push({
      '@type': 'FAQPage',
      mainEntity: page.faq.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    });
  }

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${esc(page.title)}</title>
    <meta name="description" content="${esc(page.description)}" />
    <meta name="keywords" content="${esc(`${page.keywords}, Klorix Tech BD, KLORIX TECH BD, ক্লোরিক্স টেক বিডি`)}" />
    <meta name="author" content="KLORIX TECH" />
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
    <link rel="canonical" href="${esc(canonical)}" />
    <link rel="alternate" hreflang="en" href="${esc(canonical)}" />
    <link rel="alternate" hreflang="x-default" href="${esc(canonical)}" />
    <link rel="icon" type="image/png" href="${FAVICON}" />
    <meta property="og:site_name" content="KLORIX TECH" />
    <meta property="og:type" content="website" />
    <meta property="og:locale" content="en_US" />
    <meta property="og:locale:alternate" content="bn_BD" />
    <meta property="og:url" content="${esc(canonical)}" />
    <meta property="og:title" content="${esc(page.title)}" />
    <meta property="og:description" content="${esc(page.description)}" />
    <meta property="og:image" content="${OG_IMAGE}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(page.title)}" />
    <meta name="twitter:description" content="${esc(page.description)}" />
    <meta name="twitter:image" content="${OG_IMAGE}" />
    <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': jsonLdGraph })}</script>
    <style>
      *{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#f4f7fb;color:#0f172a;line-height:1.6}
      .wrap{max-width:980px;margin:0 auto;padding:24px 20px 64px}
      header{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding:16px 0;border-bottom:1px solid #dbe3ef}
      .brand{font-weight:800;font-size:18px;letter-spacing:.04em;color:#0284c7;text-decoration:none}
      nav a{color:#334155;text-decoration:none;font-size:14px;font-weight:600;margin-left:16px}nav a:hover{color:#0284c7}
      .card{margin-top:28px;background:#fff;border:1px solid #cbd5e1;border-radius:18px;padding:32px;box-shadow:0 8px 28px rgba(15,23,42,.05)}
      .badge{display:inline-block;font-size:11px;font-weight:800;letter-spacing:.16em;color:#0284c7;text-transform:uppercase}
      h1{margin:10px 0 12px;font-size:clamp(28px,4vw,42px);line-height:1.15;color:#0f172a}
      p.lead{font-size:16px;color:#475569;margin:0 0 24px;max-width:740px}
      .actions{display:flex;flex-wrap:wrap;gap:12px}
      .btn{display:inline-block;padding:13px 24px;border-radius:10px;background:#0284c7;color:#fff;font-weight:700;font-size:14px;text-decoration:none}
      .btn:hover{background:#0369a1}
      .btn-alt{background:#fff;color:#0f172a;border:1px solid #cbd5e1}.btn-alt:hover{border-color:#0284c7;color:#0284c7}
      ul.feat{margin:24px 0 0;padding-left:20px;color:#1e293b}ul.feat li{margin:8px 0}
      .faq{margin-top:28px;padding-top:20px;border-top:1px solid #e2e8f0}
      .faq h2{font-size:18px;margin:0 0 12px}
      .faq h3{font-size:15px;margin:14px 0 4px;color:#0f172a}.faq p{margin:0;color:#475569;font-size:14px}
      .links-grid{margin-top:28px;display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}
      .box{background:#fff;border:1px solid #dbe3ef;border-radius:14px;padding:18px}
      .box h2{margin:0 0 10px;font-size:14px;text-transform:uppercase;letter-spacing:.08em;color:#475569}
      .box a{display:block;color:#0284c7;text-decoration:none;font-size:14px;font-weight:600;padding:4px 0}.box a:hover{text-decoration:underline}
      footer{margin-top:36px;padding-top:18px;border-top:1px solid #dbe3ef;font-size:13px;color:#64748b;display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px}
      @media(prefers-color-scheme:dark){body{background:#060b16;color:#f1f5f9}.card,.box{background:#0d162b;border-color:#1e293b}h1,.faq h3{color:#f8fafc}p.lead,.faq p,nav a,footer{color:#94a3b8}ul.feat{color:#e2e8f0}header,footer,.faq{border-color:#1e293b}.btn-alt{background:#0d162b;color:#f8fafc;border-color:#334155}}
    </style>
  </head>
  <body>
    <div class="wrap">
      <header>
        <a class="brand" href="/">KLORIX TECH</a>
        <nav>
          <a href="/">Home</a>
          <a href="/services/">Services</a>
          <a href="/tools/">Tools</a>
          <a href="/products/">Products</a>
          <a href="/members/">Team</a>
          <a href="/certificates/">Certificates</a>
        </nav>
      </header>

      <main class="card">
        <span class="badge">${esc(page.badge)}</span>
        <h1>${esc(page.h1)}</h1>
        <p class="lead">${esc(page.description)}</p>
        <div class="actions">
          <a class="btn" href="${esc(page.ctaUrl)}">${esc(page.ctaLabel)}</a>
          ${page.secondaryUrl ? `<a class="btn btn-alt" href="${esc(page.secondaryUrl)}">${esc(page.secondaryLabel || 'Learn More')}</a>` : `<a class="btn btn-alt" href="/">Back to KLORIX Home</a>`}
        </div>
        <ul class="feat">
          ${page.highlights.map((h) => `<li>${esc(h)}</li>`).join('\n          ')}
        </ul>
        ${
          page.faq && page.faq.length
            ? `<section class="faq"><h2>Frequently Asked Questions</h2>${page.faq
                .map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`)
                .join('')}</section>`
            : ''
        }
      </main>

      <section class="links-grid">
        <div class="box">
          <h2>KLORIX Tools</h2>
          ${relatedTools.map((l) => `<a href="${l.href}">${esc(l.label)}</a>`).join('\n          ')}
        </div>
        <div class="box">
          <h2>KLORIX Services</h2>
          ${relatedServices.map((l) => `<a href="${l.href}">${esc(l.label)}</a>`).join('\n          ')}
        </div>
      </section>

      <footer>
        <span>© 2026 KLORIX TECH · klorixtech.com</span>
        <span><a href="/products/blogger-portfolio-theme/" style="color:inherit">Free Blogger Theme</a> · <a href="/portfolio/tahasin-ahammed/" style="color:inherit">Tahasin Ahammed</a></span>
      </footer>
    </div>
  </body>
</html>
`;
}

function writeFileEnsure(relPath, content) {
  const full = path.resolve(relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf8');
}

// Write all static SEO pages into BOTH root (GitHub Pages) AND public/ (Vite/Vercel)
for (const page of PAGES) {
  const html = renderStaticHtml(page);
  writeFileEnsure(path.join(page.path, 'index.html'), html);
  writeFileEnsure(path.join('public', page.path, 'index.html'), html);
}

// Write clean non-hash sitemap.xml into BOTH root AND public/
const sitemapEntries = [
  { loc: `${DOMAIN}/`, freq: 'daily', pri: '1.0' },
  ...PAGES.map((p) => ({ loc: `${DOMAIN}/${p.path}/`, freq: p.freq, pri: p.pri })),
];

const sitemapXml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...sitemapEntries.map(
    (u) =>
      `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${TODAY}</lastmod>\n    <changefreq>${u.freq}</changefreq>\n    <priority>${u.pri}</priority>\n  </url>`,
  ),
  '</urlset>',
  '',
].join('\n');

writeFileEnsure('sitemap.xml', sitemapXml);
writeFileEnsure(path.join('public', 'sitemap.xml'), sitemapXml);

console.log(`Generated ${PAGES.length} static SEO pages (root + public/) and updated sitemap.xml with ${sitemapEntries.length} clean URLs.`);

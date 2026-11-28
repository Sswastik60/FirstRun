import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, MotionConfig, useScroll, useTransform } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { useActiveSection } from '../lib/motion.js';
import './landing.css';

const ImmersiveScene = lazy(() => import('./ImmersiveScene.jsx'));

/**
 * Reusable directional reveal matching MotionSites easing cadence.
 */
function FadeIn({ children, delay = 0, duration = 0.7, x = 0, y = 28, className = '' }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, x, y }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Mouse-following magnetic container for focal 3D centerpiece and hero CTAs.
 */
function Magnet({ children, padding = 120, strength = 6, className = '' }) {
  const ref = useRef(null);
  const [offset, setOffset] = useState({ x: 0, y: 0, active: false });

  useEffect(() => {
    const media = window.matchMedia('(pointer: fine)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!media.matches || reduced.matches) return undefined;

    const handleMove = (e) => {
      const node = ref.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const distX = Math.abs(e.clientX - centerX);
      const distY = Math.abs(e.clientY - centerY);
      if (distX < rect.width / 2 + padding && distY < rect.height / 2 + padding) {
        setOffset({
          x: (e.clientX - centerX) / strength,
          y: (e.clientY - centerY) / strength,
          active: true,
        });
      } else {
        setOffset((prev) => (prev.active ? { x: 0, y: 0, active: false } : prev));
      }
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => window.removeEventListener('pointermove', handleMove);
  }, [padding, strength]);

  return (
    <div
      ref={ref}
      className={className}
      style={{
        transform: `translate3d(${offset.x.toFixed(1)}px, ${offset.y.toFixed(1)}px, 0)`,
        transition: offset.active
          ? 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)'
          : 'transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)',
        willChange: 'transform',
      }}
    >
      {children}
    </div>
  );
}

function StudioLink({ href = '/studio', onNavigate, children, className = 'lp-cta-primary', ...rest }) {
  const handleClick = useCallback(
    (e) => {
      if (!onNavigate || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
        return;
      }
      e.preventDefault();
      onNavigate(href);
    },
    [href, onNavigate],
  );

  return (
    <a className={className} href={href} onClick={handleClick} {...rest}>
      <span>{children}</span>
      <ArrowUpRight size={17} strokeWidth={2.2} aria-hidden="true" />
    </a>
  );
}

const CHAPTER_ITEMS = [
  { id: 'hero-slide', label: '01 Hero' },
  { id: 'showcase', label: '02 Signals' },
  { id: 'thesis', label: '03 Thesis' },
  { id: 'capabilities', label: '04 System' },
  { id: 'projects', label: '05 Live Demos' },
];

export function LandingNav({ onNavigate }) {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`lp-nav ${isScrolled ? 'is-scrolled' : ''}`}>
      <div className="lp-wrap lp-nav-inner">
        <a href="#top" className="lp-brand" aria-label="FirstRun home">
          <span className="lp-brand-mark" aria-hidden="true">
            <i />
            <i />
          </span>
          firstrun<span className="lp-brand-dot">.</span>
        </a>
        <nav className="lp-nav-links" aria-label="Primary sections">
          <a href="#showcase">Showcase</a>
          <a href="#thesis">Thesis</a>
          <a href="#capabilities">Capabilities</a>
          <a href="#projects">Projects</a>
        </nav>
        <StudioLink className="lp-nav-action" onNavigate={onNavigate}>
          Open Studio
        </StudioLink>
      </div>
    </header>
  );
}

export function LandingChapterRail() {
  const ids = useMemo(() => CHAPTER_ITEMS.map((c) => c.id), []);
  const activeId = useActiveSection(ids);

  return (
    <aside className="lp-rail" aria-label="Section navigation">
      <ul>
        {CHAPTER_ITEMS.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id === 'hero-slide' ? 'top' : item.id}`}
              className={activeId === item.id ? 'is-active' : ''}
              aria-current={activeId === item.id ? 'true' : undefined}
            >
              <span className="lp-rail-dot" aria-hidden="true" />
              <span className="lp-rail-label">{item.label}</span>
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}

export function LandingHero({ onNavigate, onRunHeroDemo }) {
  const heroRef = useRef(null);
  const progressRef = useRef(0);

  useEffect(() => {
    const node = heroRef.current;
    if (!node) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = node.getBoundingClientRect();
      const progress = Math.max(0, Math.min(1, -rect.top / Math.max(1, window.innerHeight)));
      progressRef.current = progress;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener('scroll', schedule, { passive: true });
    return () => {
      window.removeEventListener('scroll', schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <section id="hero-slide" ref={heroRef} className="lp-hero" aria-labelledby="hero-h">
        <div className="lp-world" aria-hidden="true">
          <Suspense fallback={<div className="immersive-scene" data-fallback="true" />}>
            <ImmersiveScene progressRef={progressRef} />
          </Suspense>
        </div>

        <div className="lp-wrap lp-hero-stage">
          <motion.div
            className="lp-hero-title-wrap"
            initial={{ opacity: 0, y: 36 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          >
            <h1 id="hero-h" className="lp-hero-heading">
              FIRST<span className="lp-heading-break"> </span>RUN
            </h1>
          </motion.div>

          <motion.div
            className="lp-hero-core"
            initial={{ opacity: 0, scale: 0.92, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <Magnet padding={160} strength={7} className="lp-hero-magnet">
              <img
                src="/assets/hero-3d-core.jpg"
                alt="FirstRun Studio 3D experiment optical core"
                className="lp-hero-core-img"
                width={900}
                height={900}
                decoding="async"
              />
            </Magnet>
          </motion.div>

          <div className="lp-hero-bottom">
            <motion.p
              className="lp-hero-caption"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.38, ease: [0.22, 1, 0.36, 1] }}
            >
              A LIVE EXPERIMENTATION STUDIO BUILT FOR TESTING REAL WEBPAGES WITH FLAGSMITH &amp; AI.
            </motion.p>

            <motion.div
              className="lp-hero-actions"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.48, ease: [0.22, 1, 0.36, 1] }}
            >
              <Magnet padding={60} strength={6}>
                <StudioLink onNavigate={onNavigate} className="lp-cta-primary">
                  Launch Studio
                </StudioLink>
              </Magnet>
              <button type="button" className="lp-cta-ghost" onClick={onRunHeroDemo}>
                <span>Try StreamFlix</span>
                <ArrowUpRight size={16} strokeWidth={2} aria-hidden="true" />
              </button>
            </motion.div>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}

const MARQUEE_ROW_ONE = [
  {
    type: 'media',
    tag: 'LIVE PROXY',
    title: 'CSP & Frame Header Stripping',
    img: '/assets/case-proxy.jpg',
  },
  {
    type: 'card',
    tag: 'VARIANT SPLIT',
    title: 'Control vs Variant B vs C',
    stat: '+24.8%',
    sub: 'Simulated Hero CTA Conversion Lift',
    bars: [42, 86, 63],
  },
  {
    type: 'media',
    tag: 'STREAMFLIX PRESET',
    title: 'Built-in Streaming Hero Lab',
    img: '/assets/case-streamflix.jpg',
  },
  {
    type: 'card',
    tag: 'F12 INSPECTOR',
    title: 'Direct DOM Style Overrides',
    stat: '0 Redeploys',
    sub: 'Edit copy, padding & contrast inline',
    bars: [68, 52, 91],
  },
];

const MARQUEE_ROW_TWO = [
  {
    type: 'media',
    tag: 'FLAGSMITH ENGINE',
    title: 'Deterministic Trait Bucketing',
    img: '/assets/case-variants.jpg',
  },
  {
    type: 'card',
    tag: 'BAYESIAN PROOF',
    title: 'Credible Interval Engine',
    stat: '94.2%',
    sub: 'Posterior confidence across exposures',
    bars: [38, 79, 94],
  },
  {
    type: 'media',
    tag: 'TOGGLE CORE',
    title: 'Instant Kill-Switch Control',
    img: '/assets/float-toggle.jpg',
  },
  {
    type: 'card',
    tag: 'SAFE SANDBOX',
    title: 'Zero Impact On Prod DOM',
    stat: 'SSRF Safe',
    sub: 'Private IP & metadata blocklists enforced',
    bars: [88, 74, 96],
  },
];

function MarqueeTile({ item }) {
  if (item.type === 'media') {
    return (
      <div className="lp-marquee-tile is-media">
        <img src={item.img} alt={item.title} decoding="async" />
        <div className="lp-marquee-overlay">
          <span>{item.tag}</span>
          <strong>{item.title}</strong>
        </div>
      </div>
    );
  }

  return (
    <div className="lp-marquee-tile is-card">
      <div className="lp-marquee-card-top">
        <span>{item.tag}</span>
        <b>{item.stat}</b>
      </div>
      <div className="lp-marquee-bars" aria-hidden="true">
        {item.bars.map((pct, i) => (
          <div key={i} className="lp-marquee-bar-track">
            <i style={{ width: `${pct}%` }} />
          </div>
        ))}
      </div>
      <div className="lp-marquee-card-foot">
        <strong>{item.title}</strong>
        <small>{item.sub}</small>
      </div>
    </div>
  );
}

export function LandingMarquee() {
  const sectionRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const rowOneX = useTransform(scrollYProgress, [0, 1], ['-18%', '4%']);
  const rowTwoX = useTransform(scrollYProgress, [0, 1], ['2%', '-20%']);

  return (
    <section id="showcase" ref={sectionRef} className="lp-marquee-section" aria-label="Live studio capabilities showcase">
      <div className="lp-marquee-viewport">
        <motion.div className="lp-marquee-track" style={{ x: rowOneX }}>
          {[...MARQUEE_ROW_ONE, ...MARQUEE_ROW_ONE].map((item, idx) => (
            <MarqueeTile key={`r1-${idx}`} item={item} />
          ))}
        </motion.div>

        <motion.div className="lp-marquee-track" style={{ x: rowTwoX }}>
          {[...MARQUEE_ROW_TWO, ...MARQUEE_ROW_TWO].map((item, idx) => (
            <MarqueeTile key={`r2-${idx}`} item={item} />
          ))}
        </motion.div>
      </div>
    </section>
  );
}

function ScrollChar({ char, progress, start, end }) {
  const opacity = useTransform(progress, [start, end], [0.22, 1]);
  return (
    <motion.span style={{ opacity }} aria-hidden="true">
      {char}
    </motion.span>
  );
}

function AnimatedThesisText({ text }) {
  const containerRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 0.82', 'end 0.32'],
  });

  const chars = useMemo(() => Array.from(text), [text]);
  const total = chars.length;

  return (
    <p ref={containerRef} className="lp-thesis-copy" aria-label={text}>
      {chars.map((char, idx) => {
        const start = (idx / total) * 0.85;
        const end = Math.min(1, start + 0.15);
        return (
          <ScrollChar
            key={`${idx}-${char}`}
            char={char}
            progress={scrollYProgress}
            start={start}
            end={end}
          />
        );
      })}
    </p>
  );
}

export function LandingThesis({ onNavigate }) {
  return (
    <section id="thesis" className="lp-thesis" aria-labelledby="thesis-h">
      <div className="lp-thesis-floats" aria-hidden="true">
        <FadeIn delay={0.1} x={-60} y={0} duration={0.85} className="lp-float lp-float-tl">
          <img src="/assets/float-prism.jpg" alt="" />
        </FadeIn>
        <FadeIn delay={0.18} x={60} y={0} duration={0.85} className="lp-float lp-float-tr">
          <img src="/assets/float-toggle.jpg" alt="" />
        </FadeIn>
        <FadeIn delay={0.22} x={-60} y={0} duration={0.85} className="lp-float lp-float-bl">
          <img src="/assets/float-toggle.jpg" alt="" />
        </FadeIn>
        <FadeIn delay={0.28} x={60} y={0} duration={0.85} className="lp-float lp-float-br">
          <img src="/assets/float-prism.jpg" alt="" />
        </FadeIn>
      </div>

      <div className="lp-wrap lp-thesis-inner">
        <FadeIn y={32}>
          <h2 id="thesis-h" className="lp-hero-heading lp-section-heading">
            WHY FIRSTRUN
          </h2>
        </FadeIn>

        <AnimatedThesisText text="Shipping blind is expensive. FirstRun snapshots any public URL through an SSRF-safe proxy, generates three Flagsmith-backed AI variants, lets you tune pixels visually in F12 mode, and measures Bayesian lift before a single line hits production." />

        <FadeIn delay={0.15} y={24}>
          <Magnet padding={60} strength={6}>
            <StudioLink onNavigate={onNavigate} className="lp-cta-primary">
              Enter the Studio
            </StudioLink>
          </Magnet>
        </FadeIn>
      </div>
    </section>
  );
}

const CAPABILITIES = [
  {
    num: '01',
    title: 'Live URL Proxy',
    desc: 'Inspect any public webpage safely server-side, rewrite relative assets with <base>, and strip restrictive frame or CSP headers for real-time experimentation.',
  },
  {
    num: '02',
    title: 'AI Variant Engine',
    desc: 'Analyze DOM structure, hero headlines, and conversion CTAs to synthesize distinct Control, Variant B, and Variant C directions in one click.',
  },
  {
    num: '03',
    title: 'F12 Visual Inspector',
    desc: 'Click straight inside the live proxied viewport to pick any DOM node, tweak typography, surface contrast, or spacing, and persist custom overrides.',
  },
  {
    num: '04',
    title: 'Flagsmith Control Sync',
    desc: 'Push split configurations and remote experiment keys straight to Flagsmith so visitors receive deterministic bucket assignments per identity.',
  },
  {
    num: '05',
    title: 'Bayesian Telemetry',
    desc: 'Monitor exposure counts, click conversions, credible intervals, and lift probabilities side-by-side without external analytics clutter.',
  },
];

export function LandingCapabilities() {
  return (
    <section id="capabilities" className="lp-capabilities" aria-labelledby="capabilities-h">
      <div className="lp-wrap lp-capabilities-inner">
        <FadeIn y={36}>
          <h2 id="capabilities-h" className="lp-capabilities-heading">
            CAPABILITIES
          </h2>
        </FadeIn>

        <div className="lp-capabilities-list">
          {CAPABILITIES.map((cap, idx) => (
            <FadeIn key={cap.num} delay={idx * 0.08} y={28}>
              <article className="lp-cap-row">
                <span className="lp-cap-num">{cap.num}</span>
                <div className="lp-cap-body">
                  <h3>{cap.title}</h3>
                  <p>{cap.desc}</p>
                </div>
              </article>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}

const PROJECTS = [
  {
    num: '01',
    category: 'BUILT-IN SANDBOX',
    title: 'StreamFlix Studio',
    href: '/studio?demo=streamflix',
    image: '/assets/case-streamflix.jpg',
    cards: [
      {
        label: 'VARIANT B / HERO COPY',
        metric: '+21.4% Lift',
        detail: 'Side-by-side streaming hero headline & CTA contrast comparison.',
      },
      {
        label: 'FLAGSMITH SPLIT',
        metric: '50 / 50 Active',
        detail: 'Zero-redeploy toggle state synced cleanly with deterministic IDs.',
      },
    ],
  },
  {
    num: '02',
    category: 'LIVE DOCS PROXY',
    title: 'Flagsmith Docs Lab',
    href: '/studio?demo=flagsmith-docs',
    image: '/assets/case-variants.jpg',
    cards: [
      {
        label: 'DOM SIGNAL TARGET',
        metric: '3 Variants Ready',
        detail: 'Developer onboarding quickstart CTA re-weighted dynamically.',
      },
      {
        label: 'F12 LIVE OVERRIDE',
        metric: '< 12ms Inject',
        detail: 'Safe HTML snapshot injection without modifying upstream docs.',
      },
    ],
  },
  {
    num: '03',
    category: 'CSP STRIPPER EDGE',
    title: 'Hacker News Live',
    href: '/studio?demo=hacker-news',
    image: '/assets/case-proxy.jpg',
    cards: [
      {
        label: 'SECURITY REWRITE',
        metric: 'XFO Bypassed',
        detail: 'Renders strict third-party headers cleanly inside sandboxed studio.',
      },
      {
        label: 'CONVERSION BAR',
        metric: 'Tracked Signal',
        detail: 'Injects sticky Flagsmith experiment bar directly above live content.',
      },
    ],
  },
];

function StackingProjectCard({ project, index, total, onNavigate }) {
  const containerRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'start start'],
  });

  const targetScale = 1 - (total - 1 - index) * 0.04;
  const scale = useTransform(scrollYProgress, [0, 1], [1, targetScale]);

  return (
    <div ref={containerRef} className="lp-project-slot">
      <motion.article
        className="lp-project-card"
        style={{
          scale,
          top: `calc(88px + ${index * 26}px)`,
        }}
      >
        <div className="lp-project-top">
          <div className="lp-project-meta">
            <span className="lp-project-num">{project.num}</span>
            <div>
              <span className="lp-project-tag">{project.category}</span>
              <h3>{project.title}</h3>
            </div>
          </div>

          <StudioLink
            href={project.href}
            onNavigate={onNavigate}
            className="lp-cta-project"
          >
            Live Project
          </StudioLink>
        </div>

        <div className="lp-project-grid">
          <div className="lp-project-specs">
            {project.cards.map((spec) => (
              <div key={spec.label} className="lp-project-spec-card">
                <div className="lp-spec-head">
                  <span>{spec.label}</span>
                  <strong>{spec.metric}</strong>
                </div>
                <p>{spec.detail}</p>
              </div>
            ))}
          </div>

          <div className="lp-project-media">
            <img src={project.image} alt={`${project.title} 3D visual showcase`} decoding="async" />
          </div>
        </div>
      </motion.article>
    </div>
  );
}

export function LandingProjects({ onNavigate }) {
  return (
    <section id="projects" className="lp-projects" aria-labelledby="projects-h">
      <div className="lp-wrap lp-projects-inner">
        <FadeIn y={36}>
          <h2 id="projects-h" className="lp-hero-heading lp-section-heading">
            PROJECTS
          </h2>
        </FadeIn>

        <div className="lp-projects-stack">
          {PROJECTS.map((project, idx) => (
            <StackingProjectCard
              key={project.num}
              project={project}
              index={idx}
              total={PROJECTS.length}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

export function LandingFooter({ onNavigate }) {
  return (
    <footer className="lp-footer">
      <div className="lp-wrap lp-footer-inner">
        <div className="lp-footer-top">
          <div>
            <h2>
              SHIP ON SIGNAL,
              <br />
              <span>NOT GUESSWORK.</span>
            </h2>
            <Magnet padding={50} strength={6}>
              <StudioLink onNavigate={onNavigate} className="lp-cta-primary">
                Launch Studio
              </StudioLink>
            </Magnet>
          </div>

          <a href="#top" className="lp-back-top">
            Back to top ↑
          </a>
        </div>

        <div className="lp-footer-bottom">
          <span className="lp-footer-brand">
            firstrun<span>.</span>
          </span>
          <small>Flagsmith Live Experimentation Workbench</small>
          <small>© 2026 FirstRun Studio</small>
        </div>
      </div>
    </footer>
  );
}

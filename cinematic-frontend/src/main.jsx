import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import Lenis from 'lenis';
import * as THREE from 'three';
import { ArrowUpRight, Layers, Sparkles } from 'lucide-react';
import BlueprintPreloader from './components/BlueprintPreloader.jsx';
import HudOverlay from './components/HudOverlay.jsx';
import { SubViewOverlay } from './components/ViewDrawerOverlays.jsx';
import { studioAudio } from './audio/ambientSynth.js';
import {
  ARCHITECTURE_PILLARS,
  SECTION_LINKS,
  STUDIO_URL,
  TELEMETRY_FEED,
  WORKFLOW_MODULES,
} from './data/studioData.js';
import './style.css';

const AlcheScene = lazy(() => import('./gl/AlcheScene.jsx'));

class GlErrorBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <div className="gl-fallback" /> : this.props.children;
  }
}

const FORK_TARGETS = [
  {
    id: 'pricing',
    label: 'SaaS Hero & CTA',
    variants: {
      control: {
        tag: 'CONTROL · 50%',
        headline: 'Deploy faster without downtime.',
        cta: 'Get started',
        lift: 'Baseline · 3.8% CVR',
      },
      variantB: {
        tag: 'VARIANT B · 25%',
        headline: 'Ship verified releases in one click.',
        cta: 'Start free live sandbox →',
        lift: '+21.4% lift · 96% CI',
      },
      variantC: {
        tag: 'VARIANT C · 25%',
        headline: 'Test UI changes before prod ever sees them.',
        cta: 'Launch interactive proxy',
        lift: '+14.8% lift · 89% CI',
      },
    },
  },
  {
    id: 'streamflix',
    label: 'StreamFlix (Example)',
    variants: {
      control: {
        tag: 'CONTROL · 50%',
        headline: 'Unlimited movies, TV shows, and more.',
        cta: 'Restart Membership',
        lift: 'Baseline · 4.1% CVR',
      },
      variantB: {
        tag: 'VARIANT B · 25%',
        headline: 'Watch anywhere tonight. Cancel anytime.',
        cta: 'Start 4K Trial Now →',
        lift: '+18.2% lift · 94% CI',
      },
      variantC: {
        tag: 'VARIANT C · 25%',
        headline: 'Your queue, ready on every screen.',
        cta: 'Continue Watching',
        lift: '+11.0% lift · 84% CI',
      },
    },
  },
];

function InteractiveEngineSimulator() {
  const [targetIdx, setTargetIdx] = useState(0);
  const [variantKey, setVariantKey] = useState('variantB');
  const currentTarget = FORK_TARGETS[targetIdx];
  const activeVar = currentTarget.variants[variantKey];

  return (
    <div className="sim-panel">
      <div className="sim-top">
        <span>INTERACTIVE VARIANT FORK</span>
        <div className="sim-target-pills">
          {FORK_TARGETS.map((t, idx) => (
            <button
              key={t.id}
              type="button"
              className={idx === targetIdx ? 'is-active' : ''}
              onClick={() => {
                studioAudio.playTick(620);
                setTargetIdx(idx);
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="sim-tabs" role="tablist" aria-label="Experiment variant preview">
        {[
          { k: 'control', l: 'Control' },
          { k: 'variantB', l: 'Variant B' },
          { k: 'variantC', l: 'Variant C' },
        ].map((item) => (
          <button
            key={item.k}
            type="button"
            role="tab"
            aria-selected={variantKey === item.k}
            className={variantKey === item.k ? 'is-active' : ''}
            onClick={() => {
              studioAudio.playTick(740);
              setVariantKey(item.k);
            }}
          >
            {item.l}
          </button>
        ))}
      </div>

      <motion.div
        key={`${targetIdx}-${variantKey}`}
        className="sim-preview-box"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="sim-meta-row">
          <span>{activeVar.tag}</span>
          <strong>{activeVar.lift}</strong>
        </div>
        <h4>{activeVar.headline}</h4>
        <div className="sim-cta-mock">{activeVar.cta}</div>
      </motion.div>

      <div className="sim-foot">
        <span>Synced via Flagsmith identity bucketing</span>
        <a href={STUDIO_URL}>
          Open full F12 studio <ArrowUpRight size={13} />
        </a>
      </div>
    </div>
  );
}

function OverviewScrollExperience({ activeStageIdx, onSelectStage, onJumpSection }) {
  const activeMod = WORKFLOW_MODULES[activeStageIdx] || WORKFLOW_MODULES[0];

  return (
    <main id="main" className="overview-main">
      {/* 01 HERO SECTION (0%..16%) */}
      <section id="top" className="sec-hero" aria-label="Hero showcase">
        <div className="hero-side-feed">
          <div className="hero-feed-head">
            <span>DISPATCH / LIVE TELEMETRY</span>
            <i className="pulse-dot" aria-hidden="true" />
          </div>
          <div className="hero-feed-list">
            {TELEMETRY_FEED.map((item) => (
              <div key={item.date} className="hero-feed-item">
                <div className="hero-feed-meta">
                  <span>{item.date}</span>
                  <span>{item.tag}</span>
                </div>
                <p>{item.text}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="hero-lower-copy">
          <p>
            Turn any public URL into an editable multi-variant sandbox powered by Flagsmith, AI synthesis, and Bayesian proof.
          </p>
          <div className="hero-cta-row">
            <a href={STUDIO_URL} className="hud-pill-btn is-primary">
              <span>Launch Live Studio</span>
              <ArrowUpRight size={14} />
            </a>
            <button
              type="button"
              className="hud-pill-btn"
              onClick={() => onJumpSection('workflow')}
            >
              <span>Explore Workflow ↓</span>
            </button>
          </div>
        </div>
      </section>

      {/* 02 CURVED 3D GALLERY WORKFLOW SECTION (16%..42%) */}
      <section id="workflow" className="sec-workflow" aria-label="FirstRun workflow stages">
        <div className="workflow-sticky-frame">
          <div className="workflow-header-tag">
            <span>02 / EXPERIMENT ARCHITECTURE</span>
            <b>ORBITAL STAGE VIEWPORT</b>
          </div>

          <div className="workflow-bottom-dock">
            <motion.div
              key={activeMod.id}
              className="workflow-active-caption"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="wf-cap-kicker">
                {activeMod.date} · {activeMod.kicker}
              </span>
              <h2>{activeMod.title}</h2>
              <p>{activeMod.summary}</p>
            </motion.div>

            <div className="workflow-index-bar" role="tablist" aria-label="Workflow stages">
              {WORKFLOW_MODULES.map((m, i) => (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-selected={i === activeStageIdx}
                  className={`wf-step-pill ${i === activeStageIdx ? 'is-active' : ''}`}
                  onClick={() => onSelectStage(i)}
                >
                  <span>{m.index}</span>
                  <small>{m.kicker.split('/')[1]?.trim()}</small>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 03 INVERTED WHITE BLUEPRINT THESIS & VISION SECTION (42%..63%) */}
      <section id="about" className="sec-about" aria-label="Why FirstRun">
        <div className="about-statement-stage">
          <motion.div
            className="about-bars"
            initial={{ opacity: 0, y: 36 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="inverted-line">
              <span>Stop shipping blind.</span>
            </div>
            <div className="inverted-line">
              <span>Fork any live webpage cleanly,</span>
            </div>
            <div className="inverted-line">
              <span>test on Flagsmith &amp; prove lift.</span>
            </div>
            <p className="about-subnote">
              Zero production risk · SSRF-guarded server proxy · Side-by-side variant inspection
            </p>
          </motion.div>
        </div>

        <div className="about-vision-stage">
          <div className="vision-quote-box">
            <span>Architect experiments</span>
            <span>that move metrics and prove truth.</span>
          </div>
        </div>
      </section>

      {/* 04 ENGINE ARCHITECTURE & LIVE VARIANT SIMULATOR (63%..84%) */}
      <section id="engine" className="sec-engine" aria-label="Core technology engine">
        <div className="engine-grid">
          <motion.div
            className="engine-left"
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            <span className="subview-eyebrow">04 / REAL-TIME SYSTEM</span>
            <h2>Everything built for high-velocity conversion proof.</h2>
            <div className="engine-pillars">
              {ARCHITECTURE_PILLARS.map((pillar) => (
                <article key={pillar.code} className="engine-pillar-row">
                  <div className="engine-pillar-head">
                    <span>{pillar.code}</span>
                    <b>{pillar.metric}</b>
                  </div>
                  <h3>{pillar.name}</h3>
                  <p>{pillar.description}</p>
                </article>
              ))}
            </div>
          </motion.div>

          <motion.div
            className="engine-right"
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          >
            <InteractiveEngineSimulator />
          </motion.div>
        </div>
      </section>

      {/* 05 LAUNCH PORTAL & MONUMENTAL FOOTER (84%..100%) */}
      <section id="launch" className="sec-launch" aria-label="Launch FirstRun Studio">
        <div className="launch-portal-frame">
          <span className="portal-tick tl">+</span>
          <span className="portal-tick tr">+</span>
          <span className="portal-tick bl">+</span>
          <span className="portal-tick br">+</span>

          <span className="subview-eyebrow">READY WHEN YOU ARE</span>
          <h2>Bring your URL into the studio.</h2>
          <p>
            Launch with any public webpage—or load built-in specimen targets like StreamFlix &amp; Docs—and sync real Flagsmith experiments live.
          </p>
          <div className="launch-actions">
            <a href={STUDIO_URL} className="launch-mega-btn">
              <span>Launch Studio</span>
              <ArrowUpRight size={22} />
            </a>
            <a href={`${STUDIO_URL}?demo=streamflix`} className="hud-pill-btn">
              <Sparkles size={13} />
              <span>Try StreamFlix Sandbox</span>
            </a>
          </div>
        </div>

        <footer className="mega-footer">
          <div className="mega-footer-grid">
            <div className="mega-footer-emblem" aria-hidden="true">
              <svg viewBox="0 0 140 124" width="120" height="106">
                <path d="M70 8L132 116H8L70 8Z" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" />
                <path d="M70 40L106 102H34L70 40Z" fill="#ffffff" />
              </svg>
            </div>
            <div className="mega-footer-cols">
              <div>
                <span>NAVIGATION</span>
                <a href="#top" onClick={(e) => { e.preventDefault(); onJumpSection('top'); }}>Overview</a>
                <a href="#workflow" onClick={(e) => { e.preventDefault(); onJumpSection('workflow'); }}>Workflow</a>
                <a href="#about" onClick={(e) => { e.preventDefault(); onJumpSection('about'); }}>About / Vision</a>
                <a href="#engine" onClick={(e) => { e.preventDefault(); onJumpSection('engine'); }}>Architecture</a>
              </div>
              <div>
                <span>WORKBENCH</span>
                <a href={STUDIO_URL}>Open Studio ↗</a>
                <a href={`${STUDIO_URL}?demo=streamflix`}>StreamFlix Specimen ↗</a>
                <a href={`${STUDIO_URL}?demo=flagsmith-docs`}>Flagsmith Docs Proxy ↗</a>
                <a href={`${STUDIO_URL}?demo=hacker-news`}>CSP Stripper Demo ↗</a>
              </div>
            </div>
          </div>

          <div className="mega-wordmark" aria-hidden="true">
            <span>FIRSTRUN</span>
          </div>
          <div className="mega-footer-legal">
            <span><Layers size={12} /> ARCHITECT EXPERIMENTS THAT PROVE TRUTH.</span>
            <span>© 2026 FirstRun Studio</span>
          </div>
        </footer>
      </section>
    </main>
  );
}

function App() {
  const [motionPaused, setMotionPaused] = useState(false);
  const [preloaderDone, setPreloaderDone] = useState(false);
  const [activeView, setActiveView] = useState('overview');
  const [activeSection, setActiveSection] = useState('top');
  const [isLightStage, setIsLightStage] = useState(false);
  const [activeStageIdx, setActiveStageIdx] = useState(0);

  const [roughness, setRoughness] = useState(0.08);
  const [noiseScale, setNoiseScale] = useState(0.42);
  const [quat, setQuat] = useState({ x: '-0.02', y: '-0.18', z: '-0.04', w: '0.98' });
  const [audioChoiceMade, setAudioChoiceMade] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);

  const scrollProgressRef = useRef(0);
  const userQuatRef = useRef(new THREE.Quaternion());
  const resetTickRef = useRef(0);
  const lenisRef = useRef(null);

  // Smooth Lenis scroll driver + Scroll progress synchronization
  useEffect(() => {
    if (activeView !== 'overview') {
      window.scrollTo({ top: 0, behavior: 'auto' });
      return undefined;
    }

    let lenis = null;
    let raf = 0;

    if (!motionPaused) {
      lenis = new Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });
      lenisRef.current = lenis;

      const loop = (time) => {
        lenis.raf(time);
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }

    const onScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      scrollProgressRef.current = p;

      const nextLight = p > 0.43 && p < 0.65;
      setIsLightStage((prev) => (prev === nextLight ? prev : nextLight));

      const stageFrac = Math.max(0, Math.min(0.999, (p - 0.15) / 0.28));
      const stageIdx = Math.min(WORKFLOW_MODULES.length - 1, Math.floor(stageFrac * WORKFLOW_MODULES.length));
      if (p >= 0.15 && p <= 0.44) {
        setActiveStageIdx((prev) => (prev === stageIdx ? prev : stageIdx));
      }

      let sec = 'top';
      if (p >= 0.82) sec = 'launch';
      else if (p >= 0.62) sec = 'engine';
      else if (p >= 0.42) sec = 'about';
      else if (p >= 0.14) sec = 'workflow';
      setActiveSection((prev) => (prev === sec ? prev : sec));
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
      if (lenis) lenis.destroy();
      lenisRef.current = null;
    };
  }, [activeView, motionPaused]);

  // Dispose audio cleanly on unmount
  useEffect(() => () => studioAudio.dispose(), []);

  const handleJumpSection = useCallback((secId) => {
    setActiveView('overview');
    requestAnimationFrame(() => {
      const el = document.getElementById(secId);
      if (!el) return;
      if (lenisRef.current) {
        lenisRef.current.scrollTo(el);
      } else {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    });
  }, []);

  const handleSelectStage = useCallback((idx) => {
    setActiveStageIdx(idx);
    studioAudio.playTick(760);
    const wf = document.getElementById('workflow');
    if (!wf) return;
    const totalRange = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const targetProgress = 0.16 + (idx / (WORKFLOW_MODULES.length - 1)) * 0.24;
    const y = targetProgress * totalRange;
    if (lenisRef.current) lenisRef.current.scrollTo(y);
    else window.scrollTo({ top: y, behavior: 'smooth' });
  }, []);

  const handleChangeView = useCallback((nextView) => {
    setActiveView(nextView);
    // Automatically morph optical prism roughness per view matching reference 1.mp4 00:35-00:50
    if (nextView === 'overview') {
      setRoughness(0.08);
      setNoiseScale(0.42);
    } else if (nextView === 'workflow') {
      setRoughness(0.28);
      setNoiseScale(0.65);
    } else if (nextView === 'about') {
      setRoughness(0.55);
      setNoiseScale(0.95);
    } else if (nextView === 'sandbox') {
      setRoughness(0.18);
      setNoiseScale(1.15);
    }
  }, []);

  const handlePreloaderDone = useCallback(() => {
    setPreloaderDone(true);
  }, []);

  const handleResetQuat = useCallback(() => {
    resetTickRef.current += 1;
    studioAudio.playTick(480);
  }, []);

  return (
    <MotionConfig reducedMotion={motionPaused ? 'always' : 'never'}>
      <div className="alche-root">
        <a className="skip-link" href="#main">
          Skip to content
        </a>

        {/* Persistent Fullscreen WebGL Chromatic Dispersion Prism & Shader Backdrop */}
        <div className="gl-backdrop">
          <GlErrorBoundary>
            <Suspense fallback={<div className="gl-fallback" />}>
              <AlcheScene
                scrollProgressRef={scrollProgressRef}
                activeView={activeView}
                roughness={roughness}
                noiseScale={noiseScale}
                motionPaused={motionPaused}
                userQuatRef={userQuatRef}
                resetTickRef={resetTickRef}
                onQuaternionChange={setQuat}
              />
            </Suspense>
          </GlErrorBoundary>
        </div>

        {/* Fixed HUD Chrome */}
        <HudOverlay
          activeView={activeView}
          onChangeView={handleChangeView}
          activeSection={activeSection}
          onJumpSection={handleJumpSection}
          quat={quat}
          userQuatRef={userQuatRef}
          onResetQuat={handleResetQuat}
          roughness={roughness}
          onChangeRoughness={setRoughness}
          noiseScale={noiseScale}
          onChangeNoiseScale={setNoiseScale}
          motionPaused={motionPaused}
          onToggleMotion={() => {
            studioAudio.playTick(620);
            setMotionPaused((v) => !v);
          }}
          audioChoiceMade={audioChoiceMade}
          soundEnabled={soundEnabled}
          isLightStage={isLightStage}
          onEnableSound={() => {
            const ok = studioAudio.enable();
            setSoundEnabled(ok);
            setAudioChoiceMade(true);
          }}
          onSilentEnter={() => {
            studioAudio.disable();
            setSoundEnabled(false);
            setAudioChoiceMade(true);
          }}
          onToggleSound={() => {
            const next = studioAudio.toggle();
            setSoundEnabled(next);
            setAudioChoiceMade(true);
          }}
          onSoundTick={(f) => studioAudio.playTick(f)}
        />

        {/* Active Route Surface (Overview Scroll vs Interactive Subviews) */}
        <AnimatePresence mode="wait">
          {activeView === 'overview' ? (
            <OverviewScrollExperience
              key="overview"
              activeStageIdx={activeStageIdx}
              onSelectStage={handleSelectStage}
              onJumpSection={handleJumpSection}
            />
          ) : (
            <SubViewOverlay
              key={activeView}
              activeView={activeView}
              onBackOverview={() => handleChangeView('overview')}
            />
          )}
        </AnimatePresence>

        {/* CAD Blueprint Wireframe Preloader */}
        {!preloaderDone && <BlueprintPreloader onDone={handlePreloaderDone} />}
      </div>
    </MotionConfig>
  );
}

createRoot(document.getElementById('root')).render(<App />);

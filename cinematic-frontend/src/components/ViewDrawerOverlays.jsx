import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, Layers, Sparkles, Terminal } from 'lucide-react';
import { ARCHITECTURE_PILLARS, STUDIO_URL, WORKFLOW_MODULES } from '../data/studioData.js';

export function SubViewOverlay({ activeView, onBackOverview }) {
  const [selectedId, setSelectedId] = useState(WORKFLOW_MODULES[0].id);
  const [customUrl, setCustomUrl] = useState('https://your-product.com');
  const [selectedPreset, setSelectedPreset] = useState('');

  if (activeView === 'workflow') {
    const activeMod = WORKFLOW_MODULES.find((m) => m.id === selectedId) || WORKFLOW_MODULES[0];
    return (
      <motion.section
        key="view-workflow"
        className="subview-stage"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -16 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="subview-grid">
          <div className="subview-left">
            <span className="subview-eyebrow">WORKFLOW ARCHIVE · 05 STAGES</span>
            <h2>Experiment without editing production code.</h2>
            <p className="subview-lead">
              Select a stage to inspect how FirstRun turns any live URL into a Flagsmith-governed A/B/C test.
            </p>
            <div className="subview-list">
              {WORKFLOW_MODULES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`subview-item ${m.id === selectedId ? 'is-selected' : ''}`}
                  onClick={() => setSelectedId(m.id)}
                >
                  <span>{m.index}</span>
                  <strong>{m.title}</strong>
                  <ArrowUpRight size={14} />
                </button>
              ))}
            </div>
          </div>

          <div className="subview-detail-card">
            <div className="subview-card-meta">
              <span>{activeMod.date}</span>
              <span>{activeMod.kicker}</span>
            </div>
            <h3>{activeMod.title}</h3>
            <p>{activeMod.summary}</p>
            <div className="subview-tags">
              {activeMod.tags.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
            <div className="subview-card-actions">
              <a href={`${STUDIO_URL}${activeMod.demoQuery}`} className="hud-pill-btn is-primary">
                <span>Try In Studio</span>
                <ArrowUpRight size={14} />
              </a>
              <button type="button" className="hud-pill-btn" onClick={onBackOverview}>
                Back To Scroll Stage
              </button>
            </div>
          </div>
        </div>
      </motion.section>
    );
  }

  if (activeView === 'about') {
    return (
      <motion.section
        key="view-about"
        className="subview-stage"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -16 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="subview-about">
          <span className="subview-eyebrow">VISION · CORE ARCHITECTURE</span>
          <h2>
            Architect experiments that move metrics and prove truth.
          </h2>
          <p className="subview-lead">
            Design changes shouldn&apos;t wait for sprint cycles or guesswork. FirstRun pairs an isolated SSRF-safe HTML proxy with AI variation synthesis, F12 direct DOM editing, Flagsmith flags, and Bayesian statistical intervals.
          </p>

          <div className="subview-pillars">
            {ARCHITECTURE_PILLARS.map((pillar) => (
              <article key={pillar.code} className="subview-pillar-card">
                <div className="subview-pillar-top">
                  <span>{pillar.code}</span>
                  <b>{pillar.metric}</b>
                </div>
                <h3>{pillar.name}</h3>
                <p>{pillar.description}</p>
              </article>
            ))}
          </div>

          <div className="subview-card-actions">
            <a href={STUDIO_URL} className="hud-pill-btn is-primary">
              <span>Open FirstRun Studio</span>
              <ArrowUpRight size={14} />
            </a>
            <button type="button" className="hud-pill-btn" onClick={onBackOverview}>
              Return To Overview
            </button>
          </div>
        </div>
      </motion.section>
    );
  }

  // Interactive Sandbox Launcher View
  const targetHref = selectedPreset ? `${STUDIO_URL}${selectedPreset}` : STUDIO_URL;

  return (
    <motion.section
      key="view-sandbox"
      className="subview-stage"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="subview-sandbox">
        <span className="subview-eyebrow">INTERACTIVE LAUNCHPAD · CORE IDEA</span>
        <h2>Bring a URL or pick a sandbox target.</h2>
        <p className="subview-lead">
          Your live website stays completely untouched. FirstRun builds a proxied preview inside the studio where Control, Variant B, and Variant C run side by side.
        </p>

        <div className="sandbox-console">
          <div className="sandbox-console-bar">
            <span>
              <Terminal size={13} /> URL PROXY TARGET
            </span>
            <span>FLAGSMITH BUCKETING ACTIVE</span>
          </div>
          <label className="sandbox-input-row">
            <span className="visually-hidden">Target website URL</span>
            <input
              type="url"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              placeholder="https://your-website.com"
            />
            <a href={targetHref} className="hud-pill-btn is-primary">
              <span>Launch Workbench</span>
              <ArrowUpRight size={14} />
            </a>
          </label>

          <div className="sandbox-presets">
            <span>OPTIONAL SPECIMEN PRESETS:</span>
            <button
              type="button"
              className={selectedPreset === '' ? 'is-selected' : ''}
              onClick={() => setSelectedPreset('')}
            >
              <Layers size={12} /> Empty Workbench (Any URL)
            </button>
            <button
              type="button"
              className={selectedPreset === '?demo=streamflix' ? 'is-selected' : ''}
              onClick={() => setSelectedPreset('?demo=streamflix')}
            >
              <Sparkles size={12} /> StreamFlix Example
            </button>
            <button
              type="button"
              className={selectedPreset === '?demo=flagsmith-docs' ? 'is-selected' : ''}
              onClick={() => setSelectedPreset('?demo=flagsmith-docs')}
            >
              <Sparkles size={12} /> Flagsmith Docs Example
            </button>
          </div>
        </div>
      </div>
    </motion.section>
  );
}

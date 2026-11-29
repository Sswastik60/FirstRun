import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Menu, Pause, Play, RotateCcw, Settings, Volume2, VolumeX, X } from 'lucide-react';
import { SECTION_LINKS, STUDIO_URL, TELEMETRY_FEED } from '../data/studioData.js';

/**
 * Interactive 3D Quaternion Trackball matching reference 1.mp4 right-side HUD.
 */
function QuaternionGimbal({ quat, userQuatRef, onReset, onInteract }) {
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0 });
  const deltaQuat = useRef(new THREE.Quaternion());
  const euler = useRef(new THREE.Euler());

  const handlePointerDown = useCallback((e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
    onInteract?.();
  }, [onInteract]);

  const handlePointerMove = useCallback((e) => {
    if (!dragRef.current.active) return;
    const dx = (e.clientX - dragRef.current.lastX) * 0.014;
    const dy = (e.clientY - dragRef.current.lastY) * 0.014;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    euler.current.set(dy, dx, 0, 'YXZ');
    deltaQuat.current.setFromEuler(euler.current);
    userQuatRef.current.premultiply(deltaQuat.current).normalize();
  }, [userQuatRef]);

  const handlePointerUp = useCallback(() => {
    dragRef.current.active = false;
  }, []);

  return (
    <div className="hud-quat-box" aria-label="Interactive 3D Core Quaternion Control">
      <div className="hud-quat-head">
        <span>Core Quaternion</span>
        <button type="button" className="hud-reset-btn" onClick={onReset} title="Reset Quaternion">
          <RotateCcw size={11} />
        </button>
      </div>
      <div className="hud-quat-values">
        <span>{quat.x}</span>
        <span>{quat.y}</span>
        <span>{quat.z}</span>
        <span>{quat.w}</span>
      </div>
      <div
        className="hud-gimbal"
        role="slider"
        tabIndex={0}
        aria-label="Drag to rotate 3D optical prism"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <div
          className="hud-gimbal-ring"
          style={{
            transform: `rotateX(${(parseFloat(quat.x) * 90).toFixed(1)}deg) rotateY(${(parseFloat(quat.y) * 90).toFixed(1)}deg)`,
          }}
        >
          <i className="axis-r" />
          <i className="axis-g" />
          <i className="axis-b" />
        </div>
        <span className="hud-gimbal-dot" />
      </div>
      <span className="hud-quat-foot">Drag Trackball · Reset</span>
    </div>
  );
}

export default function HudOverlay({
  activeView,
  onChangeView,
  activeSection,
  onJumpSection,
  quat,
  userQuatRef,
  onResetQuat,
  roughness,
  onChangeRoughness,
  noiseScale,
  onChangeNoiseScale,
  motionPaused,
  onToggleMotion,
  audioChoiceMade,
  soundEnabled,
  onEnableSound,
  onSilentEnter,
  onToggleSound,
  onSoundTick,
  isLightStage,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const popoverRef = useRef(null);

  useEffect(() => {
    if (!settingsOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setSettingsOpen(false);
    };
    const onPointerDown = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setSettingsOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [settingsOpen]);

  const handleNavClick = (viewKey, e) => {
    e.preventDefault();
    onSoundTick?.(720);
    onChangeView(viewKey);
    setMobileMenuOpen(false);
  };

  return (
    <div className={`hud-shell ${isLightStage && activeView === 'overview' ? 'is-light' : ''}`}>
      {/* Subtle architectural frame lines and CAD crosshairs */}
      <div className="hud-grid-frame" aria-hidden="true">
        <span className="crosshair tl">+</span>
        <span className="crosshair tr">+</span>
        <span className="crosshair bl">+</span>
        <span className="crosshair br">+</span>
      </div>

      {/* Fixed Top Navigation */}
      <header className="hud-header">
        <a
          href="#top"
          className="hud-brand"
          onClick={(e) => {
            e.preventDefault();
            onSoundTick?.(600);
            onChangeView('overview');
            onJumpSection('top');
          }}
        >
          <svg className="hud-delta-mark" viewBox="0 0 24 22" width="18" height="16" aria-hidden="true">
            <path d="M12 2L22 20H2L12 2Z" fill="none" stroke="currentColor" strokeWidth="2.1" />
            <path d="M12 9.5L16.5 17H7.5L12 9.5Z" fill="#c7f55d" />
          </svg>
          <span>FIRSTRUN</span>
        </a>

        <nav className="hud-nav" aria-label="Primary studio navigation">
          {[
            { key: 'overview', label: 'Overview' },
            { key: 'workflow', label: 'Workflow' },
            { key: 'about', label: 'About' },
            { key: 'sandbox', label: 'Sandbox' },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              className={`hud-nav-link ${activeView === item.key ? 'is-active' : ''}`}
              onClick={(e) => handleNavClick(item.key, e)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="hud-header-right">
          <a
            href={STUDIO_URL}
            className="hud-studio-pill"
            onClick={() => onSoundTick?.(880)}
          >
            <span>Open Studio</span>
            <ArrowUpRight size={14} strokeWidth={2.1} aria-hidden="true" />
          </a>

          <button
            type="button"
            className="hud-menu-toggle"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((v) => !v)}
          >
            {mobileMenuOpen ? <X size={17} /> : <Menu size={17} />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="hud-mobile-drawer" role="dialog" aria-label="Navigation menu">
          <div className="hud-mobile-links">
            {[
              { key: 'overview', label: 'Overview — Scroll Journey' },
              { key: 'workflow', label: 'Workflow — 5 Experiment Stages' },
              { key: 'about', label: 'About — Why FirstRun' },
              { key: 'sandbox', label: 'Sandbox — Launch Hypothesis' },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                className={activeView === item.key ? 'is-active' : ''}
                onClick={(e) => handleNavClick(item.key, e)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <a href={STUDIO_URL} className="hud-studio-pill is-mobile">
            <span>Enter Live Studio</span>
            <ArrowUpRight size={15} />
          </a>
        </div>
      )}

      {/* Left Vertical Section Rail (Overview Mode Only) */}
      {activeView === 'overview' && (
        <aside className="hud-left-rail" aria-label="Scroll sections">
          {SECTION_LINKS.map((sec) => (
            <button
              key={sec.id}
              type="button"
              className={`hud-rail-item ${activeSection === sec.id ? 'is-active' : ''}`}
              onClick={() => {
                onSoundTick?.(580);
                onJumpSection(sec.id);
              }}
            >
              <i />
              <span>{sec.rail}</span>
            </button>
          ))}
        </aside>
      )}

      {/* Right Interactive Quaternion Gimbal */}
      <QuaternionGimbal
        quat={quat}
        userQuatRef={userQuatRef}
        onReset={onResetQuat}
        onInteract={() => onSoundTick?.(460)}
      />

      {/* Unified Bottom Settings & Telemetry Popover Drawer */}
      <AnimatePresence>
        {settingsOpen && (
          <motion.div
            ref={popoverRef}
            className="hud-settings-popover"
            role="dialog"
            aria-label="Studio settings and telemetry"
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="hud-pop-head">
              <span>STUDIO SETTINGS &amp; TELEMETRY</span>
              <button
                type="button"
                className="hud-reset-btn"
                onClick={() => setSettingsOpen(false)}
                aria-label="Close settings"
              >
                <X size={12} />
              </button>
            </div>

            <div className="hud-pop-section">
              <div className="hud-pop-subhead">
                <span>PRISM MATERIAL</span>
                <button
                  type="button"
                  className="hud-pop-mini-btn"
                  onClick={onResetQuat}
                >
                  <RotateCcw size={10} /> Reset Axis
                </button>
              </div>
              <label className="hud-slider-row">
                <span>roughness</span>
                <b>{roughness.toFixed(2)}</b>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={roughness}
                  onChange={(e) => onChangeRoughness(parseFloat(e.target.value))}
                />
              </label>
              <label className="hud-slider-row">
                <span>noiseScale</span>
                <b>{noiseScale.toFixed(2)}</b>
                <input
                  type="range"
                  min="0.1"
                  max="1.8"
                  step="0.02"
                  value={noiseScale}
                  onChange={(e) => onChangeNoiseScale(parseFloat(e.target.value))}
                />
              </label>
              <div className="hud-pop-toggles">
                <button
                  type="button"
                  className={`hud-pill-btn ${!motionPaused ? 'is-primary' : ''}`}
                  onClick={onToggleMotion}
                >
                  {motionPaused ? <Play size={11} /> : <Pause size={11} />}
                  <span>{motionPaused ? 'Resume 3D FX' : 'Motion: 60fps On'}</span>
                </button>
                <a href={STUDIO_URL} className="hud-pill-btn">
                  <span>Open Studio</span>
                  <ArrowUpRight size={12} />
                </a>
              </div>
            </div>

            <div className="hud-pop-section">
              <div className="hud-pop-subhead">
                <span>DISPATCH / LIVE TELEMETRY</span>
                <i className="pulse-dot" aria-hidden="true" />
              </div>
              <div className="hud-pop-feed">
                {TELEMETRY_FEED.map((item) => (
                  <div key={item.date} className="hud-pop-feed-item">
                    <div>
                      <span>{item.date}</span>
                      <span>{item.tag}</span>
                    </div>
                    <p>{item.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Persistent Bottom Chrome */}
      <footer className="hud-bottom-bar">
        <div className="hud-bottom-toggles">
          <button
            type="button"
            className="hud-sound-status"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute studio audio' : 'Enable studio audio'}
          >
            {soundEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
            <span>sound</span>
            {soundEnabled && <i className="hud-sound-eq" aria-hidden="true" />}
          </button>

          <button
            type="button"
            className={`hud-sound-status ${settingsOpen ? 'is-active' : ''}`}
            onClick={() => {
              onSoundTick?.(640);
              setSettingsOpen((v) => !v);
            }}
            aria-expanded={settingsOpen}
            aria-label="Toggle studio settings and telemetry drawer"
          >
            <Settings size={13} />
            <span>settings</span>
          </button>
        </div>

        {!audioChoiceMade ? (
          <div className="hud-audio-prompt">
            <span className="hud-audio-note">
              Interactive WebGL studio with generative ambient synth. Enable audio?
            </span>
            <div className="hud-audio-actions">
              <button type="button" className="hud-pill-btn is-primary" onClick={onEnableSound}>
                Enable Sound
              </button>
              <button type="button" className="hud-pill-btn" onClick={onSilentEnter}>
                Continue Silent
              </button>
            </div>
          </div>
        ) : (
          <div className="hud-bottom-meta">
            <span>FLAGSMITH + SSRF PROXY + BAYESIAN CI</span>
            <a href={STUDIO_URL} className="hud-bottom-launch">
              STUDIO RUNTIME ↗
            </a>
          </div>
        )}
      </footer>
    </div>
  );
}

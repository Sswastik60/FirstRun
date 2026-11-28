import { useMemo } from 'react';

const ARROW_SVG = (
  <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
    <path className="m-arrow__stem" d="M1 6h8" />
    <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
  </svg>
);

export function LandingNav({ onOpenWorkbench }) {
  return (
    <header className="nav nav--centre">
      <div className="wrap nav__bar">
        <a className="skip-link" href="#top">
          Skip to content
        </a>
        <a className="nav__logo" href="#top">
          <span className="mark" data-mark="arc" aria-hidden="true" />
          FirstRun
        </a>

        <nav className="nav__links" aria-label="Main">
          <div className="nav__item">
            <a className="nav__link" href="#workflow">
              Workflow{' '}
              <svg className="chev" viewBox="0 0 12 12" aria-hidden="true">
                <path
                  d="M3 4.5l3 3 3-3"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </a>
            <div className="nav__menu">
              <div className="wrap grid">
                <div className="menu-col span-3">
                  <p className="t-label">Inspect</p>
                  <a href="#workflow">
                    Proxy Snapshot<span>Strip frame-blocking headers safely</span>
                  </a>
                  <a href="#workflow">
                    DOM Patcher<span>Edit text, fills, and section rules</span>
                  </a>
                </div>
                <div className="menu-col span-3">
                  <p className="t-label">Measure</p>
                  <a href="#workbench">
                    Shareable Links<span>Test /live variants across viewports</span>
                  </a>
                  <a href="#workbench">
                    Bayesian Inference<span>Read Flagsmith win intervals live</span>
                  </a>
                </div>
              </div>
            </div>
          </div>

          <div className="nav__item">
            <a className="nav__link" href="#statement">
              Overview
            </a>
          </div>
          <div className="nav__item">
            <a className="nav__link" href="#workbench">
              Workbench
            </a>
          </div>
          <div className="nav__item">
            <a className="nav__link" href="#faq">
              Questions
            </a>
          </div>
        </nav>

        <div className="nav__actions">
          <a
            className="btn btn--primary"
            href="#workbench"
            onClick={(e) => {
              if (onOpenWorkbench) {
                e.preventDefault();
                onOpenWorkbench();
              }
            }}
          >
            Open workbench
            {ARROW_SVG}
          </a>
        </div>

        <button className="nav__toggle" type="button" aria-expanded="false" aria-label="Menu">
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <path
              d="M2 5h14M2 13h14"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>
    </header>
  );
}

export function LandingHero({ onOpenWorkbench, onRunHeroDemo }) {
  return (
    <section className="hero hero--centred" data-enter aria-labelledby="hero-h">
      <div className="wrap">
        <div className="hero-text">
          <div className="hero__c">
            <a className="pill" href="#workflow">
              <span>SSRF-safe proxy · F12 editor</span>
              <span className="muted">3 Flagsmith arms</span>
            </a>

            <h1 id="hero-h" aria-label="Live UI tests for web teams">
              <span className="ly-mark" aria-hidden="true" /> Live UI tests for web teams
            </h1>

            <p className="hero__lead">
              Snapshot any public URL, synthesize Control, Variant B, and Variant C copy with AI,
              refine elements visually, and read Bayesian intervals from Flagsmith.
            </p>

            <div className="btn-row">
              <a
                className="btn btn--primary"
                href="#workbench"
                onClick={(e) => {
                  if (onOpenWorkbench) {
                    e.preventDefault();
                    onOpenWorkbench();
                  }
                }}
              >
                Open workbench
                {ARROW_SVG}
              </a>
              <button type="button" className="btn btn--secondary" onClick={onRunHeroDemo}>
                Inspect StreamFlix demo
              </button>
            </div>
          </div>

          <div
            className="hero__window"
            data-fx="gradient-mesh"
            data-fx-seed="7"
            role="img"
            aria-label="FirstRun Studio preview window comparing StreamFlix hero variants and Flagsmith lift"
          >
            <div className="ly-piece d-win d-win--dark" aria-hidden="true">
              <div className="d-win__bar">
                <span className="d-win__dots">
                  <i />
                  <i />
                  <i />
                </span>
                <span>
                  <b>streamflix.example.test</b> · exp_hero_cta
                </span>
                <span className="sp" />
                <span>Flagsmith · 3 arms</span>
              </div>

              <div className="d-win__body">
                <div className="d-arms">
                  <div className="d-arms__label">Experiment arms</div>
                  <div className="d-arm">
                    <b>Control</b>
                    <span>11.9% CTR · 412 views</span>
                  </div>
                  <div className="d-arm is-on">
                    <b>Variant B</b>
                    <span>+46.2% lift · 98.4% win</span>
                  </div>
                  <div className="d-arm">
                    <b>Variant C</b>
                    <span>+23.5% lift · 82.1% win</span>
                  </div>
                </div>

                <div className="d-patch-pane" data-ly-steps="900">
                  <div className="d-patch-step is-query">
                    Target selector: button.cta-primary (&ldquo;Get Started &gt;&rdquo;)
                  </div>
                  <div className="d-patch-step is-tool" data-step>
                    Groq + F12 patch: update label to &ldquo;Start 14-day preview&rdquo; and raise contrast
                  </div>
                  <div className="d-patch-step is-result" data-step>
                    95% credible interval [+12.4%, +81.5%] above baseline across 408 visitors.
                    <small>Sync · first_run_experience</small>
                  </div>
                  <div className="d-patch-acts" data-step>
                    <span>Sync to Flagsmith</span>
                    <span>Edit in F12</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function LandingWorkflow() {
  const diagramSpec = useMemo(
    () =>
      JSON.stringify({
        layout: 'lanes',
        curve: 'curve',
        alt: 'Public URL passes through FirstRun Proxy into Control, Variant B, and Variant C arms evaluated by Flagsmith.',
        input: { label: 'Public URL', icon: 'ui:search', meta: 'SSRF check' },
        core: { label: 'Proxy Engine', icon: 'ui:server' },
        lanes: [
          { label: 'Control Arm', icon: 'ui:file-code', meta: 'Baseline DOM', done: true },
          { label: 'Variant B', icon: 'ui:file-text', meta: '+AI & F12 edit', done: true },
          { label: 'Variant C', icon: 'ui:git-branch', meta: '+Layout cut', done: true },
        ],
        output: { label: 'Bayesian Lift', icon: 'ui:check', done: true },
      }),
    [],
  );

  return (
    <section className="section" id="workflow" aria-labelledby="workflow-h">
      <div className="wrap">
        <div className="section-head">
          <h2 id="workflow-h">
            Snapshot any site safely.{' '}
            <span className="muted">Go from public URL to Bayesian inference in four steps.</span>
          </h2>
        </div>

        <div className="grid wf-grid">
          <article className="card card--row card--open span-6 m-nolift">
            <h3>Route public pages through proxy</h3>
            <p>
              Strips restrictive frame headers, parses hero headlines and buttons, and splits traffic
              across three deterministic Flagsmith arms.
            </p>
            <div className="panel panel--flush">
              <div className="dg" data-diagram data-ui-loop>
                <script
                  type="application/json"
                  dangerouslySetInnerHTML={{ __html: diagramSpec }}
                />
              </div>
            </div>
          </article>

          <article className="card card--row card--open span-6 m-nolift">
            <h3>Refine button copy in DOM diff</h3>
            <p>
              Adjust text, fill colour, pill radius, and noisy section visibility inside the live
              inspector without touching your repository.
            </p>
            <div className="panel">
              <div className="stage stage--fade-b">
                <div
                  className="at-corner fit"
                  style={{ '--fit-max': '480px', '--ax': '28px', '--ay': '28px' }}
                >
                  <div className="ui ui-panel ui-diff" data-ui="diff-review">
                    <div className="ui-diff__head">
                      <svg className="ui-icon ui-diff__fold" viewBox="0 0 16 16" aria-hidden="true">
                        <path d="m4.5 6.25 3.5 3.5 3.5-3.5" />
                      </svg>
                      <span className="ui-diff__tool" aria-hidden="true">
                        <img src="/assets/ui/icons/typescript.svg" alt="" />
                      </span>
                      <span className="ui-diff__repo">firstrun/proxy</span>
                      <i className="ui-diff__slash" aria-hidden="true">
                        /
                      </i>
                      <span className="ui-diff__path">
                        <span className="ui-diff__dir">streamflix/</span>
                        <b>hero.html</b>
                      </span>
                      <span className="ui-spacer" />
                      <span className="ui-diff__stat">
                        <b className="is-add">
                          <span className="ui-diff__was">+2</span>
                          <span className="ui-diff__now">+3</span>
                        </b>
                        <b className="is-del">
                          <span className="ui-diff__was">&minus;1</span>
                          <span className="ui-diff__now">&minus;2</span>
                        </b>
                        <span className="ui-diff__bar" aria-hidden="true">
                          <i className="is-add" />
                          <i className="is-add" />
                          <i className="is-del" />
                        </span>
                      </span>
                    </div>

                    <div className="ui-diff__hunk">
                      <span>@@ -14,5 +14,6 @@</span>{' '}
                      <em className="ui-diff__sig">section.hero &gt; form.cta</em>
                    </div>

                    <div className="ui-diff__lines">
                      <div className="ui-diff__ln">
                        <i>14</i>
                        <i>14</i>
                        <span className="ui-diff__code" data-i="1">
                          {'  '}&lt;h1&gt;Unlimited movies, shows, and more&lt;/h1&gt;
                        </span>
                      </div>
                      <div className="ui-diff__ln is-target" data-diff-target>
                        <i>15</i>
                        <i>15</i>
                        <span className="ui-diff__code" data-i="1">
                          {'  '}&lt;button class=&quot;cta&quot;&gt;
                          <mark className="ui-diff__w">Get Started &gt;</mark>&lt;/button&gt;
                        </span>
                      </div>
                      <div className="ui-diff__sug" data-diff-sug>
                        <div className="ui-diff__ln is-add">
                          <i />
                          <i>15</i>
                          <span className="ui-diff__code" data-i="1">
                            {'  '}&lt;button class=&quot;cta&quot;&gt;
                            <mark className="ui-diff__w">Start 14-day preview</mark>&lt;/button&gt;
                          </span>
                        </div>
                      </div>

                      <div className="ui-diff__thread">
                        <div className="ui-diff__by">
                          <span className="ui-avatar" data-tone="4">
                            FS
                          </span>
                          <span className="ui-diff__name">FirstRun F12</span>
                          <span className="ui-diff__time">98.4% win</span>
                          <span className="ui-spacer" />
                          <span className="ui-diff__act" data-diff-act>
                            <button
                              className="ui-btn ui-btn--sm ui-diff__apply"
                              type="button"
                              tabIndex={-1}
                              data-diff-apply
                            >
                              <span className="ui-diff__lbl">Apply variant</span>
                              <i className="ui-diff__spin" aria-hidden="true" />
                            </button>
                            <span className="ui-chip ui-diff__done">
                              <svg viewBox="0 0 16 16" aria-hidden="true">
                                <path
                                  d="m4 8.4 2.6 2.6L12 5.4"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="1.8"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                              Applied
                            </span>
                          </span>
                        </div>
                        <div className="ui-diff__msg">
                          Explicit trial period improved CTA conversion in Variant B.
                        </div>
                      </div>

                      <div className="ui-diff__ln">
                        <i>16</i>
                        <i>16</i>
                        <span className="ui-diff__code" data-i="1">
                          {'  '}&lt;p&gt;Starts at ₹149. Cancel at any time.&lt;/p&gt;
                        </span>
                      </div>
                      <div className="ui-diff__ln">
                        <i>17</i>
                        <i>17</i>
                        <span className="ui-diff__code" data-i="0">
                          &lt;/form&gt;
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

export function LandingStatement() {
  return (
    <section
      className="section statement"
      id="statement"
      data-moment="letters-assemble"
      aria-labelledby="statement-h"
    >
      <div className="wrap">
        <h2 id="statement-h" className="mo-la__type">
          Ship winners, not guesses
        </h2>
        <p className="mo-la__sub">
          Continue below into the interactive workbench. Paste any public website URL or open a
          sandbox to mutate real headlines and buttons across Desktop, Tablet, and Mobile viewports.
        </p>
      </div>
    </section>
  );
}

const FAQ_ITEMS = [
  {
    q: 'Does inspecting a URL modify the live website?',
    a: 'No. FirstRun fetches public HTML through an SSRF-safe server route, caches an isolated snapshot, and tests DOM edits only inside the sandbox iframe and shareable /live links.',
  },
  {
    q: 'How does Flagsmith assign visitors to arms?',
    a: 'Each visitor identifier resolves deterministically through @flagsmith/flagsmith traits across Control, Variant B, and Variant C while flushing page views and goal clicks.',
  },
  {
    q: 'Why can protected websites load inside the viewport?',
    a: 'Sites like Wikipedia or Hacker News return X-Frame-Options and restrictive CSP headers. FirstRun strips frame blockers server-side and embeds lightweight attention tracking.',
  },
  {
    q: 'What works when remote Flagsmith credentials are absent?',
    a: 'Preview Mode activates heuristic and Groq AI copy generation, split-screen comparison, F12 element picking, visual CSS overrides, and local click/scroll telemetry right away.',
  },
];

export function LandingFaq() {
  return (
    <section className="section" id="faq" aria-labelledby="faq-h">
      <div className="wrap">
        <div className="section-head">
          <h2 id="faq-h">Questions and behavior</h2>
        </div>
        <div className="faq grid">
          {FAQ_ITEMS.map((item) => (
            <div key={item.q} className="faq__item span-6">
              <h3>{item.q}</h3>
              <p>{item.a}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function LandingFooter({ onOpenWorkbench }) {
  return (
    <footer className="footer closing footer--columns ground-inverse" aria-labelledby="close-h">
      <div className="wrap">
        <div className="closing__cta close--type">
          <div className="section-head">
            <h2 id="close-h">Run a live UI test before you deploy</h2>
          </div>
          <a
            className="btn btn--primary btn--xl btn--wide"
            href="#workbench"
            onClick={(e) => {
              if (onOpenWorkbench) {
                e.preventDefault();
                onOpenWorkbench();
              }
            }}
          >
            Open workbench
            {ARROW_SVG}
          </a>
        </div>

        <div className="closing__links">
          <div className="grid">
            <div className="span-6 stack-5">
              <a className="footer__mark" href="#top">
                <span className="mark" data-mark="arc" aria-hidden="true" />
                FirstRun Studio
              </a>
            </div>
            <div className="span-3 start-7 footer__col">
              <h3>Sections</h3>
              <ul>
                <li>
                  <a href="#workflow">Workflow</a>
                </li>
                <li>
                  <a href="#statement">Overview</a>
                </li>
                <li>
                  <a href="#workbench">Workbench</a>
                </li>
              </ul>
            </div>
            <div className="span-3 footer__col">
              <h3>Capabilities</h3>
              <ul>
                <li>
                  <a href="#workbench">SSRF-safe proxy</a>
                </li>
                <li>
                  <a href="#workbench">F12 DOM editor</a>
                </li>
                <li>
                  <a href="#faq">Flagsmith lift</a>
                </li>
              </ul>
            </div>
          </div>

          <div className="footer__legal">
            <span>&copy; 2026 FirstRun Studio</span>
            <span>
              <a href="#faq">Architecture</a> &nbsp; <a href="#workbench">Live Proxy</a>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}

import * as cheerio from 'cheerio';
import { assertSafePublicUrl } from './ssrfGuard.js';

const BROWSER_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
const MAX_REDIRECTS = 5;
const FETCH_TIMEOUT_MS = 12000;
const MAX_BODY_BYTES = 5 * 1024 * 1024;

function serializeForInlineScript(value) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/**
 * Fetches a public web page while enforcing SSRF checks on the initial URL and every redirect hop.
 */
export async function fetchPublicPage(rawUrl) {
  let currentUrl = await assertSafePublicUrl(rawUrl);

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const response = await fetch(currentUrl, {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        'User-Agent': BROWSER_USER_AGENT,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) {
        throw new Error(`Redirect (${response.status}) missing Location header.`);
      }
      const nextUrl = new URL(location, currentUrl).toString();
      currentUrl = await assertSafePublicUrl(nextUrl);
      continue;
    }

    const contentType = response.headers.get('content-type') || 'application/octet-stream';
    const contentLength = Number(response.headers.get('content-length'));
    if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
      throw new Error(`Target page exceeds ${MAX_BODY_BYTES / (1024 * 1024)} MB limit.`);
    }

    const arrayBuf = await response.arrayBuffer();
    if (arrayBuf.byteLength > MAX_BODY_BYTES) {
      throw new Error(`Target page exceeds ${MAX_BODY_BYTES / (1024 * 1024)} MB limit.`);
    }

    return {
      status: response.status,
      finalUrl: currentUrl,
      contentType,
      buffer: Buffer.from(arrayBuf),
    };
  }

  throw new Error(`Too many redirects (>${MAX_REDIRECTS}) while fetching target URL.`);
}

/**
 * Executed inside the proxied browser document. Written as a real JS function
 * (not a template string) so Node syntax-checks every regex and escape sequence.
 */
function firstRunProxyRuntime(cfg) {
  var v = cfg.variant || {};
  var converted = false;
  var startedAt = Date.now();
  var maxScrollPct = 0;
  var seenSections = {};
  var currentPickMode = Boolean(cfg.pickMode);
  var hovered = null;
  var inspectorTip = null;
  var obs = null;
  var isApplying = false;
  var lastGoalTrackAt = 0;
  var viewId = 'v_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now().toString(36);
  var goalAttentionSent = false;

  function resolveLocalEndpoint(ep) {
    if (!ep) return null;
    if (/^https?:\/\//i.test(ep)) return ep;
    var origin = window.location && window.location.origin ? window.location.origin : '';
    if (origin && origin !== 'null') {
      return origin + (ep.charAt(0) === '/' ? ep : '/' + ep);
    }
    return ep;
  }

  function sendAttention(eventType, extra) {
    var endpoint = resolveLocalEndpoint(cfg.attentionEndpoint);
    if (!cfg.experimentId || !endpoint || currentPickMode) return;
    var body = JSON.stringify(
      Object.assign(
        {
          experimentId: cfg.experimentId,
          variantKey: cfg.variantKey,
          eventType: eventType,
          viewId: viewId,
        },
        extra || {},
      ),
    );
    try {
      if (navigator.sendBeacon) {
        navigator.sendBeacon(
          endpoint,
          new Blob([body], { type: 'application/json' }),
        );
      } else {
        fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: body,
          keepalive: true,
        }).catch(function () {});
      }
    } catch (e) {}
  }

  function computeSelector(el) {
    if (!el || !el.tagName) return '';
    var tag = el.tagName.toLowerCase();
    if (el.id && /^[A-Za-z_][A-Za-z0-9_-]*$/.test(el.id)) return '#' + el.id;
    var uia = el.getAttribute && el.getAttribute('data-uia');
    if (uia && /^[A-Za-z0-9_.:-]+$/.test(uia)) {
      return tag + '[data-uia="' + uia.replace(/"/g, '\\"') + '"]';
    }
    var nameAttr = el.getAttribute && el.getAttribute('name');
    if (tag === 'input' && nameAttr && /^[A-Za-z0-9_.:-]+$/.test(nameAttr)) {
      return 'input[name="' + nameAttr.replace(/"/g, '\\"') + '"]';
    }
    var href = el.getAttribute && el.getAttribute('href');
    if (tag === 'a' && href && href.length < 120 && href.indexOf('javascript:') !== 0) {
      return 'a[href="' + href.replace(/"/g, '\\"') + '"]';
    }
    var cls = (el.className && typeof el.className === 'string' ? el.className : '')
      .split(/\s+/)
      .filter(function (c) {
        return c && /^[A-Za-z_-][A-Za-z0-9_-]*$/.test(c);
      })
      .slice(0, 2);
    if (cls.length) return tag + '.' + cls.join('.');
    if (el.parentElement) {
      var siblings = Array.prototype.filter.call(el.parentElement.children, function (c) {
        return c.tagName === el.tagName;
      });
      if (siblings.length > 1) {
        var idx = siblings.indexOf(el) + 1;
        return computeSelector(el.parentElement) + ' > ' + tag + ':nth-of-type(' + idx + ')';
      }
    }
    return tag;
  }

  function normalizePickTarget(rawTarget) {
    if (!rawTarget || !rawTarget.closest) return rawTarget;
    if (rawTarget.closest('svg')) {
      return rawTarget.closest('button, a, [role="button"], svg') || rawTarget;
    }
    var interactive = rawTarget.closest('button, a, [role="button"], input[type="submit"], input[type="button"]');
    if (interactive && rawTarget.tagName !== 'H1' && rawTarget.tagName !== 'H2') {
      return interactive;
    }
    return rawTarget;
  }

  function rgbToHex(rgb) {
    var m = String(rgb || '').match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (!m) return '';
    return (
      '#' +
      [m[1], m[2], m[3]]
        .map(function (n) {
          return Number(n).toString(16).padStart(2, '0');
        })
        .join('')
    );
  }

  function applyCustomPatchItem(patch) {
    if (!patch || !patch.selector) return;
    var nodes = [];
    try {
      nodes = document.querySelectorAll(patch.selector);
    } catch (e) {
      return;
    }
    nodes.forEach(function (el) {
      if (!el.hasAttribute('data-firstrun-orig-style')) {
        el.setAttribute('data-firstrun-orig-style', el.getAttribute('style') || '');
      }
      if (!el.hasAttribute('data-firstrun-orig-text')) {
        el.setAttribute(
          'data-firstrun-orig-text',
          el.tagName === 'INPUT' ? el.value || '' : el.textContent || '',
        );
      }
      el.setAttribute('data-firstrun-patched', '1');
      if (patch.hidden) {
        el.style.setProperty('display', 'none', 'important');
        el.setAttribute('data-firstrun-removed', '1');
        return;
      }
      if (el.getAttribute('data-firstrun-removed') === '1') {
        el.style.removeProperty('display');
        el.removeAttribute('data-firstrun-removed');
      }
      if (typeof patch.text === 'string' && patch.text.trim()) {
        if (el.tagName === 'INPUT') {
          if (el.value !== patch.text) el.value = patch.text;
        } else if (el.textContent !== patch.text) {
          el.textContent = patch.text;
        }
      }
      if (patch.backgroundColor) {
        el.style.setProperty('background-color', patch.backgroundColor, 'important');
        el.style.setProperty('background', patch.backgroundColor, 'important');
      }
      if (patch.textColor) el.style.setProperty('color', patch.textColor, 'important');
      if (patch.borderRadius) el.style.setProperty('border-radius', patch.borderRadius, 'important');
      if (patch.padding) el.style.setProperty('padding', patch.padding, 'important');
      if (patch.fontSize) el.style.setProperty('font-size', patch.fontSize, 'important');
      if (patch.fontWeight) el.style.setProperty('font-weight', patch.fontWeight, 'important');
      if (patch.border) el.style.setProperty('border', patch.border, 'important');
      if (patch.boxShadow) el.style.setProperty('box-shadow', patch.boxShadow, 'important');
      if (patch.customCss && typeof patch.customCss === 'string') {
        patch.customCss.split(';').forEach(function (decl) {
          var parts = decl.split(':');
          if (parts.length >= 2) {
            var prop = parts[0].trim();
            var val = parts.slice(1).join(':').trim();
            if (prop && val) el.style.setProperty(prop, val, 'important');
          }
        });
      }
      if (patch.isGoal) {
        el.setAttribute('data-firstrun-goal', '1');
      }
    });
  }

  function restoreRemovedCustomPatches(activePatches) {
    var activeSet = {};
    if (Array.isArray(activePatches)) {
      activePatches.forEach(function (p) {
        if (p && p.selector) {
          try {
            document.querySelectorAll(p.selector).forEach(function (el) {
              el.setAttribute('data-firstrun-active-patch', '1');
            });
            activeSet[p.selector] = true;
          } catch (e) {}
        }
      });
    }
    document.querySelectorAll('[data-firstrun-patched="1"]').forEach(function (el) {
      var stillActive = el.getAttribute('data-firstrun-active-patch') === '1';
      el.removeAttribute('data-firstrun-active-patch');
      if (!stillActive) {
        var origText = el.getAttribute('data-firstrun-orig-text');
        if (origText !== null) {
          if (el.tagName === 'INPUT') {
            if (el.value !== origText) el.value = origText;
          } else if (el.textContent !== origText) {
            el.textContent = origText;
          }
        }
        var origStyle = el.getAttribute('data-firstrun-orig-style') || '';
        if (origStyle) {
          el.setAttribute('style', origStyle);
        } else {
          el.removeAttribute('style');
        }
        el.removeAttribute('data-firstrun-removed');
        el.removeAttribute('data-firstrun-patched');
      }
    });
  }

  function applyVariant() {
    if (isApplying) return;
    isApplying = true;
    if (obs) obs.disconnect();
    try {
      if (Array.isArray(v.removeSelectors)) {
        v.removeSelectors.forEach(function (sel) {
          if (!sel) return;
          document.querySelectorAll(sel).forEach(function (node) {
            node.style.setProperty('display', 'none', 'important');
            node.setAttribute('data-firstrun-removed', '1');
          });
        });
      }

      if (v.headlineText && v.headlineSelector) {
        var hEl = document.querySelector(v.headlineSelector) || document.querySelector('h1');
        if (hEl && hEl.getAttribute('data-firstrun-h') !== cfg.variantKey + ':' + v.headlineText) {
          hEl.textContent = v.headlineText;
          hEl.setAttribute('data-firstrun-h', cfg.variantKey + ':' + v.headlineText);
        }
      }

      if (v.subheadlineText && v.subheadlineSelector) {
        var sEl = document.querySelector(v.subheadlineSelector);
        if (sEl && sEl.getAttribute('data-firstrun-sub') !== cfg.variantKey + ':' + v.subheadlineText) {
          sEl.textContent = v.subheadlineText;
          sEl.setAttribute('data-firstrun-sub', cfg.variantKey + ':' + v.subheadlineText);
        }
      }

      if (v.ctaSelector) {
        var cEl = document.querySelector(v.ctaSelector);
        if (cEl) {
          if (v.ctaText && cEl.getAttribute('data-firstrun-cta') !== cfg.variantKey + ':' + v.ctaText) {
            if (cEl.tagName === 'INPUT') {
              cEl.value = v.ctaText;
            } else {
              cEl.textContent = v.ctaText;
            }
          }
          if (v.ctaHighlight) {
            cEl.style.outline = '3px solid ' + (v.accentColor || '#0f766e');
            cEl.style.outlineOffset = '3px';
            cEl.style.boxShadow = '0 0 0 5px rgba(15, 118, 110, 0.22)';
            cEl.style.borderRadius = cEl.style.borderRadius || '6px';
          }
          cEl.setAttribute('data-firstrun-cta', cfg.variantKey + ':' + (v.ctaText || ''));
          cEl.setAttribute('data-firstrun-goal', '1');
        }
      }

      var existingBar = document.getElementById('firstrun-injected-bar');
      if (v.bannerText && document.body) {
        var barSig = v.bannerText + '|' + (v.bannerCtaText || '') + '|' + (v.accentColor || '');
        if (!existingBar) {
          existingBar = document.createElement('div');
          existingBar.id = 'firstrun-injected-bar';
          document.body.insertBefore(existingBar, document.body.firstChild);
        }
        if (existingBar.getAttribute('data-firstrun-bar') !== barSig) {
          existingBar.setAttribute('data-firstrun-bar', barSig);
          existingBar.setAttribute(
            'style',
            [
              'position:sticky',
              'top:0',
              'z-index:2147483646',
              'display:flex',
              'flex-wrap:wrap',
              'align-items:center',
              'justify-content:space-between',
              'gap:12px',
              'padding:10px 16px',
              'background:' + (v.accentColor || '#0f766e'),
              'color:#ffffff',
              'font-family:"SF Pro Display","SF Pro Text",-apple-system,BlinkMacSystemFont,sans-serif',
              'font-size:14px',
              'box-shadow:0 2px 10px rgba(0,0,0,0.18)',
            ].join(';'),
          );
          existingBar.innerHTML = '';

          var msg = document.createElement('span');
          msg.textContent = v.bannerText;
          existingBar.appendChild(msg);

          if (v.bannerCtaText) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.textContent = v.bannerCtaText;
            btn.setAttribute('data-firstrun-goal', '1');
            btn.setAttribute(
              'style',
              [
                'padding:6px 14px',
                'border:none',
                'border-radius:4px',
                'background:#ffffff',
                'color:#0f172a',
                'font-weight:600',
                'font-size:13px',
                'cursor:pointer',
              ].join(';'),
            );
            existingBar.appendChild(btn);
          }
        }
      } else if (existingBar && !v.bannerText) {
        existingBar.remove();
      }

      restoreRemovedCustomPatches(v.customPatches);
      if (Array.isArray(v.customPatches)) {
        v.customPatches.forEach(applyCustomPatchItem);
      }
    } catch (e) {
    } finally {
      isApplying = false;
      if (obs && document.documentElement) {
        obs.observe(document.documentElement, { childList: true, subtree: true });
      }
    }
  }

  function emitDomOutline() {
    if (!window.parent || window.parent === window) return;
    try {
      var nodes = [];
      var seen = {};
      document.querySelectorAll('h1, h2, h3, button, input[type="submit"], input[type="button"], [role="button"], a, form, section, header').forEach(function (el) {
        if (nodes.length >= 40) return;
        if (el.id === 'firstrun-injected-bar' || el.id === 'firstrun-inspector-tip') return;
        var sel = computeSelector(el);
        if (!sel || seen[sel]) return;
        var label = (el.tagName === 'INPUT' ? el.value : el.textContent || el.value || '').replace(/\s+/g, ' ').trim().slice(0, 56);
        var origLabel = (el.getAttribute('data-firstrun-orig-text') || label).replace(/\s+/g, ' ').trim().slice(0, 56);
        if (!label && el.tagName !== 'SECTION' && el.tagName !== 'FORM') return;
        seen[sel] = true;
        nodes.push({
          selector: sel,
          tag: el.tagName.toLowerCase(),
          text: label || '<' + el.tagName.toLowerCase() + '>',
          origText: origLabel || label || '<' + el.tagName.toLowerCase() + '>',
          kind: /^H[1-3]$/.test(el.tagName)
            ? 'heading'
            : el.tagName === 'BUTTON' || el.tagName === 'A' || el.tagName === 'INPUT'
              ? 'cta'
              : 'section',
        });
      });
      window.parent.postMessage(
        {
          type: 'FIRSTRUN_DOM_OUTLINE',
          experimentId: cfg.experimentId,
          nodes: nodes,
        },
        '*',
      );
    } catch (e) {}
  }

  function renderClickOverlay() {
    if (!cfg.overlayElements.length || !document.body) return;
    document.querySelectorAll('.firstrun-heat-badge').forEach(function (n) {
      n.remove();
    });
    cfg.overlayElements.forEach(function (item) {
      if (!item.selector) return;
      var el = null;
      try {
        el = document.querySelector(item.selector);
      } catch (e) {
        el = null;
      }
      if (!el) return;
      el.style.outline = '2px solid #f59e0b';
      var badge = document.createElement('span');
      badge.className = 'firstrun-heat-badge';
      badge.textContent = item.clicks + ' clicks';
      badge.setAttribute(
        'style',
        [
          'display:inline-block',
          'margin-left:6px',
          'padding:2px 6px',
          'border-radius:999px',
          'background:#f59e0b',
          'color:#0f172a',
          'font-family:"SF Pro Display","SF Pro Text",-apple-system,BlinkMacSystemFont,sans-serif',
          'font-size:11px',
          'font-weight:700',
          'vertical-align:middle',
          'z-index:2147483645',
        ].join(';'),
      );
      if (el.parentNode) {
        el.insertAdjacentElement('afterend', badge);
      }
    });
  }

  function showToast(text) {
    if (!document.body) return;
    var existing = document.getElementById('firstrun-conversion-toast');
    if (existing) existing.remove();
    var toast = document.createElement('div');
    toast.id = 'firstrun-conversion-toast';
    toast.textContent = text;
    toast.setAttribute(
      'style',
      [
        'position:fixed',
        'bottom:16px',
        'right:16px',
        'z-index:2147483647',
        'padding:10px 14px',
        'border-radius:8px',
        'background:#050507',
        'border:1px solid #c7f55d',
        'color:#c7f55d',
        'font-family:"SF Pro Display","SF Pro Text",-apple-system,BlinkMacSystemFont,sans-serif',
        'font-size:12px',
        'font-weight:700',
        'box-shadow:0 8px 24px rgba(0,0,0,0.45)',
      ].join(';'),
    );
    document.body.appendChild(toast);
    setTimeout(function () {
      if (toast.parentNode) toast.remove();
    }, 3500);
  }

  function recordGoalClick(label, selector) {
    var elapsedMs = Math.max(1, Date.now() - startedAt);
    if (!goalAttentionSent) {
      goalAttentionSent = true;
      sendAttention('cta_click', { label: label, selector: selector, elapsedMs: elapsedMs });
    } else {
      sendAttention('element_click', { label: label, selector: selector, elapsedMs: elapsedMs });
    }

    var detail = {
      type: 'FIRSTRUN_GOAL_CLICK',
      experimentId: cfg.experimentId,
      variantKey: cfg.variantKey,
      label: label || '',
      selector: selector || '',
      elapsedMs: elapsedMs,
      alreadyConverted: converted,
    };

    if (window.parent && window.parent !== window) {
      converted = true;
      window.parent.postMessage(detail, '*');
    } else if (!converted && cfg.trackEndpoint && cfg.experimentId && cfg.visitorId) {
      converted = true;
      var trackUrl = resolveLocalEndpoint(cfg.trackEndpoint);
      var body = JSON.stringify({
        experimentId: cfg.experimentId,
        visitorId: cfg.visitorId,
        variantKey: cfg.variantKey,
        elapsedMs: elapsedMs,
        label: label || '',
      });
      if (navigator.sendBeacon) {
        navigator.sendBeacon(
          trackUrl,
          new Blob([body], { type: 'application/json' }),
        );
      } else {
        fetch(trackUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: body,
          keepalive: true,
        }).catch(function () {});
      }
    }

    var variantLabel = { control: 'Variant A (Control)', prefilled: 'Variant B', variant_b: 'Variant B', variant_c: 'Variant C' }[cfg.variantKey] || String(cfg.variantKey || 'Unknown variant').replace(/[_-]+/g, ' ');
    showToast('✓ Tracked (' + variantLabel + ' · ' + (elapsedMs / 1000).toFixed(1) + 's)');
  }

  function ensureInspectorTip() {
    if (!inspectorTip && document.body) {
      inspectorTip = document.createElement('div');
      inspectorTip.id = 'firstrun-inspector-tip';
      inspectorTip.setAttribute(
        'style',
        [
          'position:fixed',
          'pointer-events:none',
          'z-index:2147483647',
          'padding:3px 7px',
          'border-radius:4px',
          'background:#0f172a',
          'color:#38bdf8',
          'font-family:"SF Pro Display","SF Pro Text",-apple-system,BlinkMacSystemFont,sans-serif',
          'font-size:11px',
          'font-weight:600',
          'display:none',
          'box-shadow:0 2px 8px rgba(0,0,0,0.3)',
        ].join(';'),
      );
      document.body.appendChild(inspectorTip);
    }
    return inspectorTip;
  }

  function clearHoverHighlight() {
    if (hovered) {
      hovered.style.outline = hovered.getAttribute('data-prev-outline') || '';
      hovered = null;
    }
    if (inspectorTip) inspectorTip.style.display = 'none';
  }

  window.addEventListener('message', function (event) {
    var msg = event && event.data;
    if (!msg) return;
    if (msg.type === 'FIRSTRUN_LIVE_PATCH' && msg.variant) {
      v = msg.variant;
      applyVariant();
    } else if (msg.type === 'FIRSTRUN_SET_PICK_MODE') {
      currentPickMode = Boolean(msg.enabled);
      if (!currentPickMode) clearHoverHighlight();
    } else if (msg.type === 'FIRSTRUN_HIGHLIGHT_SELECTOR') {
      clearHoverHighlight();
      if (msg.selector) {
        try {
          var node = document.querySelector(msg.selector);
          if (node) {
            node.scrollIntoView({ behavior: 'smooth', block: 'center' });
            node.setAttribute('data-prev-outline', node.style.outline || '');
            node.style.outline = '2px solid #0284c7';
            hovered = node;
          }
        } catch (e) {}
      }
    }
  });

  document.addEventListener(
    'mousemove',
    function (ev) {
      if (!currentPickMode) return;
      var target = normalizePickTarget(ev.target);
      if (
        !target ||
        target === document.body ||
        target === document.documentElement ||
        target.id === 'firstrun-inspector-tip'
      ) {
        return;
      }
      if (hovered && hovered !== target) {
        hovered.style.outline = hovered.getAttribute('data-prev-outline') || '';
      }
      hovered = target;
      if (!target.hasAttribute('data-prev-outline')) {
        target.setAttribute('data-prev-outline', target.style.outline || '');
      }
      target.style.outline = '2px dashed #0284c7';
      var tip = ensureInspectorTip();
      if (tip) {
        var rect = target.getBoundingClientRect();
        tip.textContent =
          computeSelector(target) + ' · ' + Math.round(rect.width) + '×' + Math.round(rect.height);
        tip.style.left = Math.min(window.innerWidth - 220, Math.max(8, ev.clientX + 10)) + 'px';
        tip.style.top = Math.min(window.innerHeight - 28, Math.max(8, ev.clientY + 12)) + 'px';
        tip.style.display = 'block';
      }
    },
    true,
  );

  document.addEventListener(
    'submit',
    function (ev) {
      if (currentPickMode) {
        ev.preventDefault();
        ev.stopPropagation();
        return;
      }
      ev.preventDefault();
      if (Date.now() - lastGoalTrackAt < 400) return;
      lastGoalTrackAt = Date.now();
      var form = ev.target;
      sendAttention('form_submitted', { selector: computeSelector(form), label: 'Form Submit' });
      recordGoalClick('Form Submitted', computeSelector(form));
    },
    true,
  );

  document.addEventListener(
    'click',
    function (ev) {
      if (currentPickMode) {
        ev.preventDefault();
        ev.stopPropagation();
        var picked = normalizePickTarget(ev.target);
        if (!picked || picked.id === 'firstrun-inspector-tip') return;
        var sectionEl = picked.closest('section, header, footer, article');
        var sel = computeSelector(picked);
        var secSel = sectionEl ? computeSelector(sectionEl) : '';
        var cs = window.getComputedStyle ? window.getComputedStyle(picked) : null;
        clearHoverHighlight();
        if (window.parent && window.parent !== window) {
          window.parent.postMessage(
            {
              type: 'FIRSTRUN_ELEMENT_PICKED',
              experimentId: cfg.experimentId,
              selector: sel,
              sectionSelector: secSel,
              tag: picked.tagName.toLowerCase(),
              text: (picked.textContent || picked.value || '').trim().slice(0, 120),
              computedStyles: cs
                ? {
                    backgroundColor: rgbToHex(cs.backgroundColor),
                    textColor: rgbToHex(cs.color),
                    borderRadius: cs.borderRadius,
                    padding: cs.padding,
                    fontSize: cs.fontSize,
                    fontWeight: cs.fontWeight,
                  }
                : {},
            },
            '*',
          );
        }
        return;
      }

      var target =
        ev.target && ev.target.closest
          ? ev.target.closest('a, button, [role="button"], input[type="submit"], [data-firstrun-goal]')
          : null;
      if (!target) return;

      var selector = computeSelector(target);
      var label = (target.tagName === 'INPUT' ? target.value : target.textContent || target.value || '')
        .trim()
        .slice(0, 60);

      var isGoal =
        target.hasAttribute('data-firstrun-goal') ||
        (v.ctaSelector &&
          target.matches &&
          (function () {
            try {
              return target.matches(v.ctaSelector);
            } catch (e) {
              return false;
            }
          })());

      if (isGoal) {
        ev.preventDefault();
        lastGoalTrackAt = Date.now();
        recordGoalClick(label, selector);
        return;
      }

      if (target.type === 'submit' && target.closest('form')) {
        lastGoalTrackAt = Date.now();
        sendAttention('form_submitted', { selector: selector, label: label || 'Form Submit' });
        recordGoalClick(label || 'Form Submitted', selector);
        return;
      }

      if (target.tagName === 'A' && target.getAttribute('href')) {
        var href = target.getAttribute('href');
        if (href && !href.startsWith('#') && !href.startsWith('javascript:')) {
          lastGoalTrackAt = Date.now();
          recordGoalClick(label || target.textContent || 'Link', selector);
          target.setAttribute('target', '_blank');
          target.setAttribute('rel', 'noopener noreferrer');
        } else {
          sendAttention('element_click', { label: label, selector: selector });
        }
      } else {
        var hasExplicitGoal = Boolean(
          document.querySelector('[data-firstrun-goal]') ||
            (v.ctaSelector &&
              (function () {
                try {
                  return document.querySelector(v.ctaSelector);
                } catch (e) {
                  return null;
                }
              })()),
        );
        if (
          !hasExplicitGoal &&
          (target.tagName === 'BUTTON' ||
            target.getAttribute('role') === 'button' ||
            target.tagName === 'INPUT')
        ) {
          if (Date.now() - lastGoalTrackAt > 300) {
            lastGoalTrackAt = Date.now();
            recordGoalClick(label || 'Button Click', selector);
          }
        } else {
          sendAttention('element_click', { label: label, selector: selector });
        }
      }
    },
    true,
  );

  if (!currentPickMode) {
    sendAttention('page_view', {});
    window.addEventListener(
      'scroll',
      function () {
        var doc = document.documentElement;
        var body = document.body;
        var scrollTop = window.scrollY || doc.scrollTop || (body && body.scrollTop) || 0;
        var maxScroll = Math.max(1, (doc.scrollHeight || 1) - window.innerHeight);
        var pct = Math.round((scrollTop / maxScroll) * 100);
        if (pct > maxScrollPct) maxScrollPct = pct;
      },
      { passive: true },
    );

    window.addEventListener('pagehide', function () {
      if (maxScrollPct > 0) {
        sendAttention('scroll_depth', { scrollPct: maxScrollPct });
        if (window.parent && window.parent !== window) {
          window.parent.postMessage(
            {
              type: 'FIRSTRUN_GUARDRAIL_SCROLL',
              experimentId: cfg.experimentId,
              variantKey: cfg.variantKey,
              scrollPct: maxScrollPct,
            },
            '*',
          );
        } else if (cfg.trackEndpoint && cfg.experimentId && cfg.visitorId) {
          var gUrl = resolveLocalEndpoint(cfg.trackEndpoint);
          var gBody = JSON.stringify({
            experimentId: cfg.experimentId,
            visitorId: cfg.visitorId,
            variantKey: cfg.variantKey,
            metricName: 'max_scroll_pct',
            value: maxScrollPct,
          });
          if (navigator.sendBeacon) {
            navigator.sendBeacon(
              gUrl,
              new Blob([gBody], { type: 'application/json' }),
            );
          }
        }
      }
    });

    if (typeof IntersectionObserver !== 'undefined') {
      setTimeout(function () {
        var secObs = new IntersectionObserver(
          function (entries) {
            entries.forEach(function (entry) {
              if (entry.isIntersecting) {
                var s = computeSelector(entry.target);
                if (s && !seenSections[s]) {
                  seenSections[s] = true;
                  var h = entry.target.querySelector('h1, h2, h3');
                  sendAttention('section_viewed', {
                    selector: s,
                    label: h ? (h.textContent || '').trim().slice(0, 60) : s,
                  });
                }
              }
            });
          },
          { threshold: 0.35 },
        );
        document.querySelectorAll('section, header, footer, article').forEach(function (el) {
          secObs.observe(el);
        });
      }, 300);
    }
  }

  applyVariant();
  renderClickOverlay();
  setTimeout(emitDomOutline, 250);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      applyVariant();
      renderClickOverlay();
      emitDomOutline();
    });
  }
  if (typeof MutationObserver !== 'undefined' && document.documentElement) {
    obs = new MutationObserver(function () {
      applyVariant();
    });
    obs.observe(document.documentElement, { childList: true, subtree: true });
    setTimeout(function () {
      if (obs) {
        obs.disconnect();
        obs = null;
      }
    }, 6000);
  }
}

function buildInjectedRuntime({
  experimentId,
  variantKey,
  variantConfig,
  visitorId,
  trackEndpoint,
  attentionEndpoint,
  pickMode,
  overlayElements,
}) {
  const payload = serializeForInlineScript({
    experimentId: experimentId || null,
    variantKey: variantKey || 'control',
    variant: variantConfig || {},
    visitorId: visitorId || null,
    trackEndpoint: trackEndpoint || null,
    attentionEndpoint: attentionEndpoint || '/api/experiment/attention',
    pickMode: Boolean(pickMode),
    overlayElements: Array.isArray(overlayElements) ? overlayElements : [],
  });

  const fnSource = firstRunProxyRuntime.toString().replace(/<\/script/gi, '<\\/script');
  return `\n<script data-firstrun-runtime="1">(${fnSource})(${payload});</script>`;
}

/**
 * Rewrites fetched/snapshot HTML so it renders cleanly inside an iframe or standalone proxy URL
 * and applies the assigned Flagsmith variant + F12 live-patch + attention/conversion runtime.
 */
export function rewriteProxiedHtml({
  html,
  finalUrl,
  experimentId,
  variantKey,
  variantConfig,
  visitorId,
  trackEndpoint,
  pickMode = false,
  overlayElements = [],
}) {
  const $ = cheerio.load(html);

  $('meta[http-equiv]').each((_i, el) => {
    const equiv = ($(el).attr('http-equiv') || '').toLowerCase();
    if (equiv === 'content-security-policy' || equiv === 'x-frame-options') {
      $(el).remove();
    }
  });

  $('base').remove();
  const historyGuardTag =
    '<script data-firstrun-history-guard="1">(function(){try{var r=history.replaceState,p=history.pushState;history.replaceState=function(){try{return r.apply(this,arguments);}catch(e){}};history.pushState=function(){try{return p.apply(this,arguments);}catch(e){}};}catch(e){}})();</script>';
  if (finalUrl && finalUrl.startsWith('http') && !finalUrl.includes('.example.test')) {
    const baseTag = `<base href="${finalUrl.replace(/"/g, '&quot;')}">${historyGuardTag}`;
    if ($('head').length > 0) {
      $('head').prepend(baseTag);
    } else {
      $.root().prepend(`<head>${baseTag}</head>`);
    }
  }

  const runtimeScript = buildInjectedRuntime({
    experimentId,
    variantKey,
    variantConfig,
    visitorId,
    trackEndpoint,
    pickMode,
    overlayElements,
  });

  if ($('body').length > 0) {
    $('body').append(runtimeScript);
  } else {
    $.root().append(runtimeScript);
  }

  return $.html();
}

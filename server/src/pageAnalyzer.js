import * as cheerio from 'cheerio';

function cleanText(text, maxLen = 140) {
  const normalized = String(text || '').replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLen) return normalized;
  return `${normalized.slice(0, maxLen - 1).trimEnd()}…`;
}

function escapeAttrValue(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

export function buildSelector($, el) {
  const tag = el?.tagName?.toLowerCase();
  if (!tag) return null;

  const id = $(el).attr('id');
  if (id && /^[A-Za-z_][A-Za-z0-9_-]*$/.test(id)) {
    return `#${id}`;
  }

  const dataUia = $(el).attr('data-uia');
  if (dataUia && /^[A-Za-z0-9_.:-]+$/.test(dataUia)) {
    return `${tag}[data-uia="${escapeAttrValue(dataUia)}"]`;
  }

  const name = $(el).attr('name');
  if (tag === 'input' && name && /^[A-Za-z0-9_.:-]+$/.test(name)) {
    return `input[name="${escapeAttrValue(name)}"]`;
  }

  const href = $(el).attr('href');
  if (tag === 'a' && href && href.length < 120 && !href.startsWith('javascript:')) {
    return `a[href="${escapeAttrValue(href)}"]`;
  }

  const classAttr = ($(el).attr('class') || '')
    .split(/\s+/)
    .filter((c) => c && /^[A-Za-z_-][A-Za-z0-9_-]*$/.test(c))
    .slice(0, 2);
  if (classAttr.length > 0) {
    return `${tag}.${classAttr.join('.')}`;
  }

  return tag;
}

const CHROME_BUTTON_RE =
  /^(menu|main menu|close|cancel|clear search|submit search|search|google apps|previous|next|skip to content|sign in|log in|upload|add files|search by voice|search by image)$/i;

function extractCtaCandidates($) {
  const candidates = [];
  const seenText = new Set();

  const pushCandidate = (el, priority) => {
    const tag = el.tagName?.toLowerCase();
    const visibleText = tag === 'input' ? '' : cleanText($(el).text(), 48);
    const rawLabel =
      tag === 'input'
        ? $(el).attr('value') || $(el).attr('aria-label')
        : visibleText || $(el).attr('aria-label');
    const text = cleanText(rawLabel, 48);
    // Require real alphabetic words so numeric badges ("0+") or symbols don't hijack primary CTAs.
    if (!text || text.length < 2 || !/[a-zA-Z]{2,}/.test(text)) return;
    if (seenText.has(text.toLowerCase())) return;
    const selector = buildSelector($, el);
    if (!selector) return;
    const isIconOnly = tag !== 'input' && !visibleText;
    const inNav = $(el).closest('nav, [role="navigation"]').length > 0;
    const effectivePriority =
      priority + (inNav || CHROME_BUTTON_RE.test(text) ? 3 : 0) + (isIconOnly ? 5 : 0);
    seenText.add(text.toLowerCase());
    candidates.push({
      text,
      selector,
      tag,
      href: $(el).attr('href') || null,
      priority: effectivePriority,
    });
  };

  $(
    'main button, main [role="button"], main input[type="submit"], main a[class*="btn"], main a[class*="button"], main a[class*="cta"]',
  ).each((_i, el) => {
    if (candidates.length < 10) pushCandidate(el, 1);
  });

  $(
    'button, [role="button"], input[type="submit"], input[type="button"], a[class*="btn"], a[class*="button"], a[class*="cta"]',
  ).each((_i, el) => {
    if (candidates.length < 12) pushCandidate(el, 2);
  });

  if (candidates.length < 4) {
    $('main a, header a, p a, a').each((_i, el) => {
      if (candidates.length < 12) pushCandidate(el, 3);
    });
  }

  return candidates.sort((a, b) => a.priority - b.priority).slice(0, 6);
}

function extractSections($) {
  const sections = [];
  const seenSelectors = new Set();

  $('section, article, [data-uia], main > div').each((_i, el) => {
    if (sections.length >= 6) return;
    const tag = el.tagName?.toLowerCase();
    if (tag === 'footer' || tag === 'header' || $(el).closest('footer, nav').length > 0) {
      return;
    }
    if (tag === 'button' || tag === 'a' || tag === 'span' || tag === 'p' || tag === 'h1') {
      return;
    }
    const selector = buildSelector($, el);
    if (!selector || seenSelectors.has(selector) || selector === 'div' || selector === 'section') {
      return;
    }
    const heading = cleanText($(el).find('h2, h3').first().text(), 60);
    const snippet = cleanText($(el).text(), 80);
    if (!heading || snippet.length < 24) return;

    seenSelectors.add(selector);
    sections.push({
      selector,
      label: heading || snippet,
      tag,
    });
  });

  return sections;
}

function extractSubheadline($, h1El) {
  if (h1El.length > 0) {
    const nextP = h1El.nextAll('p, h2').first();
    const nextText = cleanText(nextP.text(), 140);
    if (nextText) {
      return {
        text: nextText,
        selector: buildSelector($, nextP[0]) || '',
      };
    }
  }
  const firstP = $('main p, header p, p').first();
  const pText = cleanText(firstP.text(), 140);
  if (pText) {
    return {
      text: pText,
      selector: buildSelector($, firstP[0]) || 'p',
    };
  }
  return { text: '', selector: '' };
}

function buildSuggestedHeadline(originalH1, title) {
  const base = originalH1 || title || 'This Product';
  const cleaned = base.replace(/\s*[|\-–—]\s*.*$/, '').trim() || base;
  if (cleaned.length > 48) {
    return `Quickstart: ${cleanText(cleaned, 52)}`;
  }
  return `${cleaned} — Start in 60 Seconds`;
}

function buildSuggestedCtaText(originalCta) {
  if (!originalCta) return 'Try Quickstart Now →';
  if (/learn more|more information|read more|docs|documentation/i.test(originalCta)) {
    return 'Start Interactive Guide →';
  }
  if (/sign up|get started|start|try/i.test(originalCta)) {
    return `${originalCta.replace(/[→>!]+$/, '').trim()} Free →`;
  }
  return `${cleanText(originalCta, 24)} →`;
}

/**
 * Extracts DOM structure (headline, subheadline, CTAs, sections, forms)
 * from a stripped copy so embedded <style>/<script> tags never pollute extracted copy.
 */
export function analyzeAndSuggestVariants(html, targetUrl) {
  const $ = cheerio.load(html);
  // Remove inline styles/scripts/SVGs before text inspection (fixes sites like google.com).
  $('style, script, noscript, svg').remove();

  const title = cleanText($('title').first().text(), 100) || new URL(targetUrl).hostname;
  const h1El = $('h1').first();
  const h1Text = cleanText(h1El.text(), 120);
  const hasH1 = h1El.length > 0 && Boolean(h1Text);
  const headlineSelector = hasH1 ? buildSelector($, h1El[0]) || 'h1' : 'h1';
  const sub = extractSubheadline($, h1El);
  const description = cleanText($('meta[name="description"]').attr('content'), 160);
  const ctas = extractCtaCandidates($);
  const sections = extractSections($);
  const headings = $('h2, h3')
    .slice(0, 6)
    .map((_i, el) => cleanText($(el).text(), 80))
    .get()
    .filter(Boolean);
  const hasForm = $('form').length > 0;
  const primaryCta = ctas[0] || null;
  const removableSection =
    sections.find((s) => !s.selector.includes('hero') && s.tag !== 'header' && s.tag !== 'footer') ||
    null;

  const suggestedHeadline = buildSuggestedHeadline(h1Text, title);
  const suggestedCta = buildSuggestedCtaText(primaryCta?.text);

  return {
    targetUrl,
    hostname: new URL(targetUrl).hostname,
    summary: {
      title,
      h1: h1Text || null,
      subheadline: sub.text || null,
      subheadlineSelector: sub.selector || null,
      description: description || null,
      hasForm,
      headings,
      ctas,
      sections,
    },
    variants: {
      control: {
        key: 'control',
        label: 'Control A (Original Live Site)',
        hypothesis: 'Baseline unmodified live page.',
        headlineSelector: hasH1 ? headlineSelector : '',
        headlineText: '',
        subheadlineSelector: sub.selector || '',
        subheadlineText: '',
        ctaSelector: primaryCta?.selector || 'a, button',
        ctaText: '',
        ctaHighlight: false,
        bannerText: '',
        bannerCtaText: '',
        removeSelectors: [],
        accentColor: '#0369a1',
      },
      prefilled: {
        key: 'prefilled',
        label: 'Variant B (Clarity Headline + High-Contrast CTA)',
        hypothesis: `Sharpening the primary value proposition and highlighting "${primaryCta?.text || 'CTA'}" increases first-click conversion without reducing scroll engagement.`,
        headlineSelector: hasH1 ? headlineSelector : '',
        headlineText: hasH1 ? suggestedHeadline : '',
        subheadlineSelector: sub.selector || '',
        subheadlineText: '',
        ctaSelector: primaryCta?.selector || 'a, button',
        ctaText: primaryCta ? suggestedCta : '',
        ctaHighlight: true,
        bannerText: hasH1
          ? ''
          : `Suggested Variant B for ${new URL(targetUrl).hostname}: ${suggestedHeadline}`,
        bannerCtaText: hasH1 ? '' : suggestedCta,
        removeSelectors: [],
        accentColor: '#0f766e',
      },
      variant_c: {
        key: 'variant_c',
        label: removableSection
          ? 'Variant C (Decluttered Flow + Action Bar)'
          : 'Variant C (Guided Action Bar + Quick CTA)',
        hypothesis: removableSection
          ? `Removing low-attention section "${cleanText(removableSection.label, 40)}" and adding a sticky action bar reduces bounce and lifts CTA clicks.`
          : 'Adding a focused top quickstart bar reduces time-to-first-action.',
        headlineSelector: hasH1 ? headlineSelector : '',
        headlineText: '',
        subheadlineSelector: sub.selector || '',
        subheadlineText: '',
        ctaSelector: primaryCta?.selector || 'a, button',
        ctaText: '',
        ctaHighlight: true,
        bannerText: `Quickstart Trial for ${cleanText(title, 42)} — jump directly to the main action:`,
        bannerCtaText: suggestedCta,
        removeSelectors: removableSection ? [removableSection.selector] : [],
        accentColor: '#b45309',
      },
    },
  };
}

function extractJsonObject(rawText) {
  const text = String(rawText || '').trim();
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : text;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('LLM response did not contain a valid JSON object.');
  }
  return JSON.parse(candidate.slice(start, end + 1));
}

function buildCroPrompt({ targetUrl, summary, baseVariants }) {
  return `You are a senior Conversion Rate Optimization (CRO) engineer helping a startup A/B/C test their website with Flagsmith.
Given this real extracted page DOM summary:
${JSON.stringify({
  targetUrl,
  title: summary.title,
  h1: summary.h1,
  subheadline: summary.subheadline,
  headings: summary.headings || [],
  description: summary.description,
  hasForm: summary.hasForm,
  primaryCta: summary.ctas?.[0] || null,
  sections: (summary.sections || []).map((s) => ({ selector: s.selector, label: s.label })),
})}

Return ONLY valid JSON (no markdown outside JSON) with two improved variants ("prefilled" as Variant B and "variant_c" as Variant C) tailored specifically to this website's real domain, pricing, or value proposition (NEVER invent outdated product names not present in title/h1/headings):
{
  "prefilled": {
    "label": "short descriptive title (<=45 chars)",
    "hypothesis": "one clear sentence explaining why Variant B improves clicks/attention",
    "headlineText": "rewritten high-clarity H1 copy (or empty string if site has no H1)",
    "subheadlineText": "optional clearer subheadline copy (or empty string)",
    "ctaText": "punchy action-oriented CTA button text (<=28 chars)",
    "bannerText": "optional sticky top bar copy if page has no H1, else empty string",
    "bannerCtaText": "optional button text if bannerText is non-empty",
    "removeSelectors": []
  },
  "variant_c": {
    "label": "short descriptive title (<=45 chars)",
    "hypothesis": "one clear sentence explaining why Variant C improves conversion (e.g. removing clutter section or adding urgency/social proof bar)",
    "headlineText": "alternative bold angle headline (or empty string if site has no H1)",
    "subheadlineText": "optional subheadline focusing on low risk / speed (or empty string)",
    "ctaText": "alternative CTA text (<=28 chars)",
    "bannerText": "concise sticky quick-action banner copy",
    "bannerCtaText": "short banner CTA button text",
    "removeSelectors": ["at most one CSS selector from summary.sections that is low-value/redundant clutter, or []"]
  }
}

Constraints:
- Only put selectors inside removeSelectors that appear verbatim in summary.sections and are NOT the hero/header/footer.
- Keep copy realistic, concise, and faithful to the target site's currency, product, and audience.
- Default baseline selectors for reference: headlineSelector="${baseVariants.control.headlineSelector}", ctaSelector="${baseVariants.control.ctaSelector}".`;
}

async function callGemini({ apiKey, prompt }) {
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    signal: AbortSignal.timeout(15000),
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.5,
        responseMimeType: 'application/json',
      },
    }),
  });
  if (!res.ok) {
    throw new Error(`Gemini API HTTP ${res.status}`);
  }
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  return extractJsonObject(text);
}

async function callOpenAICompatible({ url, apiKey, model, prompt, useJsonFormat = true }) {
  const body = {
    model,
    temperature: 0.5,
    messages: [
      { role: 'system', content: 'You output strictly valid JSON for CRO A/B/C experiments.' },
      { role: 'user', content: prompt },
    ],
  };
  if (useJsonFormat) {
    body.response_format = { type: 'json_object' };
  }

  const res = await fetch(url, {
    method: 'POST',
    signal: AbortSignal.timeout(18000),
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    // Some models reject response_format=json_object; retry once without it.
    if (res.status === 400 && useJsonFormat) {
      return callOpenAICompatible({ url, apiKey, model, prompt, useJsonFormat: false });
    }
    throw new Error(`LLM API HTTP ${res.status}: ${errText.slice(0, 140)}`);
  }

  const data = await res.json();
  return extractJsonObject(data?.choices?.[0]?.message?.content);
}

async function callGroq({ apiKey, prompt, env }) {
  const preferred = env.GROQ_MODEL?.trim();
  const candidates = preferred
    ? [preferred]
    : ['openai/gpt-oss-20b', 'openai/gpt-oss-120b', 'qwen/qwen3.8-27b'];

  let lastErr;
  for (const model of candidates) {
    try {
      const parsed = await callOpenAICompatible({
        url: 'https://api.groq.com/openai/v1/chat/completions',
        apiKey,
        model,
        prompt,
      });
      return { parsed, model };
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr;
}

function mergeAiPatch(baseVariant, aiPatch, validSectionSelectors) {
  if (!aiPatch || typeof aiPatch !== 'object') return baseVariant;
  const safeRemovals = Array.isArray(aiPatch.removeSelectors)
    ? aiPatch.removeSelectors.filter((sel) => validSectionSelectors.has(sel)).slice(0, 1)
    : baseVariant.removeSelectors;

  return {
    ...baseVariant,
    label: typeof aiPatch.label === 'string' && aiPatch.label.trim() ? aiPatch.label.trim() : baseVariant.label,
    hypothesis:
      typeof aiPatch.hypothesis === 'string' && aiPatch.hypothesis.trim()
        ? aiPatch.hypothesis.trim()
        : baseVariant.hypothesis,
    headlineText:
      typeof aiPatch.headlineText === 'string' ? aiPatch.headlineText.trim() : baseVariant.headlineText,
    subheadlineText:
      typeof aiPatch.subheadlineText === 'string'
        ? aiPatch.subheadlineText.trim()
        : baseVariant.subheadlineText,
    ctaText: typeof aiPatch.ctaText === 'string' ? aiPatch.ctaText.trim() : baseVariant.ctaText,
    bannerText:
      typeof aiPatch.bannerText === 'string' ? aiPatch.bannerText.trim() : baseVariant.bannerText,
    bannerCtaText:
      typeof aiPatch.bannerCtaText === 'string'
        ? aiPatch.bannerCtaText.trim()
        : baseVariant.bannerCtaText,
    removeSelectors: safeRemovals,
  };
}

export function detectLlmProvider(env = process.env) {
  if (env.GEMINI_API_KEY?.trim()) {
    return { provider: 'gemini', apiKey: env.GEMINI_API_KEY.trim() };
  }
  if (env.GROQ_API_KEY?.trim()) {
    return { provider: 'groq', apiKey: env.GROQ_API_KEY.trim() };
  }
  if (env.OPENAI_API_KEY?.trim()) {
    return { provider: 'openai', apiKey: env.OPENAI_API_KEY.trim() };
  }
  return { provider: 'heuristic', apiKey: null };
}

/**
 * Enhances heuristic DOM suggestions with an LLM CRO pass when GEMINI_API_KEY,
 * GROQ_API_KEY, or OPENAI_API_KEY is configured, falling back gracefully on error.
 */
export async function generateAiVariantSuggestions({ targetUrl, analysis, env = process.env }) {
  const { provider, apiKey } = detectLlmProvider(env);
  if (!apiKey) {
    return {
      variants: analysis.variants,
      generatedBy: 'heuristic',
      aiNote: 'Set GEMINI_API_KEY, GROQ_API_KEY, or OPENAI_API_KEY in .env for LLM-tailored CRO copy.',
    };
  }

  const prompt = buildCroPrompt({
    targetUrl,
    summary: analysis.summary,
    baseVariants: analysis.variants,
  });
  const validSections = new Set((analysis.summary.sections || []).map((s) => s.selector));

  try {
    let parsed;
    let modelUsed = provider;

    if (provider === 'gemini') {
      parsed = await callGemini({ apiKey, prompt });
    } else if (provider === 'groq') {
      const groqOut = await callGroq({ apiKey, prompt, env });
      parsed = groqOut.parsed;
      modelUsed = `groq (${groqOut.model})`;
    } else {
      const model = env.OPENAI_MODEL || 'gpt-4o-mini';
      parsed = await callOpenAICompatible({
        url: 'https://api.openai.com/openai/v1/chat/completions'.replace('/openai/', '/v1/'),
        apiKey,
        model,
        prompt,
      });
      modelUsed = `openai (${model})`;
    }

    return {
      variants: {
        control: analysis.variants.control,
        prefilled: mergeAiPatch(analysis.variants.prefilled, parsed?.prefilled, validSections),
        variant_c: mergeAiPatch(analysis.variants.variant_c, parsed?.variant_c, validSections),
      },
      generatedBy: modelUsed,
      aiNote: `Variants generated with ${modelUsed}.`,
    };
  } catch (err) {
    return {
      variants: analysis.variants,
      generatedBy: 'heuristic',
      aiNote: `${provider} fallback to heuristic: ${err?.message || 'request failed'}`,
    };
  }
}

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export function resolveProvider(env = process.env) {
  const baseOverride = env.HARNESS_REVIEW_BASE_URL || '';
  let provider = env.HARNESS_REVIEW_PROVIDER;
  if (!provider) {
    if (baseOverride) provider = 'openai';
    else if (env.ANTHROPIC_API_KEY && !env.OPENAI_API_KEY && !env.HARNESS_REVIEW_API_KEY) provider = 'anthropic';
    else provider = 'openai';
  }
  if (provider !== 'openai' && provider !== 'anthropic') {
    throw new Error('HARNESS_REVIEW_PROVIDER must be "openai" or "anthropic".');
  }
  const apiKey =
    env.HARNESS_REVIEW_API_KEY ||
    (provider === 'anthropic' ? env.ANTHROPIC_API_KEY : env.OPENAI_API_KEY) ||
    env.OPENAI_API_KEY ||
    env.ANTHROPIC_API_KEY ||
    '';
  const model = env.HARNESS_REVIEW_MODEL || (provider === 'anthropic' ? 'claude-sonnet-4-5' : 'gpt-4o');
  const baseUrl = (baseOverride || (provider === 'anthropic' ? 'https://api.anthropic.com' : 'https://api.openai.com/v1')).replace(/\/$/, '');
  return { provider, apiKey, model, baseUrl };
}

export function createFetchProvider(config, fetchImpl = fetch) {
  return {
    config,
    async complete(prompt, screenshots, root) {
      if (!config.apiKey) {
        throw new Error('Set HARNESS_REVIEW_API_KEY or OPENAI_API_KEY / ANTHROPIC_API_KEY, or pass --dry-run.');
      }
      if (config.provider === 'anthropic') return anthropic(config, prompt, screenshots, root, fetchImpl);
      return openai(config, prompt, screenshots, root, fetchImpl);
    },
  };
}

async function openai(config, prompt, screenshots, root, fetchImpl) {
  const content = [{ type: 'text', text: prompt }, ...imageParts(screenshots, root, 'openai')];
  const response = await fetchImpl(`${config.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: config.model,
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'You are a fresh-context design reviewer. Reply with JSON only.' },
        { role: 'user', content },
      ],
    }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(apiError('OpenAI-compatible review', response.status, body));
  }
  const text = body.choices?.[0]?.message?.content;
  if (!text) throw new Error('The review model returned an empty response.');
  return text;
}

async function anthropic(config, prompt, screenshots, root, fetchImpl) {
  const content = [...imageParts(screenshots, root, 'anthropic'), { type: 'text', text: prompt }];
  const response = await fetchImpl(`${config.baseUrl}/v1/messages`, {
    method: 'POST',
    headers: {
      'x-api-key': config.apiKey,
      'anthropic-version': '2023-06-01',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: config.model,
      max_tokens: 4096,
      temperature: 0,
      system: 'You are a fresh-context design reviewer. Reply with JSON only.',
      messages: [{ role: 'user', content }],
    }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(apiError('Anthropic review', response.status, body));
  }
  const text = (body.content ?? []).filter((part) => part.type === 'text').map((part) => part.text).join('\n');
  if (!text) throw new Error('The review model returned an empty response.');
  return text;
}

function imageParts(screenshots, root, provider) {
  return screenshots.slice(0, 18).map((shot) => {
    const bytes = readFileSync(resolvePath(root, shot.path)).toString('base64');
    if (provider === 'anthropic') {
      return { type: 'image', source: { type: 'base64', media_type: 'image/png', data: bytes } };
    }
    return { type: 'image_url', image_url: { url: `data:image/png;base64,${bytes}` } };
  });
}

function resolvePath(root, file) {
  return resolve(root, file);
}

function apiError(label, status, body) {
  const message = body?.error?.message || body?.message || JSON.stringify(body).slice(0, 400);
  return `${label} failed (${status}): ${message}`;
}


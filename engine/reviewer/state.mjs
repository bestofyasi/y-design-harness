import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export const MAX_RETRIES = 2;

export function emptyState() {
  return {
    maxRetries: MAX_RETRIES,
    retriesUsed: 0,
    escalated: false,
    lastVerdict: null,
    history: [],
  };
}

export function loadState(file) {
  if (!existsSync(file)) return emptyState();
  const data = JSON.parse(readFileSync(file, 'utf8'));
  const retriesUsed = Number(data.retriesUsed) || 0;
  return {
    maxRetries: MAX_RETRIES,
    retriesUsed,
    escalated: Boolean(data.escalated) || retriesUsed >= MAX_RETRIES,
    lastVerdict: data.lastVerdict ?? null,
    history: Array.isArray(data.history) ? data.history : [],
  };
}

export function gateState(state) {
  if (state.escalated || state.retriesUsed >= state.maxRetries) {
    return {
      allowed: false,
      reason: `Gate 2 already failed ${state.maxRetries} times. Stop the agent fix loop and escalate to a human reviewer.`,
    };
  }
  return { allowed: true, reason: '' };
}

export function recordVerdict(state, verdict, findingCount, at = new Date().toISOString()) {
  const next = {
    maxRetries: MAX_RETRIES,
    retriesUsed: state.retriesUsed,
    escalated: false,
    lastVerdict: verdict,
    history: [...state.history, { at, verdict, findings: findingCount }],
  };
  if (verdict === 'pass') {
    next.retriesUsed = 0;
    next.escalated = false;
    return next;
  }
  next.retriesUsed = state.retriesUsed + 1;
  next.escalated = next.retriesUsed >= MAX_RETRIES;
  return next;
}

export function saveState(file, state) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(state, null, 2)}\n`);
}

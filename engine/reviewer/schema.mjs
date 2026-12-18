const SEVERITIES = new Set(['error', 'warning', 'info']);

export function parseReviewJson(text) {
  const trimmed = String(text ?? '').trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced ? fenced[1].trim() : trimmed;
  const start = body.indexOf('{');
  const end = body.lastIndexOf('}');
  if (start === -1 || end < start) {
    throw new Error('Model output did not contain a JSON object.');
  }
  return JSON.parse(body.slice(start, end + 1));
}

export function validateReview(value) {
  const errors = [];
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { ok: false, errors: ['Review output must be a JSON object.'] };
  }
  if (value.verdict !== 'pass' && value.verdict !== 'fail') {
    errors.push('verdict must be "pass" or "fail".');
  }
  if (!Array.isArray(value.findings)) {
    errors.push('findings must be an array.');
  } else {
    value.findings.forEach((finding, index) => {
      if (!finding || typeof finding !== 'object') {
        errors.push(`findings[${index}] must be an object.`);
        return;
      }
      for (const key of ['ruleId', 'severity', 'route', 'viewport', 'issue', 'fixHint']) {
        if (finding[key] === undefined || finding[key] === null || String(finding[key]).trim() === '') {
          errors.push(`findings[${index}].${key} is required.`);
        }
      }
      if (finding.severity !== undefined && !SEVERITIES.has(finding.severity)) {
        errors.push(`findings[${index}].severity must be error, warning, or info.`);
      }
    });
    if (value.verdict === 'fail' && value.findings.length === 0) {
      errors.push('A fail verdict needs at least one finding.');
    }
    if (value.verdict === 'pass' && value.findings.some((finding) => finding?.severity === 'error')) {
      errors.push('A pass verdict cannot include error findings.');
    }
  }
  return { ok: errors.length === 0, errors };
}

export function normalizeReview(value) {
  return {
    verdict: value.verdict,
    findings: value.findings.map((finding) => ({
      ruleId: String(finding.ruleId),
      severity: String(finding.severity),
      route: String(finding.route),
      viewport: normalizeViewport(finding.viewport),
      issue: String(finding.issue),
      fixHint: String(finding.fixHint),
    })),
  };
}

function normalizeViewport(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : String(value);
}

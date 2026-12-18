import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadPack } from '../load-pack.mjs';
import { formatViolation } from '../lib/format.mjs';
import { checkFiles, collectFiles, loadBanned } from './static.mjs';
import { runTypecheck } from './types.mjs';
import { runRuntime } from './runtime.mjs';
import { writeReport } from './report.mjs';

export async function runCheck({ start, options }) {
  const loaded = loadPack(start);
  const { root, packDir, pack } = loaded;
  const scanList = options.scan.length > 0 ? options.scan : loaded.scan;
  const files = await collectFiles(scanList.map((entry) => resolve(root, entry)));
  const banned = loadBanned(resolve(root, 'engine'));
  const forbiddenPath = resolve(packDir, pack.paths?.forbidden ?? 'forbidden.json');
  const forbidden = JSON.parse(readFileSync(forbiddenPath, 'utf8'));

  const violations = [];
  if (files.length === 0) {
    violations.push({
      ruleId: 'scan-empty',
      severity: 'error',
      file: 'harness.config.json',
      line: 1,
      message: `No source files found in: ${scanList.join(', ')}`,
      fixHint: 'Set harness.config.json "scan" to the UI source, for example ["src"].',
    });
  } else {
    violations.push(...checkFiles({ root, files, banned, forbidden }));
  }

  const skipTypes = options.staticOnly || options.skipTypecheck;
  const skipRuntime = options.staticOnly || options.skipRuntime;
  let typeViolations = [];
  let runtime = { violations: [], screenshots: [], rows: [] };

  if (!skipTypes) typeViolations = runTypecheck(root);
  if (!skipRuntime) runtime = await runRuntime({ root, pack, packDir, banned });

  const all = [...violations, ...typeViolations, ...runtime.violations].sort(compareViolations);
  const errors = all.filter((item) => item.severity !== 'warning');
  const ok = errors.length === 0;

  if (!options.staticOnly) {
    writeReport(root, {
      ok,
      pack: pack.name ?? packDir,
      summary: summaryRows({
        files: files.length,
        staticErrors: violations.filter((item) => item.severity !== 'warning').length,
        typeErrors: typeViolations.length,
        runtime,
        skipRuntime,
        minTap: minTapFrom(packDir, pack),
      }),
      rows: runtime.rows,
      screenshots: runtime.screenshots,
      violations: errors,
    });
  }

  if (errors.length > 0) {
    console.log(`Gate 1 failed with ${errors.length} error${errors.length === 1 ? '' : 's'}.\n`);
    console.log(errors.map(formatViolation).join('\n\n'));
    if (!options.staticOnly) console.log('\nReport: harness-report/report.md');
    return 1;
  }

  if (options.staticOnly) {
    console.log(`Static checks passed (${files.length} files).`);
    return 0;
  }

  console.log('Gate 1 passed.');
  console.log('Report: harness-report/report.md');
  console.log(`Screenshots: ${runtime.screenshots.length}`);
  return 0;
}

function summaryRows({ files, staticErrors, typeErrors, runtime, skipRuntime, minTap }) {
  const runtimeErrors = runtime.violations ?? [];
  const overflow = runtimeErrors.filter((item) => item.ruleId === 'no-horizontal-overflow').length;
  const taps = runtimeErrors.filter((item) => item.ruleId === 'min-tap-target').length;
  const primary = runtimeErrors.filter((item) => item.ruleId === 'max-one-primary-cta-per-screen').length;
  const axe = runtimeErrors.filter((item) => item.ruleId.startsWith('axe:')).length;
  const routeFails = runtimeErrors.filter((item) => item.ruleId === 'preview-route' || item.ruleId === 'preview-runtime').length;
  return [
    {
      check: 'Static rules',
      result: staticErrors === 0 ? 'Pass' : 'Fail',
      detail: `${files} files, ${staticErrors} errors`,
    },
    {
      check: 'TypeScript',
      result: typeErrors === 0 ? 'Pass' : 'Fail',
      detail: typeErrors === 0 ? 'tsc --noEmit' : `${typeErrors} errors`,
    },
    {
      check: 'Primary action',
      result: skipRuntime ? 'Skipped' : primary === 0 && routeFails === 0 ? 'Pass' : 'Fail',
      detail: 'max 1 per screen',
    },
    {
      check: 'Accessibility',
      result: skipRuntime ? 'Skipped' : axe === 0 && routeFails === 0 ? 'Pass' : 'Fail',
      detail: 'axe-core WCAG 2.1 A/AA',
    },
    {
      check: 'Horizontal overflow',
      result: skipRuntime ? 'Skipped' : overflow === 0 && routeFails === 0 ? 'Pass' : 'Fail',
      detail: 'preview viewports',
    },
    {
      check: 'Tap targets',
      result: skipRuntime ? 'Skipped' : taps === 0 && routeFails === 0 ? 'Pass' : 'Fail',
      detail: `minimum ${minTap}px`,
    },
    {
      check: 'Screenshots',
      result: skipRuntime ? 'Skipped' : routeFails === 0 ? 'Pass' : 'Fail',
      detail: `${runtime.screenshots?.length ?? 0} images in harness-report/screenshots`,
    },
  ];
}

function minTapFrom(packDir, pack) {
  try {
    const tokens = JSON.parse(readFileSync(resolve(packDir, pack.paths?.tokens ?? 'tokens.json'), 'utf8'));
    return tokens.constraints?.minTapTargetPx ?? 44;
  } catch {
    return 44;
  }
}

function compareViolations(a, b) {
  return a.file.localeCompare(b.file) || a.line - b.line || a.ruleId.localeCompare(b.ruleId);
}

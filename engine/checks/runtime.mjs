import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';

const INTERACTIVE = 'a, button, input, select, textarea, summary, [role="button"], [role="link"]';

export async function runRuntime({ root, pack, packDir, banned }) {
  const violations = [];
  const screenshots = [];
  const rows = [];
  const logs = [];
  let server;
  let browser;

  const preview = pack.preview ?? {};
  if (!preview.command || !preview.url) {
    return {
      violations: [
        violation(
          'preview-config',
          'pack.json',
          1,
          'pack.json preview.command and preview.url are required.',
          'Add a preview command and URL to the active pack.json.',
        ),
      ],
      screenshots,
      rows,
    };
  }

  const screenshotDir = resolve(root, 'harness-report/screenshots');
  rmSync(screenshotDir, { recursive: true, force: true });
  mkdirSync(screenshotDir, { recursive: true });

  const tokensPath = resolve(packDir, pack.paths?.tokens ?? 'tokens.json');
  const tokens = JSON.parse(readFileSync(tokensPath, 'utf8'));
  const minTap = Number(tokens.constraints?.minTapTargetPx ?? 44);
  const routes = preview.stateRoutes ?? [];
  const viewports = preview.viewports ?? [375, 768, 1440];
  const domRules = (banned.rules ?? []).filter((rule) => rule.patternType === 'dom');

  try {
    server = startPreview(preview.command, root, logs);
    await waitForUrl(preview.url, server);
    const playwright = await import('playwright');
    const axeModule = await import('@axe-core/playwright');
    const AxeBuilder = axeModule.default ?? axeModule.AxeBuilder;
    browser = await playwright.chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-dev-shm-usage'],
    });
    const context = await browser.newContext();
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    await page.emulateMedia({ reducedMotion: 'reduce' });

    for (const route of routes) {
      for (const viewport of viewports) {
        const row = {
          name: route.name,
          path: route.path,
          viewport,
          screenshot: `harness-report/screenshots/${route.name}-${viewport}.png`,
          overflow: 'pass',
          tap: 'pass',
          primary: 'pass',
          axe: 'pass',
        };
        rows.push(row);
        try {
          await page.setViewportSize({ width: Number(viewport), height: heightFor(viewport) });
          const target = new URL(route.path, preview.url).href;
          await page.goto(target, { waitUntil: 'load', timeout: 20000 });
          await page.waitForSelector('main');
          await Promise.race([
            page.evaluate(async () => {
              if (document.fonts?.ready) await document.fonts.ready;
            }),
            delay(3000),
          ]);
          const shotPath = resolve(root, row.screenshot);
          await page.screenshot({ path: shotPath, fullPage: true });
          screenshots.push(row.screenshot);

          const overflow = await page.evaluate(() => {
            const doc = document.documentElement;
            const scrollWidth = Math.max(doc.scrollWidth, document.body?.scrollWidth ?? 0);
            const clientWidth = doc.clientWidth;
            return { scrollWidth, clientWidth, overflow: scrollWidth - clientWidth };
          });
          if (overflow.overflow > 1) {
            row.overflow = 'fail';
            violations.push(
              violation(
                'no-horizontal-overflow',
                `preview:${route.name}`,
                Number(viewport),
                `${route.path} at ${viewport}px overflows by ${overflow.overflow}px (scrollWidth ${overflow.scrollWidth}, clientWidth ${overflow.clientWidth}).`,
                'Keep content inside the viewport. Let long text wrap and avoid fixed widths wider than the screen.',
              ),
            );
          }

          const tapFailures = await page.evaluate(
            ({ selector, min }) => {
              const failures = [];
              for (const el of document.querySelectorAll(selector)) {
                if (el.closest('[aria-hidden="true"]')) continue;
                const style = window.getComputedStyle(el);
                if (style.display === 'none' || style.visibility === 'hidden') continue;
                const box = el.getBoundingClientRect();
                if (box.width < 2 || box.height < 2) continue;
                if (box.width < min || box.height < min) {
                  const text = (el.getAttribute('aria-label') || el.textContent || el.getAttribute('placeholder') || el.tagName)
                    .trim()
                    .replace(/\s+/g, ' ')
                    .slice(0, 60);
                  failures.push({
                    tag: el.tagName.toLowerCase(),
                    text,
                    width: Math.round(box.width),
                    height: Math.round(box.height),
                  });
                }
              }
              return failures;
            },
            { selector: INTERACTIVE, min: minTap },
          );
          if (tapFailures.length > 0) {
            row.tap = 'fail';
            for (const failure of tapFailures) {
              violations.push(
                violation(
                  'min-tap-target',
                  `preview:${route.name}`,
                  Number(viewport),
                  `${route.path} at ${viewport}px: <${failure.tag}> "${failure.text}" is ${failure.width}×${failure.height}px.`,
                  `Increase this control to at least ${minTap}×${minTap}px (min-h-tap min-w-tap).`,
                ),
              );
            }
          }

          for (const rule of domRules) {
            const count = await page.locator(rule.selector).count();
            const maxCount = rule.maxCount ?? 1;
            if (count > maxCount) {
              row.primary = 'fail';
              violations.push(
                violation(
                  rule.id,
                  `preview:${route.name}`,
                  Number(viewport),
                  `${route.path} at ${viewport}px: ${rule.message} Found ${count}.`,
                  rule.fixHint,
                ),
              );
            }
          }

          const axe = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
            .analyze();
          if (axe.violations.length > 0) {
            row.axe = 'fail';
            for (const item of axe.violations) {
              const sample = item.nodes[0]?.target?.join(' ') ?? 'document';
              violations.push(
                violation(
                  `axe:${item.id}`,
                  `preview:${route.name}`,
                  Number(viewport),
                  `${route.path} at ${viewport}px: ${item.help} (${item.nodes.length} node${item.nodes.length === 1 ? '' : 's'}, first: ${sample}).`,
                  `${item.description} ${item.helpUrl}`.trim(),
                ),
              );
            }
          }
        } catch (error) {
          row.overflow = 'fail';
          violations.push(
            violation(
              'preview-route',
              `preview:${route.name}`,
              Number(viewport),
              `${route.path} at ${viewport}px failed: ${error.message}`,
              'Open this route in the preview server and fix the runtime error, then re-run npm run harness:check.',
            ),
          );
        }
      }
    }
  } catch (error) {
    violations.push(
      violation(
        'preview-runtime',
        'pack.json',
        1,
        `${error.message}${logs.length ? `\n${logs.slice(-30).join('')}` : ''}`,
        browserFix(error, preview),
      ),
    );
  } finally {
    if (browser) await browser.close().catch(() => {});
    stopServer(server);
  }

  return { violations, screenshots, rows };
}

function startPreview(command, root, logs) {
  const child = spawn(command, {
    cwd: root,
    shell: true,
    detached: true,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: {
      ...process.env,
      CI: 'true',
      BROWSER: 'none',
      FORCE_COLOR: '0',
    },
  });
  const capture = (chunk) => {
    logs.push(String(chunk));
    if (logs.length > 200) logs.shift();
  };
  child.stdout?.on('data', capture);
  child.stderr?.on('data', capture);
  return child;
}

async function waitForUrl(url, child, timeoutMs = 60000) {
  const start = Date.now();
  let lastError = 'no response';
  while (Date.now() - start < timeoutMs) {
    if (child.exitCode !== null) {
      throw new Error(`Preview server exited with code ${child.exitCode}.`);
    }
    try {
      const response = await fetch(url, { redirect: 'follow' });
      if (response.status < 500) return;
      lastError = `HTTP ${response.status}`;
    } catch (error) {
      lastError = error.message;
    }
    await delay(250);
  }
  throw new Error(`Preview server did not respond at ${url} within ${timeoutMs}ms (${lastError}).`);
}

function stopServer(child) {
  if (!child?.pid) return;
  child.stdout?.destroy();
  child.stderr?.destroy();
  try {
    process.kill(-child.pid, 'SIGTERM');
  } catch {
    try {
      child.kill('SIGTERM');
    } catch {
      // already gone
    }
  }
  const timer = setTimeout(() => {
    try {
      process.kill(-child.pid, 'SIGKILL');
    } catch {
      // already gone
    }
  }, 1500);
  timer.unref();
}

function heightFor(viewport) {
  if (Number(viewport) <= 375) return 812;
  if (Number(viewport) <= 768) return 1024;
  return 900;
}

function browserFix(error, preview) {
  if (/Executable doesn't exist|browserType\.launch|Please run the following command/i.test(String(error.message))) {
    return 'Install Chromium with `npx playwright install chromium`, then re-run `npm run harness:check`.';
  }
  return `Run the pack preview command (\`${preview.command}\`) and confirm ${preview.url} is free, then re-run \`npm run harness:check\`.`;
}

function violation(ruleId, file, line, message, fixHint) {
  return { ruleId, severity: 'error', file, line, message, fixHint };
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

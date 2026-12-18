import { createRequire } from 'node:module';
import { lstat, readdir } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { basename, extname, join, resolve } from 'node:path';
import { toPosix } from '../lib/format.mjs';

const require = createRequire(import.meta.url);
const ts = require('typescript');

const SOURCE_EXT = new Set(['.tsx', '.ts', '.jsx', '.js', '.css', '.html']);
const SKIP_DIRS = new Set(['node_modules', 'dist', 'harness-report', '.git']);

export async function collectFiles(paths) {
  const files = [];
  for (const entry of paths) {
    await walk(resolve(entry), files);
  }
  return files.sort();
}

async function walk(entry, files) {
  let stat;
  try {
    stat = await lstat(entry);
  } catch {
    throw new Error(`Scan path not found: ${entry}`);
  }
  if (stat.isFile()) {
    if (SOURCE_EXT.has(extname(entry))) files.push(entry);
    return;
  }
  if (!stat.isDirectory()) return;
  if (SKIP_DIRS.has(basename(entry))) return;
  const names = await readdir(entry);
  for (const name of names) {
    await walk(join(entry, name), files);
  }
}

export function loadBanned(engineDir) {
  return JSON.parse(readFileSync(resolve(engineDir, 'banned.json'), 'utf8'));
}

export function checkFiles({ root, files, banned, forbidden }) {
  const violations = [];
  const regexRules = (banned.rules ?? []).filter((rule) => rule.patternType === 'regex');
  const astRules = (banned.rules ?? []).filter((rule) => rule.patternType === 'ast');

  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    const display = toPosix(root, file);
    for (const rule of regexRules) applyRegex(rule, display, text, violations);
    const ext = extname(file);
    if (ext === '.tsx' || ext === '.jsx' || ext === '.ts' || ext === '.js') {
      const source = ts.createSourceFile(
        file,
        text,
        ts.ScriptTarget.Latest,
        true,
        ext === '.tsx' || ext === '.jsx' ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
      );
      applyAst(astRules, source, display, violations);
      applyForbidden(forbidden, source, display, violations);
    }
    applyGlossary(forbidden.glossaryLint ?? [], display, text, violations);
  }

  return violations;
}

function applyRegex(rule, file, text, violations) {
  let re;
  try {
    re = new RegExp(rule.pattern, 'g');
  } catch (error) {
    violations.push(makeViolation(rule.id, file, 1, `Invalid regex: ${error.message}`, 'Fix the pattern in engine/banned.json.'));
    return;
  }
  for (const match of text.matchAll(re)) {
    if (!match[0]) continue;
    const line = lineAt(text, match.index ?? 0);
    violations.push(makeViolation(rule.id, file, line, rule.message, rule.fixHint, rule.severity));
  }
}

function applyAst(rules, source, file, violations) {
  const interesting = rules.filter((rule) => rule.selector);
  if (interesting.length === 0) return;

  function visit(node, stack) {
    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
      const name = jsxName(node);
      if (name) {
        for (const rule of interesting) {
          if (!selectorMatches(name, stack, rule.selector)) continue;
          const { line } = source.getLineAndCharacterOfPosition(node.getStart(source));
          violations.push(makeViolation(rule.id, file, line + 1, rule.message, rule.fixHint, rule.severity));
        }
      }
      const next = name ? [...stack, name] : stack;
      ts.forEachChild(node, (child) => visit(child, next));
      return;
    }
    ts.forEachChild(node, (child) => visit(child, stack));
  }

  visit(source, []);
}

function selectorMatches(name, stack, selector) {
  const parts = selector.trim().split(/\s+/);
  if (parts.length === 0 || parts[parts.length - 1] !== name) return false;
  const chain = parts.slice(0, -1);
  let cursor = stack.length - 1;
  for (let index = chain.length - 1; index >= 0; index -= 1) {
    const token = chain[index];
    if (token === '>') continue;
    const direct = chain[index + 1] === '>';
    if (direct) {
      if (stack[cursor] !== token) return false;
      cursor -= 1;
      continue;
    }
    let found = false;
    for (let stackIndex = cursor; stackIndex >= 0; stackIndex -= 1) {
      if (stack[stackIndex] === token) {
        cursor = stackIndex - 1;
        found = true;
        break;
      }
    }
    if (!found) return false;
  }
  return true;
}

function applyForbidden(forbidden, source, file, violations) {
  const bannedNames = new Map((forbidden.notExportedComponents ?? []).map((entry) => [entry.name, entry]));
  const combos = forbidden.forbiddenPropCombos ?? [];

  function visit(node) {
    if (
      ts.isImportDeclaration(node) &&
      node.importClause?.namedBindings &&
      ts.isNamedImports(node.importClause.namedBindings)
    ) {
      for (const spec of node.importClause.namedBindings.elements) {
        const imported = (spec.propertyName ?? spec.name).text;
        const rule = bannedNames.get(imported);
        if (!rule) continue;
        const { line } = source.getLineAndCharacterOfPosition(spec.getStart(source));
        violations.push(
          makeViolation(
            `forbidden-component:${imported}`,
            file,
            line + 1,
            `Component "${imported}" is not part of this pack.`,
            rule.fixHint,
          ),
        );
      }
    }

    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const name = tagName(node.tagName);
      if (name && bannedNames.has(name)) {
        const rule = bannedNames.get(name);
        const { line } = source.getLineAndCharacterOfPosition(node.getStart(source));
        violations.push(
          makeViolation(
            `forbidden-component:${name}`,
            file,
            line + 1,
            `Component "${name}" is not part of this pack.`,
            rule.fixHint,
          ),
        );
      }
      if (name) {
        const props = readProps(node);
        for (const combo of combos) {
          if (combo.component !== name) continue;
          const keys = Object.keys(combo.props ?? {});
          if (keys.length === 0) continue;
          const matched = keys.every((key) => Object.prototype.hasOwnProperty.call(props, key) && props[key] === combo.props[key]);
          if (!matched) continue;
          const { line } = source.getLineAndCharacterOfPosition(node.getStart(source));
          violations.push(makeViolation('forbidden-prop-combo', file, line + 1, combo.message, combo.fixHint));
        }
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(source);
}

function readProps(node) {
  const props = {};
  for (const attr of node.attributes.properties) {
    if (!ts.isJsxAttribute(attr) || !ts.isIdentifier(attr.name)) continue;
    props[attr.name.text] = readAttrValue(attr);
  }
  return props;
}

function readAttrValue(attr) {
  if (!attr.initializer) return true;
  const init = attr.initializer;
  if (ts.isStringLiteral(init)) return init.text;
  if (ts.isJsxExpression(init) && init.expression) {
    const expr = init.expression;
    if (expr.kind === ts.SyntaxKind.TrueKeyword) return true;
    if (expr.kind === ts.SyntaxKind.FalseKeyword) return false;
    if (ts.isStringLiteral(expr)) return expr.text;
    if (ts.isNumericLiteral(expr)) return Number(expr.text);
  }
  return undefined;
}

function applyGlossary(entries, file, text, violations) {
  for (const entry of entries) {
    let re;
    try {
      re = new RegExp(entry.bannedTerm, entry.caseInsensitive ? 'gi' : 'g');
    } catch (error) {
      violations.push(
        makeViolation('glossary-config', file, 1, `Invalid glossary pattern: ${error.message}`, 'Fix bannedTerm in the pack forbidden.json.'),
      );
      continue;
    }
    for (const match of text.matchAll(re)) {
      if (!match[0]) continue;
      const term = match[0];
      violations.push(
        makeViolation(
          `glossary:${term.toLowerCase()}`,
          file,
          lineAt(text, match.index ?? 0),
          `Use "${entry.preferredTerm}" instead of "${term}".`,
          entry.fixHint,
        ),
      );
    }
  }
}

function jsxName(node) {
  const tag = ts.isJsxElement(node) ? node.openingElement.tagName : node.tagName;
  return tagName(tag);
}

function tagName(tag) {
  if (ts.isIdentifier(tag)) return tag.text;
  if (ts.isPropertyAccessExpression(tag)) return tag.name.text;
  return null;
}

function lineAt(text, index) {
  return text.slice(0, index).split('\n').length;
}

function makeViolation(ruleId, file, line, message, fixHint, severity = 'error') {
  return { ruleId, severity: severity ?? 'error', file, line, message, fixHint };
}

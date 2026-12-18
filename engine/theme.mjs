import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadPack } from './load-pack.mjs';

export function kebab(value) {
  return String(value).replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

export function splitFontFamily(value) {
  const parts = [];
  let current = '';
  let quote = '';
  for (const char of String(value)) {
    if ((char === "'" || char === '"') && !quote) {
      quote = char;
      continue;
    }
    if (char === quote) {
      quote = '';
      continue;
    }
    if (char === ',' && !quote) {
      const piece = current.trim();
      if (piece) parts.push(piece);
      current = '';
      continue;
    }
    current += char;
  }
  const last = current.trim();
  if (last) parts.push(last);
  return parts;
}

export function loadActiveTokens(start = process.cwd()) {
  const loaded = loadPack(start);
  const tokensPath = resolve(loaded.packDir, loaded.pack.paths?.tokens ?? 'tokens.json');
  const tokens = JSON.parse(readFileSync(tokensPath, 'utf8'));
  return { ...loaded, tokens, tokensPath };
}

export function toTailwindTheme(tokens) {
  const colors = Object.fromEntries(
    Object.entries(tokens.color ?? {}).map(([key, value]) => [kebab(key), value]),
  );
  const families = tokens.typography?.families ?? {};
  const scale = tokens.typography?.scale ?? {};
  const fontSize = Object.fromEntries(
    Object.entries(scale).map(([key, step]) => [
      key,
      [step.size, { lineHeight: String(step.lineHeight) }],
    ]),
  );
  const spacing = Object.fromEntries(
    Object.entries(tokens.spacing ?? {}).map(([key, value]) => [String(key), value]),
  );
  if (tokens.constraints?.minTapTargetPx) {
    spacing.tap = `${tokens.constraints.minTapTargetPx}px`;
  }
  const borderRadius = Object.fromEntries(
    Object.entries(tokens.radius ?? {}).map(([key, value]) => [kebab(key), value]),
  );
  const boxShadow = Object.fromEntries(
    Object.entries(tokens.elevation ?? {}).map(([key, value]) => [kebab(key), value]),
  );

  return {
    colors: {
      inherit: 'inherit',
      current: 'currentColor',
      transparent: 'transparent',
      ...colors,
    },
    borderColor: {
      ...colors,
      DEFAULT: colors.border ?? 'currentColor',
    },
    fontFamily: {
      ...(families.display ? { display: splitFontFamily(families.display) } : {}),
      ...(families.body ? { body: splitFontFamily(families.body) } : {}),
      mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
    },
    fontSize,
    borderRadius,
    extend: {
      spacing,
      boxShadow,
    },
  };
}

export function describeTokens(tokens) {
  const theme = toTailwindTheme(tokens);
  const colorNames = Object.keys(theme.colors).filter(
    (name) => !['inherit', 'current', 'transparent'].includes(name),
  );
  const sizes = Object.keys(theme.fontSize);
  const radii = Object.keys(theme.borderRadius);
  const spacing = Object.keys(theme.extend.spacing);
  return [
    'Semantic classes compiled from the active pack tokens.json.',
    'Use these utilities in components. Do not copy hex values into source.',
    '',
    `Colors: ${colorNames.map((name) => `bg-${name} / text-${name} / border-${name}`).join(', ')}`,
    `Fonts: ${Object.keys(theme.fontFamily).map((name) => `font-${name}`).join(', ')}`,
    `Type scale: ${sizes.map((name) => `text-${name}`).join(', ')}`,
    `Radii: ${radii.map((name) => `rounded-${name}`).join(', ')}`,
    `Spacing keys (plus min-h-tap / min-w-tap when minTapTargetPx is set): ${spacing.join(', ')}`,
    `Minimum tap target: ${tokens.constraints?.minTapTargetPx ?? 'not set'}px`,
  ].join('\n');
}

import { loadActiveTokens, toTailwindTheme } from './engine/theme.mjs';

const { tokens } = loadActiveTokens();

/** Theme is generated from the active pack tokens.json via harness.config.json. */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: toTailwindTheme(tokens),
  plugins: [],
};

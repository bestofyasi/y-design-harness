import { readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, extname, join, relative, resolve, sep } from 'node:path';
import { loadPack } from './load-pack.mjs';
import { describeTokens } from './theme.mjs';

export function renderContext(start, topic, subtopic) {
  const loaded = loadPack(start);
  const topics = collectTopics(loaded);
  if (!topic || topic === 'list' || topic === 'help') {
    return { code: 0, text: formatList(loaded, topics) };
  }
  if (topic === 'examples') return renderExamples(loaded, subtopic);
  const match = topics.find((item) => item.id === topic);
  if (!match) {
    return {
      code: 1,
      text: `Unknown topic "${topic}".\n\n${formatList(loaded, topics)}`,
    };
  }
  if (match.tokens) {
    const tokens = JSON.parse(readFileSync(match.files[0], 'utf8'));
    return {
      code: 0,
      text: `${header(loaded.root, match.files[0])}\n${describeTokens(tokens)}\n\n${readFileSync(match.files[0], 'utf8')}`,
    };
  }
  const chunks = match.files.map((file) => `${header(loaded.root, file)}\n${readFileSync(file, 'utf8').trimEnd()}`);
  return { code: 0, text: chunks.join('\n\n') };
}

function collectTopics(loaded) {
  const { packDir, pack } = loaded;
  const topics = [];
  const add = (id, rel, label, extra = {}) => {
    if (!rel) return;
    const file = resolve(packDir, rel);
    topics.push({ id, label, files: [file], ...extra });
  };
  add('design', pack.paths?.designIndex, 'Component and screen index');
  add('rules', pack.paths?.rules, 'Design rules');
  add('ux', pack.paths?.ux, 'UX constraints');
  add('brief', pack.paths?.brief, 'Feature brief');
  add('tokens', pack.paths?.tokens, 'Token class map and tokens.json', { tokens: true });

  const templateDir = pack.paths?.templates ? resolve(packDir, pack.paths.templates) : null;
  if (templateDir && isDir(templateDir)) {
    const files = listFiles(templateDir).filter((file) => extname(file) === '.md');
    topics.push({ id: 'templates', label: 'Flow templates (list)', files, listOnly: true });
    for (const file of files) {
      topics.push({ id: basename(file, '.md'), label: 'Flow template', files: [file] });
    }
  }

  const patternDir = pack.paths?.patterns ? resolve(packDir, pack.paths.patterns) : null;
  if (patternDir && isDir(patternDir)) {
    const files = listFiles(patternDir).filter((file) => extname(file) === '.md');
    topics.push({ id: 'patterns', label: 'State and resilience patterns', files });
    for (const file of files) {
      const id = basename(file, '.md');
      if (id !== 'patterns') topics.push({ id, label: `Pattern: ${id}`, files: [file] });
    }
  }

  topics.push({ id: 'examples', label: 'Good and bad examples', files: [] });
  return topics;
}

function renderExamples(loaded, subtopic) {
  const dir = resolve(loaded.packDir, loaded.pack.paths?.examples ?? 'examples');
  if (!isDir(dir)) return { code: 1, text: 'This pack has no examples directory.' };
  const files = listFiles(dir);
  if (!subtopic) {
    const lines = [
      `Active pack: ${loaded.pack.name}`,
      'Examples (pass good, bad, or a filename to print one):',
      ...files.map((file) => `  ${posix(loaded.packDir, file)}`),
      '',
      'Good examples show the intended component assembly.',
      'Bad examples are fixtures for the checker. Do not copy them into src/.',
    ];
    return { code: 0, text: lines.join('\n') };
  }
  const wanted = files.filter((file) => {
    const rel = posix(dir, file);
    return rel.split('/').includes(subtopic) || basename(file, extname(file)) === subtopic;
  });
  if (wanted.length === 0) {
    return { code: 1, text: `No example matches "${subtopic}".\n${files.map((file) => posix(loaded.packDir, file)).join('\n')}` };
  }
  const chunks = wanted.map((file) => {
    const warning = posix(dir, file).includes('/bad/') ? 'BAD EXAMPLE — do not copy into src/.\n\n' : '';
    return `${header(loaded.root, file)}\n${warning}${readFileSync(file, 'utf8').trimEnd()}`;
  });
  return { code: 0, text: chunks.join('\n\n') };
}

function formatList(loaded, topics) {
  const relPack = posix(loaded.root, loaded.packDir);
  const lines = [
    `Active pack: ${loaded.pack.name ?? relPack}`,
    loaded.pack.displayName ? `Display: ${loaded.pack.displayName}` : '',
    `Directory: ${relPack}`,
    '',
    'Just-in-time topics:',
    ...topics
      .filter((topic) => !topic.listOnly)
      .map((topic) => `  ${topic.id.padEnd(16)} ${topic.label}`),
    '',
    'Load one topic:',
    '  node engine/cli.mjs context <topic>',
    '  npm run harness:context -- <topic>',
  ];
  return lines.filter((line) => line !== '').join('\n');
}

function header(root, file) {
  return `# ${posix(root, file)}`;
}

function listFiles(dir) {
  const found = [];
  for (const name of readdirSync(dir)) {
    if (name === '.DS_Store') continue;
    const file = join(dir, name);
    const stat = statSync(file);
    if (stat.isDirectory()) found.push(...listFiles(file));
    else if (stat.isFile()) found.push(file);
  }
  return found.sort();
}

function isDir(file) {
  try {
    return statSync(file).isDirectory();
  } catch {
    return false;
  }
}

function posix(root, file) {
  return relative(root, file).split(sep).join('/');
}

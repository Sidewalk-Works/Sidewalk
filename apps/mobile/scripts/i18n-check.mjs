#!/usr/bin/env node
// String-extraction and pluralization checks (#1623). Fails when a component
// file renders literal user-facing copy instead of the shared catalogue or
// pluralizes counts with hand-built strings, so untranslated text cannot
// accumulate silently. Run with `pnpm --filter @sidewalk/mobile check:i18n`.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const src = join(root, 'src');

const violations = [];
const allowed = new Set(['src/i18n', 'src/__tests__', 'src/config/FlagOverrides.tsx']);

const walk = (dir) => {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      walk(full);
      continue;
    }
    if (!/\.(tsx|ts)$/.test(entry)) continue;
    const relative = full.slice(src.length + 1);
    if ([...allowed].some((prefix) => relative.startsWith(prefix.replace('src/', '')))) continue;
    const text = readFileSync(full, 'utf8');
    // Literal Text children with spaces are user-facing copy.
    const literalText = text.match(/<Text[^>]*>\s*([A-Z][^<>{}]{15,})\s*<\/Text>/g) ?? [];
    literalText.forEach((match) => violations.push(`${relative}: literal <Text> copy: ${match.trim().slice(0, 60)}`));
    // Hand-rolled counts pluralized with '+' or template strings.
    if (/`[^`]*\$\{[^}]*count[^}]*\}[^`]*(report|case|notification)/i.test(text)) {
      violations.push(`${relative}: pluralize counts with pluralize() instead of template strings`);
    }
    if (/\b\d+\s*\+\s*['"]\s*(report|case|notification)/i.test(text)) {
      violations.push(`${relative}: string-concatenated count text`);
    }
  }
};

walk(src);

if (violations.length) {
  console.error(`i18n check failed with ${violations.length} violation(s):`);
  for (const violation of violations) console.error(`  ${violation}`);
  process.exit(1);
}
console.log('i18n check passed');

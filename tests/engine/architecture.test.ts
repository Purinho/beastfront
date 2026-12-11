import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(process.cwd(), 'src');

function collectTsFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectTsFiles(full));
    } else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

const FORBIDDEN_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: 'react import', regex: /from\s+['"]react(-dom)?['"]/ },
  { label: 'framer-motion import', regex: /from\s+['"]framer-motion['"]/ },
  { label: 'zustand import', regex: /from\s+['"]zustand['"]/ },
  { label: 'store/ui import', regex: /from\s+['"](@\/|\.\.\/).*(store|components|pages)/ },
  { label: 'window global', regex: /\bwindow\./ },
  { label: 'document global', regex: /\bdocument\./ },
  { label: 'localStorage global', regex: /\blocalStorage\b/ },
  { label: 'Math.random', regex: /\bMath\.random\s*\(/ },
];

describe('Architektur-Grenzen (AGENTS.md & docs/12)', () => {
  it('src/engine/ hat 0 UI-, DOM-, Store- oder Math.random()-Abhängigkeiten', () => {
    const engineFiles = collectTsFiles(path.join(ROOT, 'engine'));
    const violations: string[] = [];

    for (const file of engineFiles) {
      const content = fs.readFileSync(file, 'utf8');
      for (const rule of FORBIDDEN_PATTERNS) {
        if (rule.regex.test(content)) {
          violations.push(`${path.relative(ROOT, file)}: verboten (${rule.label})`);
        }
      }
      if (/from\s+['"](@\/|\.\.\/).*data/.test(content)) {
        violations.push(`${path.relative(ROOT, file)}: Engine darf nicht direkt aus src/data importieren`);
      }
    }

    expect(violations).toEqual([]);
  });

  it('src/ai/ (außer ai.worker.ts) hat 0 UI-, DOM-, Store- oder Math.random()-Abhängigkeiten', () => {
    const aiFiles = collectTsFiles(path.join(ROOT, 'ai')).filter(
      (f) => !f.endsWith('ai.worker.ts')
    );
    const violations: string[] = [];

    for (const file of aiFiles) {
      const content = fs.readFileSync(file, 'utf8');
      for (const rule of FORBIDDEN_PATTERNS) {
        if (rule.regex.test(content)) {
          violations.push(`${path.relative(ROOT, file)}: verboten (${rule.label})`);
        }
      }
    }

    expect(violations).toEqual([]);
  });
});

// Checks every question file in data/ before it ships.
// Run: node scripts/validate.mjs  (exit code 1 on any problem)
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA = fileURLToPath(new URL('../data/', import.meta.url));
const SUBJECTS = new Set([
  'air-law', 'human-performance', 'meteorology', 'communications', 'principles-of-flight',
  'operational-procedures', 'flight-performance-planning', 'aircraft-general-knowledge', 'navigation',
]);

const errors = [];
const ids = new Set();
const texts = new Map();
let total = 0;

for (const file of readdirSync(DATA).filter(f => f.endsWith('.json')).sort()) {
  const name = file.replace(/\.json$/, '');
  let questions;
  try {
    questions = JSON.parse(readFileSync(join(DATA, file), 'utf8'));
  } catch (e) {
    errors.push(`${file}: invalid JSON (${e.message})`);
    continue;
  }
  if (!Array.isArray(questions)) { errors.push(`${file}: must be an array`); continue; }

  questions.forEach((q, i) => {
    const at = `${file}[${i}] ${q.id ?? ''}`.trim();
    const subject = q.s ?? name;
    if (typeof q.id !== 'string' || !q.id) errors.push(`${at}: missing id`);
    else if (ids.has(q.id)) errors.push(`${at}: duplicate id`);
    else ids.add(q.id);
    if (!SUBJECTS.has(subject)) errors.push(`${at}: unknown subject "${subject}"`);
    if (typeof q.q !== 'string' || q.q.trim().length < 5) errors.push(`${at}: question text too short`);
    if (!Array.isArray(q.o) || q.o.length !== 4) errors.push(`${at}: needs exactly 4 options`);
    else {
      if (q.o.some(o => typeof o !== 'string' || !o.trim())) errors.push(`${at}: empty option`);
      if (new Set(q.o.map(o => o.trim().toLowerCase())).size !== q.o.length) errors.push(`${at}: repeated option`);
    }
    if (!Number.isInteger(q.a) || q.a < 0 || q.a >= (q.o?.length ?? 0)) errors.push(`${at}: answer index out of range`);
    if (typeof q.e !== 'string' || !q.e.trim()) errors.push(`${at}: missing explanation`);
    const key = String(q.q).trim().toLowerCase();
    if (texts.has(key)) errors.push(`${at}: same question text as ${texts.get(key)}`);
    else texts.set(key, q.id);
    total++;
  });
}

if (errors.length) {
  console.error(errors.join('\n'));
  console.error(`\n${errors.length} problem(s) in ${total} questions.`);
  process.exit(1);
}
console.log(`OK: ${total} questions, ${ids.size} unique ids.`);

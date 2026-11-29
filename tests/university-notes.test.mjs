import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { UNIVERSITIES } from '../lib/universities.js';
import { notesRequestSchema, saveNotesRequest } from '../lib/notes-requests.js';

const input = { universityId: 'makerere-university', campus: '', programme: 'Bachelor of Commerce', year: '1', semester: '1', courseUnit: 'Financial Accounting', type: 'Notes', email: 'student@example.com', details: 'Revision notes' };

test('directory contains every supplied university once and is alphabetical', () => {
  assert.equal(UNIVERSITIES.length, 43);
  assert.equal(new Set(UNIVERSITIES.map((u) => u.id)).size, 43);
  assert.deepEqual(UNIVERSITIES.map((u) => u.name), UNIVERSITIES.map((u) => u.name).sort((a, b) => a.localeCompare(b)));
  assert.ok(UNIVERSITIES.some((u) => u.name === 'Victoria University, Kampala'));
});

test('requests require a known university, study details and valid contact email', () => {
  assert.equal(notesRequestSchema.safeParse(input).success, true);
  for (const patch of [{ universityId: '../unknown' }, { programme: ' ' }, { courseUnit: '' }, { email: 'invalid' }, { year: '9' }, { semester: '0' }, { details: 'a'.repeat(2001) }]) {
    assert.equal(notesRequestSchema.safeParse({ ...input, ...patch }).success, false);
  }
});

test('request receipt is returned only after durable append and preserves earlier requests', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'stoic-notes-test-'));
  try {
    const file = join(dir, 'requests.jsonl');
    const first = await saveNotesRequest(input, file);
    const second = await saveNotesRequest({ ...input, courseUnit: 'Economics' }, file);
    const rows = (await readFile(file, 'utf8')).trim().split('\n').map(JSON.parse);
    assert.deepEqual(rows.map((r) => r.id), [first.id, second.id]);
    assert.equal(rows[0].programme, input.programme);
    assert.equal(rows[1].courseUnit, 'Economics');
    await assert.rejects(saveNotesRequest({ ...input, universityId: 'unknown' }, file));
    assert.equal((await readFile(file, 'utf8')).trim().split('\n').length, 2);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

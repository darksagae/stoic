import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { all, put } from '../lib/library/store.js';
import { saveManualNote, libraryCatalogue } from '../lib/library/catalogue.js';
const root = await mkdtemp(join(tmpdir(), 'stoic-manual-notes-test-')); process.env.LIBRARY_DATA_DIR = root;
const fileId = randomUUID(); put('files', { id: fileId, sha256: 'test', size: 100 });
const programmeId = 'bachelor-of-business-administration';
const input = { context: 'kiu', programmeId, title: 'Test accounting notes', courseTitle: 'Test Accounting', courseCode: '', year: '1', period: 'Semester 1', fileId, type: 'Notes', canShare: true, status: 'Published' };
let note;
test('manual notes publish without a source document, timetable import, official code or page count', () => {
  note = saveManualNote(input);
  assert.equal(all('sources').length, 0);
  assert.equal(note.pages, null);
  assert.equal(note.manualOrganization.year, '1');
  const result = libraryCatalogue({ programmeId, year: '1', period: 'Semester 1' });
  assert.equal(result.resources.length, 1);
  assert.equal(result.placements[0].status, 'Manually entered');
  assert.equal(result.courses[0].code, '');
  assert.equal(libraryCatalogue({ programmeId, year: '2' }).resources.length, 0);
  assert.equal(libraryCatalogue({ programmeId, period: 'Semester 2' }).resources.length, 0);
  assert.equal(libraryCatalogue({ programmeId: 'bachelor-of-computer-science' }).resources.length, 0);
});
test('editing manual organization moves the note to the selected filters without duplicating files', () => {
  const saved = saveManualNote({ ...input, year: '2', period: 'Semester 2', type: 'Past papers' }, note.id);
  assert.equal(saved.id, note.id);
  assert.equal(libraryCatalogue({ programmeId, year: '1' }).resources.length, 0);
  assert.equal(libraryCatalogue({ programmeId, year: '2', period: 'Semester 2', type: 'Past papers' }).resources.length, 1);
  assert.equal(all('files').length, 1);
  assert.equal(all('courses').length, 1);
});
test('school notes use manually selected class/subject and require no university mapping', () => {
  saveManualNote({ context: 'school', classSlug: 'primary-4', subject: 'Mathematics', title: 'Test mathematics notes', type: 'Notes', fileId, canShare: true });
  assert.equal(libraryCatalogue({ classSlug: 'primary-4', subject: 'Mathematics' }).resources.length, 1);
  assert.equal(libraryCatalogue({ classSlug: 'primary-5' }).resources.length, 0);
});
test('invalid manual entries do not create orphan mappings', () => {
  const before = all('courses').length;
  assert.throws(() => saveManualNote({ ...input, courseTitle: 'Never created', canShare: false }), /can share/);
  assert.throws(() => saveManualNote({ ...input, programmeId: 'invented' }));
  assert.equal(all('courses').length, before);
});
test.after(async () => { await rm(root, { recursive: true, force: true }); });

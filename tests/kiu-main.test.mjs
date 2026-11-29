import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KIU_MAIN_PROGRAMMES, filterKiuProgrammes, findKiuProgramme } from '../lib/kiu-main.js';
import { notesRequestSchema } from '../lib/notes-requests.js';

const bba = findKiuProgramme('bachelor-of-business-administration');
const request = { universityId: 'kampala-international-university', campus: 'Main Campus', programme: bba.name, kiuProgrammeId: bba.id, specialization: bba.specializations[0], year: '1', semester: '1', courseUnit: 'As supplied on student timetable', type: 'Notes', email: 'student@example.com', details: '' };

test('Main Campus directory excludes Western and digital offerings, retaining source provenance', () => {
  assert.equal(KIU_MAIN_PROGRAMMES.length, 189);
  assert.equal(new Set(KIU_MAIN_PROGRAMMES.map((p) => p.id)).size, 189);
  assert.equal(new Set(KIU_MAIN_PROGRAMMES.map((p) => p.academicUnit)).size, 9);
  for (const p of KIU_MAIN_PROGRAMMES) {
    assert.equal(p.campus, 'Main Campus');
    assert.equal(p.sourcePage, 1);
    assert.equal(p.outlineStatus, 'pending');
    assert.ok(p.sourceRows.length);
    assert.ok(p.maxYear > 0);
  }
  assert.deepEqual(bba.durationOptions, [3]); // distance offering is four years, outside scope
  assert.ok(!KIU_MAIN_PROGRAMMES.some((p) => p.name.includes('Bachelor of Medicine')));
});

test('ambiguous durations are preserved and explicit study modes remain distinct', () => {
  const engineering = KIU_MAIN_PROGRAMMES.filter((p) => p.durationNeedsReview);
  assert.equal(engineering.length, 5);
  for (const p of engineering) assert.deepEqual(p.durationOptions, [3, 2.5]);
  const laws = KIU_MAIN_PROGRAMMES.filter((p) => p.name.startsWith('Bachelor of Laws'));
  assert.equal(laws.length, 2);
  assert.ok(laws.some((p) => p.studyMode === 'Weekend' && p.durationOptions.includes(4.5)));
});

test('programme search combines all filters, aliases and specialization terms', () => {
  assert.deepEqual(filterKiuProgrammes({ query: 'BBA' }).map((p) => p.id), [bba.id]);
  assert.equal(filterKiuProgrammes({ query: 'accounting', qualification: 'Bachelor’s', academicUnit: bba.academicUnit }).some((p) => p.id === bba.id), true);
  const weekend = filterKiuProgrammes({ query: 'law', studyMode: 'Weekend' });
  assert.equal(weekend.length, 1);
  assert.equal(weekend[0].studyMode, 'Weekend');
  assert.deepEqual(filterKiuProgrammes({ query: 'nonexistent-programme' }), []);
});

test('notes requests cannot switch a KIU offering to a different campus, programme or specialization', () => {
  assert.equal(notesRequestSchema.safeParse(request).success, true);
  for (const patch of [{ campus: 'Western Campus' }, { programme: 'Invented programme' }, { kiuProgrammeId: 'not-listed' }, { specialization: 'Not listed' }, { specialization: '' }, { year: '6' }, { universityId: 'makerere-university' }]) {
    assert.equal(notesRequestSchema.safeParse({ ...request, ...patch }).success, false);
  }
});

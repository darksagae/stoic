import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIES, categorySlug } from '../lib/categories.js';
import { RESOURCE_TYPES, SCHOOL_RESOURCES, subjectsForClass, filterSchoolResources } from '../lib/school-resources.js';

test('school browsing has all 16 classes and defers University', () => {
  assert.deepEqual(CATEGORIES.map((c) => c.label), ['Baby', 'Middle', 'Top', ...Array.from({ length: 7 }, (_, i) => `Primary ${i + 1}`), ...Array.from({ length: 6 }, (_, i) => `Senior ${i + 1}`)]);
  assert.equal(new Set(CATEGORIES.map(categorySlug)).size, 16);
  for (const c of CATEGORIES) assert.ok(subjectsForClass(c).length > 0, c.label);
  assert.ok(subjectsForClass(CATEGORIES.find((c) => c.label === 'Baby')).includes('Numbers & Counting'));
  assert.ok(subjectsForClass(CATEGORIES.find((c) => c.label === 'Senior 6')).includes('General Paper'));
});

test('filters keep the chosen class, subject, resource type and all search terms', () => {
  const resources = [
    { id: '1', classSlug: 'primary-4', subject: 'Mathematics', type: 'Notes', title: 'Fractions revision', description: 'Worked examples' },
    { id: '2', classSlug: 'primary-4', subject: 'Mathematics', type: 'Past Papers', title: 'Fractions exam' },
    { id: '3', classSlug: 'primary-5', subject: 'Mathematics', type: 'Notes', title: 'Fractions revision' },
    { id: '4', classSlug: 'primary-4', subject: 'English', type: 'Notes', title: 'Reading practice' },
  ];
  assert.deepEqual(filterSchoolResources(resources, { classSlug: 'primary-4', subject: 'Mathematics', type: 'Notes', query: 'FRACTIONS examples' }).map((r) => r.id), ['1']);
  assert.deepEqual(filterSchoolResources(resources, { classSlug: '', query: 'primary 5 fractions' }).map((r) => r.id), ['3']);
  assert.deepEqual(filterSchoolResources(resources, { classSlug: 'primary-4', subject: 'English', type: 'Books' }), []);
  assert.equal(filterSchoolResources(resources, { classSlug: 'primary-4' }).length, 3);
  assert.deepEqual(RESOURCE_TYPES, ['Books', 'Notes', 'Past Papers', 'Revision Guides']);
  assert.deepEqual(SCHOOL_RESOURCES, []); // no demonstration stock is offered as real resources
});

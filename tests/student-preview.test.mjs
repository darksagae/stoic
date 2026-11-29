import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { randomUUID } from 'node:crypto';
import { isStudentPreview } from '../lib/library/preview.js';
import { all, get, libraryDb } from '../lib/library/store.js';
import { libraryCatalogue } from '../lib/library/catalogue.js';

test('Vercel student preview reads an empty catalogue without touching local storage', () => {
  const path = join(tmpdir(), 'stoic-preview-' + randomUUID());
  process.env.LIBRARY_DATA_DIR = path; process.env.STOIC_UI_PREVIEW = '1';
  assert.equal(isStudentPreview(), true);
  assert.deepEqual(all('resources'), []); assert.equal(get('courses', 'missing'), null);
  assert.deepEqual(libraryCatalogue(), { courses: [], resources: [], placements: [] });
  assert.throws(() => libraryDb(), /disabled/);
  assert.equal(existsSync(path), false);
});

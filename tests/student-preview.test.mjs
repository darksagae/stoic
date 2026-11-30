import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { isStudentPreview } from '../lib/library/preview.js';
import { all, get, libraryDb } from '../lib/library/store.js';
import { libraryCatalogue } from '../lib/library/catalogue.js';
import { publishedEbook } from '../lib/library/ebooks.js';

test('Vercel serves the packaged Biology ebook without opening local storage', () => {
  const path = join(tmpdir(), 'stoic-preview-' + randomUUID());
  process.env.LIBRARY_DATA_DIR = path; process.env.STOIC_UI_PREVIEW = '1';
  assert.equal(isStudentPreview(), true);
  const resources = all('resources');
  assert.equal(resources.length, 1);
  assert.ok(resources.every(resource => resource.status === 'Published'));
  const biology = resources[0];
  assert.equal(biology.pages, 26);
  assert.deepEqual(biology.schoolTags, [{ classSlug: 'senior-1', subject: 'Biology' }]);
  assert.equal(libraryCatalogue({ classSlug: 'senior-1', subject: 'Biology' }).resources[0].id, biology.id);
  assert.equal(libraryCatalogue({ classSlug: 'senior-2' }).resources.length, 0);
  assert.equal(get('courses', 'missing'), null);
  assert.deepEqual(all('requests'), []);
  const book = publishedEbook(biology.id);
  assert.equal(book.pageCount, 26);
  assert.equal(book.contents.length, 15);
  const file = get('files', biology.fileId);
  assert.equal(file.publicUrl, '/ebooks/senior-one-biology.pdf');
  const bytes = readFileSync(new URL('../public' + file.publicUrl, import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), file.sha256);
  assert.throws(() => libraryDb(), /disabled/);
  assert.equal(existsSync(path), false);
  // Callers cannot mutate the imported published snapshot in memory.
  resources[0].title = 'Changed';
  assert.notEqual(get('resources', biology.id).title, 'Changed');
});

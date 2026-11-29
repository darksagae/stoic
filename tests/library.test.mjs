import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { importCourses, saveResource, libraryCatalogue, publicResource } from '../lib/library/catalogue.js';
import { all, get, put } from '../lib/library/store.js';
import { createRequest, requestReceipt, updateRequest } from '../lib/library/requests.js';
import { validAdminKey, createAdminSession, isLibraryAdmin } from '../lib/library/admin.js';

const root = await mkdtemp(join(tmpdir(), 'stoic-library-test-'));
process.env.LIBRARY_DATA_DIR = root;
const keyFile = join(root, 'operator-key'); await writeFile(keyFile, 'test-only-operator-key', { mode: 0o600 }); process.env.LIBRARY_ADMIN_SECRET_FILE = keyFile;
const programmeId = 'bachelor-of-business-administration';
function batch(code, extra = {}) {
  return { source: { title: 'TEST FIXTURE ONLY: reviewed timetable', kind: 'Teaching timetable', campus: 'Main Campus', academicYear: 'test-year', period: 'test-period', locator: 'page 1', reviewed: true }, courses: [{ code, title: 'Test unit', academicUnit: 'Test academic unit' }], placements: [{ programmeId, courseCode: code, curriculum: 'test curriculum', year: '1', period: 'test-period', studyModel: 'Taught', status: 'Timetable listed', rawGroup: 'test group', ...extra }] };
}
let imported, resource, request;
test('imports are atomic and idempotent, and reject Western Campus or unsupported verification claims', () => {
  const source = batch('TEST001'); imported = importCourses(source);
  const duplicate = importCourses(source); assert.equal(duplicate.reused, true); assert.equal(all('courses').length, 1); assert.equal(all('placements').length, 1);
  const before = all('sources').length;
  assert.throws(() => importCourses({ ...batch('TEST002'), source: { ...source.source, campus: 'Western Campus' } }), /Main Campus only/);
  assert.throws(() => importCourses(batch('TEST003', { programmeId: 'unknown' })), /unknown/);
  assert.throws(() => importCourses(batch('TEST004', { status: 'Curriculum verified' })), /outline or programme handbook/);
  assert.equal(all('sources').length, before); assert.equal(all('courses').length, 1);
});
test('unpublished resources remain private and common units apply across specializations', () => {
  const fileId = randomUUID(); put('files', { id: fileId, sha256: 'test-file-hash', size: 100 });
  const input = { title: 'Test resource', description: 'Test shared core notes', author: 'Test author', type: 'Notes', pages: 2, fileId, placementIds: [imported.placements[0].id], schoolTags: [], topics: ['test topic'], rightsConfirmed: false, applicabilityReviewed: false, status: 'Draft' };
  resource = saveResource(input); assert.equal(publicResource(resource), null); assert.equal(libraryCatalogue({ programmeId }).resources.length, 0);
  assert.throws(() => saveResource({ ...input, status: 'Published' }, resource.id), /permission/);
  resource = saveResource({ ...input, rightsConfirmed: true, applicabilityReviewed: true, status: 'Published' }, resource.id);
  assert.equal(libraryCatalogue({ programmeId, specialization: 'Marketing', q: 'TEST001' }).resources.length, 1);
  assert.equal(libraryCatalogue({ programmeId, specialization: 'Accounting and Finance' }).resources.length, 1);
  assert.equal(libraryCatalogue({ programmeId: 'bachelor-of-computer-science' }).resources.length, 0);
  assert.equal(get('resourceVersions', all('resourceVersions')[0].id).status, 'Draft');
  assert.equal('fileId' in publicResource(resource), false);
});
test('research requests need a real programme and topic, not a fictional semester or course code', () => {
  request = createRequest({ context: 'kiu', programmeId, researchTopic: 'Test research topic', email: 'student@example.com', type: 'Notes' });
  const receipt = requestReceipt(request.id, request.token);
  assert.equal(receipt.status, 'Received'); assert.equal('email' in receipt, false); assert.equal('token' in receipt, false);
  assert.equal(requestReceipt(request.id, 'wrong-token'), null);
  assert.throws(() => createRequest({ context: 'kiu', programmeId: 'invented', researchTopic: 'Test', email: 'x@example.com' }));
  assert.throws(() => createRequest({ context: 'kiu', programmeId, email: 'x@example.com' }));
});
test('request workflow requires triage and an applicable published resource; withdrawal removes access', () => {
  assert.throws(() => updateRequest(request.id, { status: 'Available', resourceId: resource.id }), /triage/);
  updateRequest(request.id, { status: 'Triaged' });
  assert.throws(() => updateRequest(request.id, { status: 'Available', resourceId: randomUUID() }), /published/);
  updateRequest(request.id, { status: 'Available', resourceId: resource.id });
  assert.equal(requestReceipt(request.id, request.token).resourceId, resource.id);
  saveResource({ ...resource, status: 'Archived' }, resource.id);
  assert.equal(requestReceipt(request.id, request.token).status, 'Sourcing');
  assert.equal(requestReceipt(request.id, request.token).resourceId, '');
  assert.equal(publicResource(get('resources', resource.id)), null);
});
test('operator authorization requires a key or signed, unexpired cookie', () => {
  assert.equal(validAdminKey('incorrect'), false);
  assert.equal(validAdminKey('test-only-operator-key'), true);
  const session = createAdminSession();
  assert.equal(isLibraryAdmin(new Request('http://localhost/api/library/admin', { headers: { cookie: 'stoic_library_admin=' + session } })), true);
  assert.equal(isLibraryAdmin(new Request('http://localhost/api/library/admin', { headers: { cookie: 'stoic_library_admin=' + session + 'tampered' } })), false);
  assert.equal(isLibraryAdmin(new Request('http://localhost/api/library/admin')), false);
});
test.after(async () => { await rm(root, { recursive: true, force: true }); });

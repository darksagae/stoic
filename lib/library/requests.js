import { z } from 'zod';
import { randomUUID, randomBytes, createHash, timingSafeEqual } from 'node:crypto';
import { all, get, put, transaction, audit } from './store.js';
import { findKiuProgramme } from '../kiu-main.js';
import { CATEGORIES, categorySlug } from '../categories.js';
import { subjectsForClass } from '../school-resources.js';
import { RESOURCE_TYPES } from './catalogue.js';

const optional = (max) => z.string().trim().max(max).optional().default('');
export const requestSchema = z.object({ context: z.enum(['kiu', 'school']), programmeId: optional(200), classSlug: optional(80), subject: optional(160), courseId: optional(80), courseQuery: optional(240), researchTopic: optional(300), specialization: optional(160), year: optional(32), period: optional(80), academicYear: optional(32), type: z.enum(RESOURCE_TYPES).default('Notes'), email: z.string().trim().email().max(254), details: optional(2000) }).superRefine((d, ctx) => {
  const issue = (message) => ctx.addIssue({ code: 'custom', message });
  if (d.context === 'kiu') {
    const p = findKiuProgramme(d.programmeId);
    if (!p) issue('Choose a KIU Main Campus programme.');
    if (d.specialization && !p?.specializations.includes(d.specialization)) issue('Choose a listed specialization.');
    if (!d.courseQuery && !d.researchTopic && !d.courseId) issue('Enter a course title/code or research topic.');
  } else {
    const c = CATEGORIES.find((c) => categorySlug(c) === d.classSlug);
    if (!c || !subjectsForClass(c).includes(d.subject)) issue('Choose a school class and subject.');
  }
});
function hash(value) { return createHash('sha256').update(value).digest('hex'); }
export function createRequest(input) {
  const data = requestSchema.parse(input);
  if (data.courseId) {
    const placements = all('placements');
    if (!get('courses', data.courseId) || !placements.some((p) => p.courseId === data.courseId && p.programmeId === data.programmeId && p.campus === 'Main Campus')) throw new Error('This course is not mapped to the selected Main Campus programme.');
  }
  const token = randomBytes(32).toString('base64url');
  const record = { ...data, id: randomUUID(), campus: data.context === 'kiu' ? 'Main Campus' : '', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), status: 'Received', accessHash: hash(token), resourceId: '', operatorNote: '' };
  transaction(() => { put('requests', record); audit('request-received', record.id); });
  return { id: record.id, token, status: record.status };
}
export function requestReceipt(id, token) {
  const row = get('requests', id); if (!row || !token) return null;
  const actual = Buffer.from(hash(token)), expected = Buffer.from(row.accessHash);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  const resource = row.resourceId ? get('resources', row.resourceId) : null;
  return { id: row.id, status: row.status, createdAt: row.createdAt, updatedAt: row.updatedAt, context: row.context, courseQuery: row.courseQuery, researchTopic: row.researchTopic, resourceId: resource?.status === 'Published' ? resource.id : '', type: row.type };
}
const transitions = { Received: ['Triaged', 'Cannot fulfil'], Triaged: ['Sourcing', 'Available', 'Cannot fulfil'], Sourcing: ['Available', 'Cannot fulfil'], Available: ['Sourcing'], 'Cannot fulfil': ['Triaged'] };
export function updateRequest(id, input) {
  const update = z.object({ status: z.enum(['Received', 'Triaged', 'Sourcing', 'Available', 'Cannot fulfil']), resourceId: optional(80), operatorNote: optional(2000) }).parse(input);
  return transaction(() => {
    const row = get('requests', id); if (!row) throw new Error('Request not found.');
    if (update.status !== row.status && !transitions[row.status].includes(update.status)) throw new Error('Move the request through triage and sourcing before marking it available.');
    if (update.status === 'Available') {
      const r = get('resources', update.resourceId);
      if (!r || r.status !== 'Published') throw new Error('Link a published resource before marking the request available.');
      const applies = row.context === 'school' ? r.schoolTags.some((t) => t.classSlug === row.classSlug && t.subject === row.subject) : r.placementIds.some((id) => { const p = get('placements', id); return p?.programmeId === row.programmeId && (!row.courseId || p.courseId === row.courseId) && (!row.specialization || !p.specialization || p.specialization === row.specialization); });
      if (!applies) throw new Error('The linked resource does not apply to this request’s programme/course or school subject.');
    }
    const updated = put('requests', { ...row, ...update, updatedAt: new Date().toISOString() });
    audit('request-' + update.status.toLowerCase(), id);
    const { accessHash, ...safe } = updated; return safe;
  });
}

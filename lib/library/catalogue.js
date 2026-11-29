import { z } from 'zod';
import { randomUUID, createHash } from 'node:crypto';
import { all, get, put, transaction, audit } from './store.js';
import { findKiuProgramme } from '../kiu-main.js';
import { CATEGORIES, categorySlug } from '../categories.js';
import { subjectsForClass } from '../school-resources.js';

export const RESOURCE_TYPES = ['Notes', 'Books', 'Past papers', 'Revision guides'];
const text = (max = 160) => z.string().trim().min(1).max(max);
const optional = (max = 160) => z.string().trim().max(max).optional().default('');
const safeUrl = z.string().url().max(1000).refine((s) => /^https?:\/\//.test(s), 'Use an HTTP or HTTPS source URL.').or(z.literal('')).optional().default('');
const sourceSchema = z.object({ title: text(240), kind: z.enum(['Teaching timetable', 'Exam timetable', 'Course outline', 'Programme handbook', 'Other']), campus: z.enum(['Main Campus', 'Western Campus']), academicYear: text(32), period: optional(80), url: safeUrl, locator: text(240), reviewed: z.boolean() });
const courseSchema = z.object({ code: text(80), title: text(240), academicUnit: text(160) });
const placementSchema = z.object({ programmeId: text(200), courseCode: text(80), curriculum: text(160), year: optional(32), period: optional(80), specialization: optional(160), studyModel: z.enum(['Taught', 'Research']), stage: optional(120), status: z.enum(['Timetable listed', 'Curriculum verified']), rawGroup: text(160) });
export const importSchema = z.object({ source: sourceSchema, courses: z.array(courseSchema).min(1).max(200), placements: z.array(placementSchema).min(1).max(400) });
export function importCourses(input) {
  const data = importSchema.parse(input);
  if (data.source.campus !== 'Main Campus') throw new Error('Western Campus sources can be recorded separately later. Active course imports are Main Campus only.');
  if (!data.source.reviewed) throw new Error('Review the source and course/group mappings before importing them into the student library.');
  const codes = data.courses.map((c) => c.code.toLowerCase());
  if (new Set(codes).size !== codes.length) throw new Error('Course codes must be unique within this import.');
  for (const placement of data.placements) {
    const p = findKiuProgramme(placement.programmeId);
    if (!p) throw new Error('A placement references an unknown Main Campus programme.');
    if (!codes.includes(placement.courseCode.toLowerCase())) throw new Error('Every placement must reference a course in this batch.');
    if (placement.specialization && !p.specializations.includes(placement.specialization)) throw new Error('A specialization is not listed for its programme.');
    if (placement.status === 'Curriculum verified' && !['Course outline', 'Programme handbook'].includes(data.source.kind)) throw new Error('Curriculum verification requires a course outline or programme handbook. Timetables establish listings only.');
    if (placement.studyModel === 'Taught' && (!placement.year || !placement.period)) throw new Error('Taught placements need a year of study and period from the source.');
    if (placement.studyModel === 'Research' && !placement.stage) throw new Error('Research placements need a documented stage.');
  }
  const batchId = createHash('sha256').update(JSON.stringify(data)).digest('hex');
  return transaction(() => {
    const previous = get('imports', batchId);
    if (previous) return { source: get('sources', previous.sourceId), courses: previous.courseIds.map((id) => get('courses', id)), placements: previous.placementIds.map((id) => get('placements', id)), reused: true };
    const now = new Date().toISOString();
    const source = put('sources', { id: randomUUID(), ...data.source, createdAt: now });
    const imported = data.courses.map((c) => {
      // The same code may mean different things in different academic units.
      const existing = all('courses').find((r) => r.campus === 'Main Campus' && r.academicUnit === c.academicUnit && r.code.toLowerCase() === c.code.toLowerCase() && r.title.toLowerCase() === c.title.toLowerCase());
      return existing || put('courses', { id: randomUUID(), ...c, campus: 'Main Campus', createdAt: now });
    });
    const placements = data.placements.map((p) => put('placements', { id: randomUUID(), ...p, sourceId: source.id, courseId: imported.find((c) => c.code.toLowerCase() === p.courseCode.toLowerCase()).id, campus: 'Main Campus', createdAt: now }));
    put('imports', { id: batchId, sourceId: source.id, courseIds: imported.map((c) => c.id), placementIds: placements.map((p) => p.id) });
    audit('course-import-reviewed', source.id);
    return { source, courses: imported, placements };
  });
}
const schoolTag = z.object({ classSlug: text(80), subject: text(160) });
export const resourceSchema = z.object({ title: text(240), description: text(3000), author: text(160), type: z.enum(RESOURCE_TYPES), academicYear: optional(32), pages: z.number().int().min(1).max(20000).nullable().default(null), fileId: z.string().uuid(), placementIds: z.array(z.string().uuid()).max(100).default([]), schoolTags: z.array(schoolTag).max(100).default([]), topics: z.array(text(100)).max(40).default([]), rightsConfirmed: z.boolean(), applicabilityReviewed: z.boolean(), status: z.enum(['Draft', 'Published', 'Archived']).default('Draft') });
export function validateApplicability(data) {
  if (!get('files', data.fileId)) throw new Error('Upload the PDF before creating its resource listing.');
  if (!data.placementIds.length && !data.schoolTags.length) throw new Error('Assign at least one course placement or school class/subject.');
  for (const id of data.placementIds) {
    const p = get('placements', id);
    if (!p || p.campus !== 'Main Campus') throw new Error('Choose reviewed Main Campus course placements.');
  }
  for (const tag of data.schoolTags) {
    const category = CATEGORIES.find((c) => categorySlug(c) === tag.classSlug);
    if (!category || !subjectsForClass(category).includes(tag.subject)) throw new Error('Choose a valid school class and subject.');
  }
  if (data.status === 'Published' && (!data.rightsConfirmed || !data.applicabilityReviewed)) throw new Error('Confirm distribution permission and review applicability before publishing.');
}
export function saveResource(input, id) {
  const data = resourceSchema.parse(input);
  if (id && !get('resources', id)) throw new Error('Resource not found.');
  return transaction(() => storeResource(data, id));
}
function storeResource(data, id, manualOrganization) {
    validateApplicability(data);
    const previous = id ? get('resources', id) : null;
    if (previous) put('resourceVersions', { ...previous, id: randomUUID(), resourceId: previous.id });
    const resource = put('resources', { ...data, ...(manualOrganization ? { manualOrganization } : {}), id: id || randomUUID(), version: (previous?.version || 0) + 1, createdAt: previous?.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString(), priceUgx: 0 });
    if (data.status !== 'Published') for (const request of all('requests')) {
      if (request.status === 'Available' && request.resourceId === resource.id) put('requests', { ...request, status: 'Sourcing', resourceId: '', updatedAt: new Date().toISOString() });
    }
    audit('resource-' + data.status.toLowerCase(), resource.id);
    return resource;

}

export function publicResource(resource) {
  if (!resource || resource.status !== 'Published') return null;
  const file = get('files', resource.fileId);
  return { organization: resource.manualOrganization || null, id: resource.id, title: resource.title, description: resource.description, type: resource.type, author: resource.author, academicYear: resource.academicYear, pages: resource.pages, topics: resource.topics, schoolTags: resource.schoolTags, placementIds: resource.placementIds, priceUgx: 0, updatedAt: resource.updatedAt, version: resource.version, size: file?.size || 0, sha256: file?.sha256, previewUrl: `/api/library/resources/${resource.id}/file`, downloadUrl: `/api/library/resources/${resource.id}/file?download=1` };
}
export function courseDetails(course) {
  const placements = all('placements').filter((p) => p.courseId === course.id && p.campus === 'Main Campus').map((p) => ({ ...p, programmeName: findKiuProgramme(p.programmeId)?.name, source: get('sources', p.sourceId) }));
  return { ...course, placements, resourceCount: all('resources').filter((r) => r.status === 'Published' && r.placementIds.some((id) => placements.some((p) => p.id === id))).length };
}
export function libraryCatalogue(filters = {}) {
  const terms = (filters.q || '').toLowerCase().trim().split(/\s+/).filter(Boolean);
  const placements = all('placements').filter((p) => p.campus === 'Main Campus' && (!filters.programmeId || p.programmeId === filters.programmeId) && (!filters.year || p.year === filters.year) && (!filters.period || p.period === filters.period) && (!filters.specialization || !p.specialization || p.specialization === filters.specialization) && (!filters.stage || p.stage === filters.stage));
  const courseIds = new Set(placements.map((p) => p.courseId));
  const courses = all('courses').filter((c) => c.campus === 'Main Campus' && courseIds.has(c.id) && terms.every((t) => `${c.code} ${c.title} ${c.academicUnit}`.toLowerCase().includes(t))).map(courseDetails);
  const resources = all('resources').filter((r) => r.status === 'Published' &&
    (!filters.courseId || r.placementIds.some((id) => placements.some((p) => p.id === id && p.courseId === filters.courseId))) &&
    (!(filters.programmeId || filters.year || filters.period || filters.specialization || filters.stage) || r.placementIds.some((id) => placements.some((p) => p.id === id))) &&
    (!filters.classSlug || r.schoolTags.some((t) => t.classSlug === filters.classSlug && (!filters.subject || t.subject === filters.subject))) &&
    (!filters.type || r.type === filters.type) &&
    (!filters.topic || r.topics.includes(filters.topic)) &&
    terms.every((t) => `${r.title} ${r.description} ${r.topics.join(' ')} ${r.placementIds.map((id) => { const p = get('placements', id); const c = p && get('courses', p.courseId); return c ? c.code + ' ' + c.title : ''; }).join(' ')} ${r.schoolTags.map((s) => s.classSlug.replaceAll('-', ' ') + ' ' + s.subject).join(' ')}`.toLowerCase().includes(t))
  ).map(publicResource);
  return { courses, resources, placements };
}

/** Notes are organized from operator-entered fields. References are optional. */
export const manualNoteSchema = z.object({
  context: z.enum(['kiu', 'school']), programmeId: optional(200), classSlug: optional(80), subject: optional(160),
  courseTitle: optional(240), courseCode: optional(80), year: optional(32), period: optional(80),
  title: text(240), description: optional(3000), author: optional(160), type: z.enum(RESOURCE_TYPES),
  academicYear: optional(32), pages: z.number().int().min(1).max(20000).nullable().default(null),
  fileId: z.string().uuid(), topics: z.array(text(100)).max(40).default([]),
  canShare: z.boolean(), status: z.enum(['Draft', 'Published', 'Archived']).default('Published'),
}).superRefine((d, ctx) => {
  const issue = (message) => ctx.addIssue({ code: 'custom', message });
  if (d.context === 'kiu') {
    if (!findKiuProgramme(d.programmeId)) issue('Choose a KIU Main Campus programme.');
    if (!d.courseTitle) issue('Enter the course or subject name.');
  } else {
    const c = CATEGORIES.find((c) => categorySlug(c) === d.classSlug);
    if (!c || !subjectsForClass(c).includes(d.subject)) issue('Choose a class and subject.');
  }
});
export function saveManualNote(input, id) {
  const d = manualNoteSchema.parse(input);
  if (id && !get('resources', id)) throw new Error('Note not found.');
  if (!get('files', d.fileId)) throw new Error('Upload a PDF first.');
  if (d.status === 'Published' && !d.canShare) throw new Error('Confirm that you can share this file before publishing.');
  return transaction(() => {
    let placementIds = [], schoolTags = [];
    if (d.context === 'kiu') {
      const programme = findKiuProgramme(d.programmeId);
      const now = new Date().toISOString();
      let course = all('courses').find((c) => c.campus === 'Main Campus' && c.academicUnit === programme.academicUnit && c.code.toLowerCase() === d.courseCode.toLowerCase() && c.title.toLowerCase() === d.courseTitle.toLowerCase());
      if (!course) course = put('courses', { id: randomUUID(), code: d.courseCode, title: d.courseTitle, academicUnit: programme.academicUnit, campus: 'Main Campus', createdAt: now, manual: true });
      let placement = all('placements').find((p) => p.manual && p.courseId === course.id && p.programmeId === d.programmeId && p.year === d.year && p.period === d.period && p.academicYear === d.academicYear);
      if (!placement) placement = put('placements', { id: randomUUID(), courseId: course.id, courseCode: d.courseCode, programmeId: d.programmeId, year: d.year, period: d.period, academicYear: d.academicYear, specialization: '', curriculum: '', stage: '', studyModel: 'Taught', status: 'Manually entered', sourceId: '', campus: 'Main Campus', createdAt: now, manual: true });
      placementIds = [placement.id];
    } else schoolTags = [{ classSlug: d.classSlug, subject: d.subject }];
    const organization = { context: d.context, programmeId: d.programmeId, classSlug: d.classSlug, subject: d.subject, courseTitle: d.courseTitle, courseCode: d.courseCode, year: d.year, period: d.period };
    const resource = resourceSchema.parse({ ...d, description: d.description || d.title, author: d.author || 'Not specified', placementIds, schoolTags, rightsConfirmed: d.canShare, applicabilityReviewed: true });
    return storeResource(resource, id, organization);
  });
}

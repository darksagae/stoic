import { z } from 'zod';
import { UNIVERSITIES } from './universities.js';
import { mkdir, appendFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { findKiuProgramme } from './kiu-main.js';

const universityIds = new Set(UNIVERSITIES.map((u) => u.id));
export const notesRequestSchema = z.object({
  universityId: z.string().refine((id) => universityIds.has(id), 'Choose a university from the directory.'),
  campus: z.string().trim().max(120).optional().default(''),
  programme: z.string().trim().min(1, 'Enter your programme.').max(160),
  year: z.enum(['1', '2', '3', '4', '5', '6']),
  semester: z.enum(['1', '2', '3']),
  courseUnit: z.string().trim().min(1, 'Enter your course unit.').max(160),
  type: z.enum(['Notes', 'Textbook', 'Past paper', 'Revision guide']),
  email: z.string().trim().email('Enter a valid email address.').max(254),
  kiuProgrammeId: z.string().max(200).optional(),
  specialization: z.string().trim().max(160).optional().default(''),
  academicYear: z.string().trim().max(32).optional().default(''),
  details: z.string().trim().max(2000).optional().default(''),
}).superRefine((data, ctx) => {
  if (!data.kiuProgrammeId) return;
  const programme = findKiuProgramme(data.kiuProgrammeId);
  if (!programme || data.universityId !== 'kampala-international-university' || data.campus !== 'Main Campus' || data.programme !== programme.name) {
    ctx.addIssue({ code: 'custom', message: 'Choose a valid KIU Main Campus programme.' }); return;
  }
  if (Number(data.year) > programme.maxYear) ctx.addIssue({ code: 'custom', message: 'Choose a year listed for this programme.' });
  if (programme.specializations.length && !programme.specializations.includes(data.specialization)) ctx.addIssue({ code: 'custom', message: 'Choose a specialization listed for this programme.' });
  if (!programme.specializations.length && data.specialization) ctx.addIssue({ code: 'custom', message: 'No specialization is listed for this programme.' });
});

/** Development storage. Set NOTES_REQUESTS_FILE to a persistent volume for hosting. */
export async function saveNotesRequest(input, file = process.env.NOTES_REQUESTS_FILE || join(process.cwd(), '.local', 'notes-requests.jsonl')) {
  const data = notesRequestSchema.parse(input);
  const record = { id: randomUUID(), createdAt: new Date().toISOString(), ...data };
  await mkdir(dirname(file), { recursive: true, mode: 0o700 });
  await appendFile(file, JSON.stringify(record) + '\n', { mode: 0o600 });
  return { id: record.id };
}

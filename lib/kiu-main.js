import programmes from './kiu-main-programmes.json' with { type: 'json' };

export const KIU_MAIN_PROGRAMMES = programmes;
export const KIU_SOURCE = { title: 'KIU January 2027 intake brochure', page: 1, campus: 'Main Campus', location: 'Kansanga, Kampala' };
export const KIU_QUALIFICATIONS = ['Higher Education Certificate', 'National Certificate', 'Diploma', 'Bachelor’s', 'Postgraduate Diploma', 'Master’s', 'PhD'];
const aliases = { 'Bachelor of Business Administration': 'BBA', 'Bachelor of Computer Science': 'BCS', 'Bachelor of Information Technology': 'BIT', 'Bachelor of Laws - (Day & Evening)': 'LLB', 'Bachelor of Laws - Weekend': 'LLB', 'Master of Business Administration': 'MBA' };
export function filterKiuProgrammes({ query = '', academicUnit = '', qualification = '', studyMode = '' } = {}) {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return KIU_MAIN_PROGRAMMES.filter((p) =>
    (!academicUnit || p.academicUnit === academicUnit) &&
    (!qualification || p.qualification === qualification) &&
    (!studyMode || p.studyMode === studyMode) &&
    terms.every((term) => `${p.name} ${p.academicUnit} ${p.qualification} ${p.studyMode || ''} ${p.specializations.join(' ')} ${aliases[p.name] || ''}`.toLowerCase().includes(term))
  );
}
export function findKiuProgramme(id) { return KIU_MAIN_PROGRAMMES.find((p) => p.id === id); }
export function kiuDuration(programme) {
  return programme.durationOptions.map((n) => String(n).replace('.5', '½')).join(' / ') + ' years';
}

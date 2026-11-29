/** Editable subject directory for the Ugandan national school workflow. */
const SUBJECTS = {
  Nursery: ['Language & Literacy', 'Numbers & Counting', 'Reading & Writing', 'Environmental Awareness', 'Creative Activities'],
  LowerPrimary: ['Literacy', 'Numeracy', 'English', 'Local Language', 'Religious Education', 'Creative Activities'],
  UpperPrimary: ['English', 'Mathematics', 'Integrated Science', 'Social Studies', 'Religious Education', 'Local Language'],
  'O-Level': ['English', 'Mathematics', 'Biology', 'Chemistry', 'Physics', 'History', 'Geography', 'Kiswahili', 'Religious Education', 'ICT', 'Entrepreneurship', 'Agriculture', 'Literature in English', 'Fine Art', 'Physical Education', 'Local Languages', 'Foreign Languages'],
  'A-Level': ['Mathematics', 'Biology', 'Chemistry', 'Physics', 'Economics', 'History', 'Geography', 'Literature in English', 'Divinity', 'Entrepreneurship', 'Agriculture', 'Fine Art', 'General Paper', 'Subsidiary Mathematics', 'Subsidiary ICT', 'Languages'],
};
export const RESOURCE_TYPES = ['Books', 'Notes', 'Past Papers', 'Revision Guides'];

export function subjectsForClass(category) {
  if (!category) return [];
  const group = category.level === 'Primary'
    ? (Number(category.label.split(' ')[1]) <= 3 ? 'LowerPrimary' : 'UpperPrimary')
    : category.level;
  return SUBJECTS[group] || [];
}

/** Only real, reviewed uploads belong here. No supplier catalogue is used. */
export const SCHOOL_RESOURCES = [];
// Resource fields: id, classSlug, subject, type, title, description, term,
// curriculum, academicYear, updatedAt, pages, priceUgx, previewUrl.
// Use curriculum: 'Ugandan National' for the initial shared school catalogue.

export function filterSchoolResources(resources, { classSlug, subject = '', type = '', query = '' }) {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return resources.filter((r) =>
    (!classSlug || r.classSlug === classSlug) &&
    (!subject || r.subject === subject) &&
    (!type || r.type === type) &&
    terms.every((term) => `${r.title} ${r.subject} ${r.description || ''} ${r.classSlug.replaceAll('-', ' ')}`.toLowerCase().includes(term))
  );
}

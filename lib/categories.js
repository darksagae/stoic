/** Books and notes for each class, from Baby through Senior 6. */
export const CATEGORIES = [
  {
    "label": "Baby",
    "keyword": "baby class books notes",
    "ages": "3 yrs",
    "shortLabel": "Baby",
    "level": "Nursery"
  },
  {
    "label": "Middle",
    "keyword": "middle class books notes",
    "ages": "4 yrs",
    "shortLabel": "Middle",
    "level": "Nursery"
  },
  {
    "label": "Top",
    "keyword": "top class books notes",
    "ages": "5 yrs",
    "shortLabel": "Top",
    "level": "Nursery"
  },
  {
    "label": "Primary 1",
    "keyword": "primary 1 books notes",
    "ages": "6 yrs",
    "shortLabel": "P1",
    "level": "Primary"
  },
  {
    "label": "Primary 2",
    "keyword": "primary 2 books notes",
    "ages": "7 yrs",
    "shortLabel": "P2",
    "level": "Primary"
  },
  {
    "label": "Primary 3",
    "keyword": "primary 3 books notes",
    "ages": "8 yrs",
    "shortLabel": "P3",
    "level": "Primary"
  },
  {
    "label": "Primary 4",
    "keyword": "primary 4 books notes",
    "ages": "9 yrs",
    "shortLabel": "P4",
    "level": "Primary"
  },
  {
    "label": "Primary 5",
    "keyword": "primary 5 books notes",
    "ages": "10 yrs",
    "shortLabel": "P5",
    "level": "Primary"
  },
  {
    "label": "Primary 6",
    "keyword": "primary 6 books notes",
    "ages": "11 yrs",
    "shortLabel": "P6",
    "level": "Primary"
  },
  {
    "label": "Primary 7",
    "keyword": "primary 7 books notes",
    "ages": "12 yrs",
    "shortLabel": "P7",
    "level": "Primary",
    "exam": "PLE"
  },
  {
    "label": "Senior 1",
    "keyword": "senior 1 books notes",
    "ages": "13 yrs",
    "shortLabel": "S1",
    "level": "O-Level"
  },
  {
    "label": "Senior 2",
    "keyword": "senior 2 books notes",
    "ages": "14 yrs",
    "shortLabel": "S2",
    "level": "O-Level"
  },
  {
    "label": "Senior 3",
    "keyword": "senior 3 books notes",
    "ages": "15 yrs",
    "shortLabel": "S3",
    "level": "O-Level"
  },
  {
    "label": "Senior 4",
    "keyword": "senior 4 books notes",
    "ages": "16 yrs",
    "shortLabel": "S4",
    "level": "O-Level",
    "exam": "UCE"
  },
  {
    "label": "Senior 5",
    "keyword": "senior 5 books notes",
    "ages": "17 yrs",
    "shortLabel": "S5",
    "level": "A-Level"
  },
  {
    "label": "Senior 6",
    "keyword": "senior 6 books notes",
    "ages": "18 yrs",
    "shortLabel": "S6",
    "level": "A-Level",
    "exam": "UACE"
  }
];

export const HERO_TRENDING_KEYWORDS = [
  'school textbooks', 'study notes', 'revision guides', 'exam preparation books',
];

export function categorySlug(category) {
  return category.label.toLowerCase().replace(/&/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

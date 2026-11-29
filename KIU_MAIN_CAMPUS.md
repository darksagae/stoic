# KIU Main Campus pilot

The `/kiu` route is accessible from the school homepage and navigation menu. This pilot includes Main Campus (Kansanga, Kampala) only. Western Campus and the School of Digital, Distance and Elearning are excluded. The school homepage still has 16 Baby–Senior 6 classes.

## Source and scope

Source: user-supplied **Intake programmes JANUARY 2027 FOLDED(LOCALS).pdf**, page 1, Main Campus sections. The PDF metadata title mentions August 2026, but the visible cover and intake text specify January 2027; the visible edition is used for source labeling.

`lib/kiu-main-programmes.json` records 189 distinct programme entries across nine academic units:

- College of Humanities and Social Sciences
- College of Economics and Management
- College of Education
- School of Mathematics and Computing
- School of Natural and Applied Sciences
- School of Engineering and Applied Sciences
- School of Agricultural Sciences
- School of Law
- School of Public Health

PDF text ligatures were normalized to ordinary letters. Wrapped programme names were joined. Identical programme names within the same academic unit were consolidated; `sourceRows` retains the original page y-coordinates for checking each listing. Five engineering programmes each list 3-year and 2½-year durations without named pathways. Both durations are preserved and marked for confirmation. A repeated Master of Science in Chemistry entry is consolidated; tuition differences are not modeled because this is a learning-material directory, not an admissions/payment catalogue.

Explicit modes (In-service, Regular, Day & Evening, Weekend) and named specializations are retained. Missing modes are shown as unspecified rather than inferred. Brochure listings are not independent verification of current admissions or curriculum status.

## Student workflow

Search or filter programme → choose programme → specialization if listed → study year and period → course unit from student's timetable → resource type or request notes.

Directory filters include college/school, qualification, and explicitly named study mode. Programme selection has a shareable `?programme=` URL. Saving study details is optional and browser-local; contact email is not part of saved preferences. Notes requests persist through the existing `/api/notes-requests` endpoint with a validated programme ID, Main Campus identity, specialization, study period and optional academic year.

Requests use the same private development file store documented in `UNIVERSITY_NOTES.md`. No email is sent automatically. Configure durable storage and an operator workflow before public deployment.

## Pending content

The brochure does not give course unit names/codes, semester plans or curriculum versions. `outlineStatus` is `pending` for every imported entry. The year selector follows listed programme durations; the student supplies the study period from their own timetable. It is not a generated curriculum map. Future verified outlines should attach course units and placements to the programme offering and curriculum version; research pathways may need a stage-based rather than semester-based flow.

`UNIVERSITY_RESOURCES` remains empty. Only add reviewed uploads; KIU resources must identify `universityId: 'kampala-international-university'`, `campus: 'Main Campus'`, `kiuProgrammeId` from this directory, applicable `specialization`, year, semester, course unit/code and resource metadata. No fabricated notes, prices or course units are published.

Before publishing programme course outlines, confirm campus, mode, specialization and curriculum version against authoritative programme handbooks. Preserve the brochure as source history rather than overwriting it with assumptions.

## Checks

`node --test tests/kiu-main.test.mjs tests/university-notes.test.mjs tests/school-resources.test.mjs`

`npm run build`

Browser validation covers directory pagination/search/filtering, programme URLs, specialization selection, remembered details, request persistence, ambiguous-duration notices, mobile layout and school navigation.

# Teacher portal roadmap

## Current request: AI question assistant

- [ ] Add teacher-controlled question drafting in the assessment builder: subject, count, difficulty, multiple types (mixed by default), and lesson/topic prompt.
- [ ] Preview generated questions and illustrations, then accept all by appending by default or replacing existing questions.
- [ ] Keep model calls server-side, validate the teacher session, and pass accepted images through the existing Cloudinary-before-assessment-save flow.
- [ ] Test generation parsing, all-question acceptance behavior, image attachment handoff, and responsive preview UI.

## Current request: investigate local AI Gateway access

- [ ] Trace the current server-function auth and gateway configuration without replacing the AI implementation.
- [ ] Check configured secret names and Lovable AI Gateway request logs/official local-runtime guidance.
- [ ] Explain the confirmed local-vs-Lovable deployment issue and the exact supported fix; never reveal `LOVABLE_API_KEY`.

## Current request: backend notifications

- [x] Fetch the signed-in teacher’s notification list and unread count from the existing API.
- [x] Add a notification page, sidebar and header unread badges, and the read-all action.
- [x] Keep All/Unread filtering in the URL and update both badges after mark-all succeeds.
- [x] Refine the notifications page into a polished modern inbox without changing its API behavior.
- [x] Verified list/read-all requests, filters, badges, and desktop/mobile behavior in preview with mocked API responses; live API responses were not exercised.

## Current request: backend student profile details

- [x] Load each selected student from the existing single-student endpoint.
- [x] Keep direct profile access limited to active students in the teacher’s assigned class.
- [x] Display the returned student, guardian, class and account details; preserve mock-only teaching records.
- [x] Verified student profile fields and assigned-roster access in preview with mocked API responses; live API responses were not exercised.

## Current request: submission review overview

- [x] Show student identity, submission time, scores, review status, tab violations and time spent above questions and answers.
- [x] Verified all summary fields above questions, 1800 seconds → 30 min, remaining seconds, zero scores, pending/reviewed status and missing-field fallbacks with mocked API responses at desktop, tablet and mobile sizes. All 70 tests passed; live submission data remains unverified.

## Current request: connect existing edit, delete and review endpoints

- [x] Connect PUT edits with upload-first images, DELETE confirmation, and PATCH final-score reviews.
- [x] Limit edit/delete to draft or pending, preserve API errors, and refresh list/detail data.
- [x] Verified exact endpoint payloads, upload-first edit retries, draft/pending permissions, review bounds and saved scores, deletion cancellation/failure/retry and refreshed list in the browser with mocked responses; all 66 tests passed and build OK. Live-server writes remain unverified.

## Current request: Cloudinary images and assessment creation

- [x] Attach question images and upload them to Cloudinary before sending the paper.
- [x] Send the six-type creation payload to the existing API, then submit by ID when requested.
- [x] Verified upload failure, retry without re-upload, payload shape, loading, draft navigation, submit failures, and tablet/mobile layouts with mocked network responses; all 51 tests passed. Live Cloudinary uploads and backend creation remain unverified.

## Current request: assessment lifecycle actions only

- [x] Add submit, publish, close and release-results POST calls with empty JSON bodies.
- [x] Connect detail-page controls to the API, preserve backend validation, and refresh list/detail caches.
- [x] Verified all four actions, empty bodies, loading/concurrent disabling, failed request retry and refreshed list/detail state using mocked API responses; all 42 tests passed. Live-server transitions remain unverified.

## Current request: school-branded API login

- [x] Load school branding from the school slug and display its name, logo and motto.
- [x] Submit schoolId, email and password to the existing login API; validate the returned teacher session.
- [x] Persist the bearer token for the API client and retain the school slug across logout and reloads.
- [x] Keep teaching records mock-only and preserve their browser-saved demo data.
- [x] Verify API payloads, failures, successful login, logout, persistence and responsive layouts with mocked network responses.

## Completed: logout button

- [x] Put Log out in the header account menu with a confirmation step, and keep demo data after sign-out.

## Previous request: tablet and large-screen layout

- [x] Size the main area to the space beside the open sidebar, retaining local table scrolling.
- [x] Verified all eight portal screens at 768, 800, 1024, 1078, 1280, 1536 and 390px; open/closed desktop sidebar fits without page-wide horizontal scrolling.

## Completed: question-setting page first

- [x] Add a scalable question navigator, batch creation, reorder/duplicate/delete and sections.
- [x] Support reference question types and paper settings with draft and submission validation.
- [x] Verify creation, editing, persistence, preview and mobile layout: 30-question paper checked in the browser; all 23 tests passed.
- Deferred by user: class-teacher grading, scoring and remarks. Never add teacher result printing.

## Completed: backend-shaped mock teacher portal

- [x] Align teacher, class, student, and attendance mock records with the reference repository, without connecting a backend.
- [x] Enforce own-class student access and same-day attendance marking/corrections, including unassigned teachers.
- [x] Verify profile editing, class detail access, attendance saving/corrections, persistence and unassigned states in tests and the preview.
- [x] Final checks passed: 15 tests, preview ownership/profile/attendance checks, and clean compilation.

## Earlier portal scope, not part of this model-alignment request

- Assignment creation/grading pages and a dedicated performance page remain unfinished.
- Full CBT workflow and score-entry verification remain unverified.

## Current request: assessments from the backend

- [x] Add list and single-assessment fetch functions to api/assessments.api.ts.
- [x] Load the CBT tests & exams list from the backend with loading and error states.
- [x] Load single assessment details by ID from the backend; keep backend writes disconnected.
- [x] Verify list, details, retry, empty states and authenticated requests in the browser.

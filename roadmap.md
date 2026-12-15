# Teacher portal roadmap

## Current request: school-branded login
- [x] Add a school-slug login route with demo school name, crest, motto and colours.
- [x] Add validated demo email/password sign-in, loading, invalid-credential and unknown-school states.
- [x] Route signed-out teachers to the school login without clearing browser-saved demo data.
- [ ] Verify sign-in, sign-out, validation, unknown slugs, persistence and mobile/tablet/desktop layouts.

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

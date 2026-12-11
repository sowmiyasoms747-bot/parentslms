# ALS Parent portal (frontend only)

The Athena Learning Solutions **Parent portal**: parents sign up, verify their email and mobile, link each child with the School ID and Student ID, and follow that child's learning inside ALS, **read-only**.

This is a frontend-only demo. All data is typed mock data served by a mock API ([Mock Service Worker](https://mswjs.io)) and stored in the browser's `localStorage`. No real OTP, email, SMS, push, payment or live-class provider is used. Every simulated action says so on screen, and the top bar always shows **Demo data**.

## Setup

Requires Node 20 or later (tested on Node 24).

```bash
npm install
npm run dev        # http://localhost:5173
```

| Script | What it does |
|---|---|
| `npm run dev` | Vite dev server with the mock API |
| `npm run build` | Type check (`tsc -b`) and production build to `dist/` |
| `npm run preview` | Serve the production build (the mock API runs there too) |
| `npm run typecheck` | TypeScript only |
| `npm run lint` | ESLint |
| `npm test` | Vitest + Testing Library + MSW (node) |
| `npm run format` | Prettier |

## Demo credentials

| Account | Password | What you get |
|---|---|---|
| `lakshmi.n@mail.demo` | `Parent@123` | Lakshmi Narayanan: two linked children (Aarav at Greenfield, Diya at Lotus) and one pending request (LNK-0014) |
| `new.parent@mail.demo` | `Parent@123` | Verified, no children. Login goes to **Link a child** |

The login card has a collapsible **Demo accounts** list that fills these in.

### Link-test IDs

| School ID | Student ID | Path |
|---|---|---|
| `ALS-SCH-0001` | `ALS-SCH-0001-S020` | Guardian mobile matches Lakshmi's: OTP path. Demo code **246810** |
| `ALS-SCH-0003` | `ALS-SCH-0003-S007` | No contact match: pending request, waiting for school |
| `ALS-SCH-0001` | `ALS-SCH-0001-S014` | Already linked to Lakshmi (Aarav): "This child is already linked" |
| `ALS-SCH-0099` | any | "No school with this ID" |
| `ALS-SCH-0001` | `ALS-SCH-0001-S999` | "No student with this ID at that school" |

- A newly created account goes through the same flow. Its mobile only matches a school record if you sign up with `9840012345`. Otherwise every link needs school approval.
- Mobile verification during sign-up accepts any 6 digits (demo).
- Five wrong guardian codes expire the request and lock linking for 30 minutes.
- On the pending screen and in **My children**, the **Demo controls** panel simulates the School Admin's decision (Approve, or Reject with a reason). It also simulates "School revoked link".
- **Settings → Privacy & consent → Reset demo data** restores the seed and signs you out. That counts as a session expiry, so you see the **Session expired** page once.

## Routes

| Route | Screen |
|---|---|
| `/login`, `/login?tab=create` | Common login (role Parent) and Create account (`/parent/register` redirects here) |
| `/parent/verify` | Verify email and mobile |
| `/parent/link` | Link a child: enter IDs |
| `/parent/link/:requestId/verify` | Guardian contact match + OTP |
| `/parent/link/:requestId/pending` | No match: request sent to school |
| `/parent/link/:requestId/success` | Linked |
| `/parent` | Family overview |
| `/parent/c/:studentId` | Child dashboard (`?range=week\|last\|term`) |
| `/parent/c/:studentId/progress` | Learning progress (`?subject=`) |
| `/parent/c/:studentId/progress/:subjectId/:chapterId` | Chapter detail (e.g. `/progress/maths/c5`) |
| `/parent/c/:studentId/results` | Assignments & results (`?tab=&q=&subject=&term=&status=`) |
| `/parent/c/:studentId/results/:workId` | Result detail |
| `/parent/c/:studentId/live` | Live classes |
| `/parent/c/:studentId/achievements` | Achievements |
| `/parent/notifications` | Notifications (`?tab=&child=`) |
| `/parent/settings/:tab` | `profile`, `security`, `notifications` (preferences), `privacy` |
| `/parent/children` | My children, link requests, audit log |
| `/parent/payments` | Payments placeholder (flag `parentPayments`) |
| `/verify/:certificateId` | Public certificate verification (no login) |
| `/session-expired`, `/maintenance`, `/no-access`, `*` | System pages |

Add `?mockError=1` to any page URL to make its data request fail, which shows the error state with **Try again**. The app shell (sidebar, switcher, bell) ignores it so you can still navigate.

## Architecture

```
src/
  components/{ui,forms,tables,charts,common}   shadcn-style primitives and shared components
  layouts/                                     ParentLayout, Sidebar, ChildSwitcher, Header, OnboardingLayout, ParentContext
  modules/<module>/                            pages + service.ts per module
  routes/                                      router, guards (RequireAuth, RequireVerified, ChildGuard), system pages
  services/http.ts                             fetch wrapper (token, 401 → session expired, ?mockError)
  mocks/                                       seed data, in-memory DB (persisted), MSW handlers
  store/                                       Zustand: session (persisted), UI (persisted), data version
  hooks/ utils/ types/ i18n/en.ts config/flags.ts
```

- **Services are the seam for the real API.** Each `modules/*/service.ts` calls `/api/...` through `services/http.ts`. A real client can replace them with the same function signatures and types (`src/types`).
- **The mock API enforces the rules** (`src/mocks/handlers.ts`):
  - Every child-scoped endpoint calls `requireLinked()` and returns **403** unless the student is in the parent's active links.
  - Unpublished marks, teacher drafts and teacher-only chapter notes are stripped on the "server", so they never reach the browser or the CSV.
  - The public certificate endpoint returns the first name only.
- **The UI repeats the checks.** `ChildGuard` shows **No access** for any child URL that is not linked, and a 403 from any page also renders No access.
- **Mock latency** is 300–600 ms, so the loading skeletons are visible. It is 0 in tests.
- **Strings** live in `src/i18n/en.ts`, ready for `ta.ts` and `hi.ts` (see limitations).
- **Feature flags and open decisions** live in `src/config/flags.ts`:
  - `parentPayments` (off) and `payer` (school)
  - `parentMessaging` (off)
  - `teacherParentNotes` (on)
  - `twoStep` (optional)
  - `lateJoinMinutes` (5)
  - OTP length, expiry and lockout values

> **Security note:** all enforcement here is UI-only and lives in a mock. The real backend must enforce:
> - row-level tenant checks and parent–student link checks on every request
> - never returning unpublished marks or teacher-only notes
> - rate limits on linking, OTP and sign-in
> - audit logging
>
> None of this exists until the backend is built.

## Test results

Results from the last run on this machine:

| Check | Result |
|---|---|
| `npm run typecheck` | Pass (0 errors) |
| `npm run lint` | Pass (0 errors, 0 warnings) |
| `npm test` | **26 tests in 6 files, all passing** |
| `npm run build` | Pass |

### What the tests cover

- **`link-flow.test.ts`**
  - The OTP link path, including a wrong code and attempts-left count. The child's name is absent from the lookup and request until verification.
  - Five wrong codes: the request expires and linking is locked.
  - The no-match path, then approval adds the child. The child's name is hidden until then.
  - Rejection with a reason, plus a notification.
  - Unknown, mismatched and already-linked IDs.
  - Cancelling a pending request.
- **`access.test.ts`**
  - 403 for an unlinked child and for another parent's child.
  - Remove link: access is revoked at once and the other child is unaffected. A notification and an audit entry are created.
  - A school revoke names the school in the notification.
  - 401 without a session.
- **`results.test.ts`**
  - Hidden marks and drafts are absent from the API response.
  - An unpublished result detail returns 409 ("not published yet").
  - The CSV contains published marks only.
  - Teacher-only notes are not sent.
- **`auth-prefs.test.ts`**
  - Login routing for both demo parents.
  - Wrong password, then the 5-failure lockout.
  - Duplicate sign-up email refused.
  - Full sign-up → verify email → mobile OTP (expiry and resend cooldown) → `/parent/link`.
  - Preferences persist after a simulated reload, and security alerts stay on.
- **`otp-input.test.tsx`**: auto-advance, Backspace across boxes, paste.
- **`app.test.tsx`** (full router)
  - A protected route redirects to `/login`.
  - A wrong password shows an inline error, then sign-in reaches Family overview.
  - An unlinked child URL shows No access.
  - **Switching child keeps the same page and filters, and swaps the data.**
  - A new parent sees the "No children linked yet" state.

### Browser smoke run

A browser smoke run also passed against the production build in headless Chromium, at desktop (1440), tablet (900) and phone (390) widths:

- Every route above loads with no JavaScript errors.
- Only two console entries appeared, both intentional: the browser logs the 409 for the unpublished-result page and the simulated 500 from `?mockError=1`.
- Flows that passed:
  - sign-up → verify → link (no match) → simulated approval → dashboard
  - logout
  - already-linked error
  - OTP link with one wrong code
  - remove link with type-to-confirm → No access, plus the removal notification

The smoke run used a throwaway Playwright script outside this repo. It is not part of `npm test`.

## Acceptance checks

| # | Check | Status |
|---|---|---|
| 1 | Lakshmi → Family overview; new parent → Link a child; wrong password error; duplicate email refused | Verified (tests and browser) |
| 2 | Sign-up → verify email and mobile → link, end to end | Verified (tests and browser) |
| 3 | S020 links by OTP; S007 pending; approve adds to switcher; reject shows reason; unknown IDs, already linked, 5 wrong codes; name never shown before verification | Verified (tests and browser) |
| 4 | Switching child keeps the page and updates numbers; unlinked child URL shows No access and the API returns 403 | Verified (tests) |
| 5 | Hidden marks absent from the UI, the API and the CSV | Verified (tests) |
| 6 | Live classes: participation only, no attendance wording, no Join button | Verified by review and screenshot |
| 7 | Preferences persist after reload; security alerts cannot be turned off | Verified (test). The switches are disabled in the UI and the API forces them on |
| 8 | Remove link: immediate, notification and audit entry, other child unaffected | Verified (tests and browser) |
| 9 | All navigation works, no console errors, disabled actions explain why | Checked in the browser smoke run. Not every individual button was clicked automatically |
| 10 | Build, type check, lint and tests pass | Verified |

## Known limitations

- **Brand assets:** the ALS logo emblem and hedgehog mascot are in `public/brand/`, cut out from the supplied logo image and mascot picture (white backgrounds removed). The logo source was small (188×138 px), so a higher-resolution or SVG logo would look sharper. Layout and copy follow the build brief and the two overview boards, not pixel-exact mockups.
- **Shared component package:** tokens match the brief (`tailwind.config.ts`), but the Super Admin and Content Creator portal code was not available. The components have not been checked against those portals.
- **Translations:** navigation, notices, statuses, onboarding and link copy live in `i18n/en.ts`. Some page-specific labels (table headers, card titles) are still inline and should move there before Tamil and Hindi are added.
- **PWA:** the manifest and SVG icons are present. There is no service worker for offline use, because the MSW worker occupies that slot in the demo, and there are no PNG icon sizes yet.
- **"Remember me":** the session always persists in `localStorage` in the demo.
- **Simulated items:** the 15-minute login lockout and 30-minute link lock use real timestamps in the mock and reset with **Reset demo data**. Profile photo upload is stored as a data URL in the browser.
- **Mock-only routes:** the demo has its own mock "today" and fixed date labels. Payments, PDF report download and two-step sign-in are placeholders or UI only, as specified.

## Next steps

1. Replace the `services/*` calls with the real API client; keep the types in `src/types` as the contract.
2. Implement the server-side checks listed in the security note.
3. Swap in a high-resolution or SVG logo, and extract shared components into the package used by the Super Admin and Content Creator portals.
4. Move the remaining inline strings to `i18n/en.ts`, then add `ta.ts` and `hi.ts`.
5. Decide the open questions in `config/flags.ts`: payer, two-step policy and mobile delivery (Flutter or PWA).
6. Add an end-to-end Playwright suite to CI based on the smoke flows above.

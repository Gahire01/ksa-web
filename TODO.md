# TODO — Kigali Safety Academy Website

## Current status

The public multi-page website is implemented, type-checks, builds successfully, and has been smoke-tested at desktop and mobile widths. It uses the production domain `https://kigalisafetyacademy.com` and public email `kigalisafetyacademy@gmail.com`. The academy gallery is live and backed by Neon PostgreSQL, with a private admin at `/admin/gallery`. The remaining work is owner content confirmation, external service integration, credential rotation, and launch operations.

## Completed

- [x] **Rebrand the site for Kigali Safety Academy:** Use the supplied shield logo and the navy/burgundy identity across the masthead, hero, promotional bands, footer, and browser metadata.
- [x] **Build the complete public information architecture:** Courses, programs, events, alerts, resources, gallery, about, business training, partnerships, students, certificate verification, contact, FAQ, privacy, terms, login, register, and a custom 404.
- [x] **Add course and program catalogues:** Searchable/filterable listings, detailed course pages with modules and outcomes, program pages with included courses, and related-content links.
- [x] **Add upcoming events:** Separate upcoming and past events, format filters, detail pages, agendas, venue/pricing details, and a registration form.
- [x] **Add safety alerts:** Active and archived alerts, severity ordering and labels, effective dates, action checklists, detail pages, homepage alert cards, and navigation links. The site-wide alert strip above the header has been removed at the owner's request.
- [x] **Add the safety resource library:** Article listings, a featured article, full article pages, and related reading.
- [x] **Add organisation and learner support pages:** Business training inquiries, learning partnerships, student hub, certificate verification, grouped FAQs, and contact options.
- [x] **Add the owner-requested homepage copy:** Headline “Kigali Safety Academy Makes Safety Training Easy!”, the five benefit bullets, and “Kigali Safety Academy – Empowering Safe Workplaces.”
- [x] **Add the 500+ learner positioning:** Homepage stats, gallery hero, metadata, and supporting copy state “500+ learners trained.”
- [x] **Build the public gallery:** Six curated academy photos plus database-published admin uploads, category filters, responsive grid, and accessible lightbox.
- [x] **Build the private gallery admin:** Password sign-in, HMAC-signed httpOnly session cookie, login rate limiting, browser image resizing, upload, draft/publish toggle, delete, and public image delivery.
- [x] **Persist gallery content in Neon PostgreSQL:** Automatic `gallery_photos` table/index creation, public/admin reads, image storage, and API-side validation with a 4 MB image cap.
- [x] **Secure gallery operations:** Timing-safe password comparison, SameSite=Strict `Secure` cookie in production, noindex admin page, `/admin/` robots exclusion, secret environment variables, and no credentials in tracked files.
- [x] **Create a backend-ready data layer:** Centralize seed reads in `lib/api.ts`; keep typed seed content in `lib/data/`; keep pages independent of seed arrays.
- [x] **Wire all forms:** Contact, newsletter, event registration, login, registration, and certificate verification post JSON to API routes with shared validation and transparent preview responses.
- [x] **Complete global navigation and footer:** Mega menus, mobile menu, account links, newsletter signup, contact details, website/email, and legal links.
- [x] **Add SEO and deployment support:** Page metadata, canonical URLs, Open Graph data, organisation JSON-LD, `sitemap.xml`, `robots.txt`, route manifest, `.env.example`, and deployment documentation.
- [x] **Verify responsive and accessible behaviour:** Keyboard-focusable navigation, filters, and lightbox; skip link; semantic landmarks; visible focus states; reduced-motion support; mobile checks at 390px.
- [x] **Verify the build and runtime:** `npm run typecheck` passes; `npm run build` succeeds with 57 generated routes; public pages, auth guards, upload, publish/unpublish, public visibility, image delivery, delete, and logout were tested end-to-end against Neon.
- [x] **Clean dependency and repository state:** Next.js and PostCSS are patched; `npm audit` reports 0 vulnerabilities; npm is the single package manager and `package-lock.json` is the only lockfile.

## Before launch — owner content and operations

- [ ] **Rotate the Neon database password.** The original credential remains in git history. Change it in Neon, update `.env.local`, and update the hosting environment before going live.
- [ ] Set all production environment variables: `NEXT_PUBLIC_SITE_URL`, `DATABASE_URL`, `GALLERY_ADMIN_PASSWORD`, `GALLERY_SESSION_SECRET`, and optionally `CONTACT_TO_EMAIL`.
- [ ] Test `/admin/gallery` over the deployed HTTPS domain: sign in, upload, publish, unpublish, delete, and sign out.
- [ ] Confirm the public phone number, street address details, office hours, and social profile URLs in `lib/site.ts` (the phone number is still a placeholder).
- [ ] Review course, program, event, alert, resource, instructor, FAQ, and statistic copy for accuracy, including the owner-supplied 500+ learner figure.
- [ ] Confirm event dates, prices, seat counts, registration-open flags, and delivery formats. Seed events currently begin on 27 November 2026; refresh dates before launch so upcoming events stay upcoming.
- [ ] Confirm instructor names and biographies, or replace them with approved profiles.
- [ ] Review privacy and terms content with the academy's legal/privacy owner, including the gallery admin cookie disclosure.
- [ ] Confirm rights, attribution, and learner consent for all photos in `public/assets/` and for photos uploaded through the gallery.
- [ ] Optionally configure a `SELECT`-only `KSA_DATABASE_URL` and `SESSION_SECRET` in deployment for direct certificate reads; otherwise `/verify` uses the read-only KSA portal API fallback.
- [ ] Check that the logo and all brand claims are approved for public use.

## Backend integration

- [ ] Connect contact submissions to the academy's email/CRM workflow and send confirmations.
- [ ] Connect newsletter signup to the mailing provider with consent, unsubscribe, and retention handling.
- [ ] Replace auth previews with real learner accounts, email verification, password reset, and httpOnly sessions; connect the student hub.
- [ ] Connect event registration to a registration/ticketing service; add payment only if required.
- [ ] Replace remaining seed read functions in `lib/api.ts` with database or API calls while preserving return types.
- [ ] Add error, loading, and empty states appropriate to real network requests.
- [ ] Remove preview notices from forms once delivery and storage are live.
- [ ] Add bot protection and shared spam controls to public endpoints.
- [ ] For multi-instance hosting, move gallery login rate limiting to a shared store (for example Redis/Upstash).
- [ ] Define database backups, monitoring, audit logging, and data-retention procedures.

## Quality and operations

- [ ] Add automated tests for primary routes, dynamic routes, gallery APIs, and form validation.
- [ ] Add a CI workflow for type-checking, production builds, and `npm audit`.
- [ ] Add analytics only after updating the cookie/privacy notice for the chosen tools.
- [ ] Run a final screen-reader and keyboard pass on the deployed site.
- [ ] Verify canonical URLs, Open Graph previews, sitemap, robots exclusions, and 404 behaviour on the production domain.
- [ ] Monitor Neon storage and performance as gallery uploads accumulate.
- [ ] Commit the completed work and deploy through the chosen host.

## Notes

- Gallery photos uploaded through the admin are stored as base64 text in Neon; keep an eye on database size and backups.
- The public gallery falls back to the six curated images if `DATABASE_URL` is missing or unreachable. The admin shows a configuration error in that state.
- Several forms intentionally state that delivery or account creation is not yet connected. Keep this wording until the relevant service is live.
- Events are derived into upcoming/past by ISO date, and active alerts are derived from their `active` flag; no manual list reordering is required.
- The supplied logo is used as provided. Confirm third-party image attribution before launch.

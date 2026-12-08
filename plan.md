# Kigali Safety Academy Website — Plan and Implementation

## Overview

Kigali Safety Academy has a complete multi-page public website built with Next.js App Router, React, TypeScript, and Tailwind CSS. The site covers training discovery, course and program details, upcoming events, safety alerts, resources, an owner-requested academy gallery, organisation inquiries, student tools, and supporting company information.

The public experience is deployment-ready. Core catalogue content comes from a typed seed layer, while the academy gallery is stored in Neon PostgreSQL and managed through a private admin area. Every interactive form already posts to a Next.js API route. External services such as email delivery, learner authentication, ticketing, and certificate lookup can be connected behind the existing data and API boundaries without redesigning pages.

- Production URL: `https://kigalisafetyacademy.com`
- Public email: `kigalisafetyacademy@gmail.com`
- Positioning: “500+ learners trained” and “Kigali Safety Academy – Empowering Safe Workplaces.”

## Scope

- Rebuild the supplied Kigali Safety Academy homepage identity as a full public website.
- Replace reference-site branding with the academy's name, shield logo, navy/burgundy palette, and own copy.
- Use the owner's homepage headline and five benefit bullets.
- Highlight the 500+ learner milestone.
- Provide every destination implied by the header, footer, and calls to action.
- Add a public gallery that the academy team can update without code changes.
- Add dedicated upcoming events and safety alerts experiences.
- Remove the site-wide alert strip while retaining alert pages, cards, and content.
- Route page data and form submissions through backend-ready boundaries.
- Preserve responsive, accessible behaviour across desktop and mobile.
- Keep preview messaging honest while external services are not yet connected.

## Information architecture

| Route | Purpose |
| --- | --- |
| `/` | Homepage with owner copy, 500+ stat, featured training, events, alerts, resources, and gallery preview |
| `/courses` | Searchable and filterable course catalogue |
| `/courses/[slug]` | Course overview, modules, outcomes, audience, certificate, related courses |
| `/programs` | Structured training pathways |
| `/programs/[slug]` | Program details and included courses |
| `/events` | Upcoming events, format filters, and past events |
| `/events/[slug]` | Event agenda, logistics, and registration form |
| `/alerts` | Active and archived safety alerts |
| `/alerts/[slug]` | Full alert guidance and action checklist |
| `/resources` | Safety library with featured article |
| `/resources/[slug]` | Full article and related reading |
| `/gallery` | Public gallery with curated and published photos, filters, and lightbox |
| `/about` | Mission, values, approach, and instructors |
| `/business` | Organisation training and inquiry form |
| `/partnerships` | Learning partnership information and inquiry form |
| `/students` | Student hub and quick links |
| `/verify` | Certificate verification form |
| `/contact` | Contact details, message form, and quick FAQs |
| `/faq` | Grouped FAQ accordion |
| `/login`, `/register` | Account previews wired to API routes |
| `/privacy`, `/terms` | Privacy information and terms |
| `/admin` | Redirects to the gallery admin |
| `/admin/gallery` | Private gallery management, excluded from indexing |
| `/sitemap.xml`, `/robots.txt` | SEO routes |
| `/api/*` | Form, auth, verification, and gallery endpoints |
| `not-found.tsx` | Branded 404 page |

Navigation and footer definitions live in `lib/site.ts`. The route manifest in `public/manus-routes.json` is synchronized with the public pages.

## Architecture

```
app/                  Pages, route handlers, metadata, sitemap, robots, 404
  admin/              Private gallery admin pages
  api/gallery/        Login, logout, upload, publish/delete, and image routes
  gallery/            Public gallery page
components/           Shared server and client components
lib/
  types.ts            Domain types
  site.ts             Site config, navigation, footer links, learner count
  api.ts              Seed-backed data access + form submission layer
  gallery.ts          Neon schema, public/admin gallery reads, uploads, deletes
  gallery-auth.ts     Admin password check and signed session cookie
  client.ts           Client-side JSON POST helper
  format.ts           Date formatting helpers
  validation.ts       Shared form validation
  data/               Typed seed content and curated gallery images
public/assets/        Logo and training photography
```

### Data flow

- Server components call async functions in `lib/api.ts` and `lib/gallery.ts`; page files do not import seed arrays directly.
- Seed content is typed and stored in `lib/data/courses.ts`, `programs.ts`, `events.ts`, `alerts.ts`, `resources.ts`, `site-content.ts`, and `gallery.ts`.
- Upcoming versus past events are derived from ISO dates. Active versus archived alerts are derived from the alert flag, with active alerts ordered by severity and recency.
- Replacing a seed read function in `lib/api.ts` with a database or remote API call keeps page components unchanged.

### Gallery data flow

- `/gallery` combines the six curated images in `lib/data/gallery.ts` with published rows from the Neon `gallery_photos` table.
- Uploaded photos are resized in the browser to a maximum of 1600px, encoded as JPEG, validated by the API, and stored as base64 text with metadata (title, caption, category, alt text, MIME type, published flag, timestamp).
- The gallery table and its published/date index are created automatically on first use.
- Images are served through `/api/gallery/items/[id]/image` with long-lived immutable caching.
- If the database is not configured or unreachable, the public gallery falls back to curated images and the admin reports the configuration problem.

### API routes

- `POST /api/contact` — validate and process contact inquiries.
- `POST /api/newsletter` — validate newsletter subscriptions.
- `POST /api/events/[slug]/register` — validate event registration requests and confirm the event exists and is open.
- `POST /api/auth/login` — auth preview with validation.
- `POST /api/auth/register` — account preview with validation and terms acceptance.
- `/api/verify/search` and the `/verify/[token]` result page — public certificate search and verification. Reads the KSA registry directly when `KSA_DATABASE_URL` is configured, otherwise uses the academy's read-only public verification API.
- `POST /api/gallery/admin/login` — verify the gallery admin password and start a signed session.
- `POST /api/gallery/admin/logout` — clear the gallery admin cookie.
- `POST /api/gallery/items` — validate and store a new photo.
- `PATCH|DELETE /api/gallery/items/[id]` — publish/unpublish or remove a photo.
- `GET /api/gallery/items/[id]/image` — serve a stored image.

Seed-backed routes validate JSON input and return `{ ok, message }`. They currently use clearly labelled preview behaviour; real CRM, mailing, session, ticketing, and certificate services should replace the corresponding handlers or submission functions.

## Owner-requested homepage content

Headline: **Kigali Safety Academy Makes Safety Training Easy!**

Benefits:

- Gain Practical Safety Knowledge – Develop skills to identify hazards, prevent accidents, and promote safer workplaces.
- Learn Online At Your Own Pace – Access flexible learning opportunities that fit your schedule.
- Participate In Practical Workshops And Webinars – Strengthen your knowledge through interactive sessions, demonstrations, and practical drills.
- Stay Informed – Access relevant safety alerts, updates, and professional guidance.
- Flexible Training For Individuals And Organisations – Find suitable training programmes to meet your personal or workplace safety needs.

Tagline: **Kigali Safety Academy – Empowering Safe Workplaces.**

The homepage also shows **Learners trained: 500+** and a four-photo gallery preview.

## Gallery admin security

- Password supplied through `GALLERY_ADMIN_PASSWORD`; comparison uses a timing-safe HMAC check.
- Successful login sets an httpOnly, SameSite=Strict, HMAC-signed cookie for eight hours. The cookie is `Secure` in production, so admin access requires HTTPS.
- Session signing uses a separate `GALLERY_SESSION_SECRET`; changing it invalidates existing sessions.
- Login attempts are rate-limited in memory (eight per ten minutes per client). A shared store is recommended for multi-instance deployment.
- `/admin/` is excluded in `robots.txt`, and admin pages send `noindex` metadata.
- Uploads are validated server-side for type, size, title, category, caption, and alt text.

## Design direction

- **Design movement:** practical occupational safety education with an institutional identity.
- **Core principles:** strong legibility, clear training discovery, orderly navigation, accessible responsive controls.
- **Colour philosophy:** the shield supplies deep navy and burgundy; white and pale-gray surfaces support legibility, with burgundy for primary accents and calls to action.
- **Layout paradigm:** broad full-width bands inside a centred container, a strong safety hero, a horizontal category strip, training-discovery lists, and compact card grids.
- **Signature elements:** the Kigali Safety Academy shield, navy/burgundy treatment, training-topic imagery, owner-requested benefit list, alert-severity labels, event cards, and the masonry-style gallery.
- **Interaction philosophy:** functional navigation and mega menus, filters, accordions, form feedback, gallery lightbox, keyboard focus, and reduced-motion support.
- **Typography:** clean sans-serif body text with bold compact navigation to retain a practical training-portal feel.
- **Brand essence:** accessible safety learning for workers and organisations; practical, trustworthy, and supportive.
- **Brand voice:** clear, encouraging, and benefit-led, using the owner's wording.
- **Logo:** use the supplied Kigali Safety Academy crest with a readable text wordmark.

Responsive styling and the shared design system live in `app/globals.css`. Existing desktop layouts are retained, with stacked and touch-scrollable equivalents on mobile.

## Global experience

- Header with home link, training/events/resources/about mega menus, contact link, account links, and accessible mobile menu.
- Safety alerts remain available through the homepage cards, alerts pages, navigation, and footer; the former site-wide alert strip above the header has been removed.
- Footer with newsletter signup, contact information, training/student/updates/company links, legal links, and social icons.
- Skip link, semantic landmarks, descriptive image alt text, keyboard-focusable controls, and visible focus states.
- Newsletter and cookie-notice preferences use browser `localStorage` only.
- Metadata, canonical URLs, Open Graph data, organisation JSON-LD, and route-specific titles across public pages.
- Gallery preview on the homepage and a full gallery page with category filters and a native dialog lightbox.

## Verification completed

- `npm run typecheck` passes.
- `npm run build` succeeds (57 generated routes), including the gallery, admin, and gallery API routes.
- Primary routes and sample dynamic course, program, event, alert, and resource routes return 200.
- Unknown routes return 404.
- Gallery was tested end-to-end against Neon: login, unauthorised guard, upload, image delivery, public visibility, unpublish, republish, delete, and logout.
- Admin session cookie attributes verified: httpOnly, Secure in production, SameSite=Strict.
- Desktop and mobile visual QA completed with device emulation at 1440px and 390px; no horizontal overflow.
- `npm audit` reports 0 vulnerabilities after patching Next.js and PostCSS.
- The repository now uses npm as its single package manager with `package-lock.json`.

## Before launch

1. Rotate the Neon database password that previously appeared in git history, then update local and deployment secrets.
2. Set `NEXT_PUBLIC_SITE_URL`, `DATABASE_URL`, `GALLERY_ADMIN_PASSWORD`, `GALLERY_SESSION_SECRET`, and optional `CONTACT_TO_EMAIL` in the hosting environment.
3. Test gallery sign-in, upload, publish/unpublish, delete, and sign-out over the deployed HTTPS domain.
4. Confirm contact details, social links, instructor profiles, course/event copy, prices, dates, seat counts, and legal text.
5. Refresh event dates so upcoming events remain upcoming.
6. Connect contact/CRM, newsletter, learner auth, event registration, and certificate verification services.
7. Replace preview wording once real delivery and storage are live.
8. Add shared rate limiting, spam protection, backups, monitoring, and legal/compliance review.
9. Deploy and verify links, forms, metadata, sitemap, robots exclusions, gallery, and 404 behaviour on the production host.

See `README.md` for setup, gallery administration, deployment, and maintenance instructions, and `TODO.md` for the detailed launch checklist.

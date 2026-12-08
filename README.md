# Kigali Safety Academy — Website

A multi-page Next.js 15 website for Kigali Safety Academy, the practical occupational safety, first aid, fire safety, and rigging training provider in Kigali, Rwanda.

- Production URL: [https://kigalisafetyacademy.com](https://kigalisafetyacademy.com)
- Contact email: [kigalisafetyacademy@gmail.com](mailto:kigalisafetyacademy@gmail.com)
- Positioning: **500+ learners trained** and **Kigali Safety Academy – Empowering Safe Workplaces.**

The public site covers the training catalogue, course and program detail pages, the resource library, organisation training, partnerships, student support, and contact pages. Courses, programs, resources, instructors, and FAQs still come from the typed seed layer in `lib/data/`. The academy gallery is backed by Neon PostgreSQL and has a private admin area at `/admin/gallery`.

## Pages and routes

| Route | Purpose |
| --- | --- |
| `/` | Homepage with the owner-requested hero benefits, 500+ learner stat, featured training, resources, and a gallery preview |
| `/courses` | Searchable/filterable course catalogue |
| `/courses/[slug]` | Course detail, modules, outcomes, audience, related courses |
| `/programs` | Structured training programs |
| `/programs/[slug]` | Program detail and included courses |
| `/resources` | Safety library with featured article |
| `/resources/[slug]` | Full article |
| `/gallery` | Public academy gallery: curated photos plus published admin uploads, category filters, and lightbox |
| `/about` | Mission, values, approach, instructors |
| `/business` | Team and organisation training + inquiry form |
| `/partnerships` | Learning partnership information + inquiry form |
| `/students` | Student hub with quick links and learning steps |
| `/verify` | Certificate verification (backend-ready) |
| `/contact` | Contact details, message form, quick FAQs |
| `/faq` | Grouped FAQ accordion |
| `/login`, `/register` | Account previews (backend-ready) |
| `/privacy`, `/terms` | Privacy information and terms |
| `/admin` | Redirects to the gallery admin |
| `/admin/gallery` | Private gallery management (noindex) |
| `/sitemap.xml`, `/robots.txt` | SEO routes (`/admin/` and `/api/` excluded from indexing) |
| `/api/*` | Form, auth, verification, and gallery endpoints |

Events and safety-alert pages, homepage sections, navigation links, and related public-site content have been removed.

## Run locally

```bash
npm install
cp .env.example .env.local
# Fill in DATABASE_URL, GALLERY_ADMIN_PASSWORD, and GALLERY_SESSION_SECRET.
npm run dev
```

Open `http://localhost:4000` (the dev script uses port 4000). For a production check:

```bash
npm run build
npm run start
```

The production server listens on port 3000. `npm run typecheck` runs TypeScript without emitting files. The repository uses **npm**; `package-lock.json` is the only lockfile.

### Environment variables

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public site URL for canonical links, Open Graph, sitemap, and robots. Defaults to `https://kigalisafetyacademy.com`. |
| `DATABASE_URL` | Neon/PostgreSQL connection string. Required for gallery persistence and the admin area. |
| `KSA_DATABASE_URL` | Optional Neon/PostgreSQL connection string for the KSA certificate registry, which must contain the `Certificate`, `Trainee`, `Course` and `TrainingSchedule` tables. When omitted, `/verify` uses the read-only public verification API below. Keep it separate from the gallery database. |
| `KSA_VERIFY_API_ORIGIN` | Optional origin for the read-only KSA verification API fallback. Defaults to `https://ksa-rw.vercel.app`. |
| `SESSION_SECRET` | Random secret of at least 32 characters used to protect short-lived certificate-search selections when reading the KSA registry directly. |
| `GALLERY_ADMIN_PASSWORD` | Password for `/admin/gallery`. Use a long, unique value. |
| `GALLERY_SESSION_SECRET` | Random secret used to sign the gallery admin session cookie. Keep it separate from the password. |
| `CONTACT_TO_EMAIL` | Optional future destination for contact-form delivery. The form is still backend-ready. |

Keep real values in `.env.local` locally and in the hosting provider's environment settings in production. `.env.local` is git-ignored; never commit real credentials. The database URL that was previously committed to `.env.example` is still in git history, so rotate that Neon password before launch and update local/deployment settings.

## Academy gallery and admin

The public `/gallery` page combines six curated academy images from `lib/data/gallery.ts` with photos published through the admin. New uploads appear first. Curated photos are removed from the public page only by editing that seed file.

### Admin workflow

1. Open `/admin/gallery`.
2. Sign in with `GALLERY_ADMIN_PASSWORD`.
3. Choose a JPEG, PNG, or WebP photo. The browser resizes it to a maximum of 1600px and re-encodes it as JPEG before upload.
4. Add a title, category, optional caption, and optional alt text. Publish immediately or save as a draft.
5. Use the uploaded-photo list to publish/unpublish or delete an item.

Upload behaviour and limits:

- The API accepts base64 JPEG/PNG/WebP images up to 4 MB after browser processing.
- Images are stored as text in the Neon `gallery_photos` table and served through `/api/gallery/items/[id]/image`.
- The table and its published/date index are created automatically on first use. The database role must be allowed to create tables and indexes.
- Uploads are limited to 120 items in the admin list and 120 published items on the public gallery.
- If the database is unavailable, the public gallery falls back to the six curated images and the admin shows a configuration error.

### Admin security

- The admin password is compared with a timing-safe HMAC check.
- A successful login sets an httpOnly, SameSite=Strict, HMAC-signed cookie for eight hours. The cookie is `Secure` in production, so gallery administration must run over HTTPS.
- Login attempts are rate-limited in memory (eight attempts per ten minutes per client). For multi-instance deployments, add a shared rate-limit store.
- Signing out clears the cookie. Changing `GALLERY_SESSION_SECRET` invalidates all existing admin sessions.
- The admin page and gallery API routes run on the Node.js runtime; do not deploy them to an edge-only runtime.
- `/admin/` is excluded in `robots.txt` and the admin page sends `noindex` metadata.

## Architecture

```
app/                  Pages, route handlers, metadata, sitemap, robots
  admin/              Private gallery admin pages
  api/gallery/        Login, logout, upload, publish/delete, and image routes
  gallery/            Public gallery page
components/           Shared server and client components
lib/
  types.ts            Domain types used by pages and API routes
  site.ts             Site config, navigation, footer links, learner count
  api.ts              Seed-backed data access + form submission layer
  gallery.ts          Neon schema, public/admin gallery reads, uploads, deletes
  gallery-auth.ts     Admin password check and signed session cookie
  client.ts           Small client-side POST helper
  format.ts           Date formatting helpers
  validation.ts       Shared form validation helpers
  data/               Typed seed content and curated gallery images
public/assets/        Logo and locally stored training photographs
```

- Server components read seed content through `lib/api.ts` and gallery content through `lib/gallery.ts`.
- Interactive pieces (menus, filters, forms, lightbox, admin tools, dismissible notices) are the only client components.
- Forms post JSON to `/api/contact`, `/api/newsletter`, and `/api/auth/*`.
- Certificate verification runs through this site's `/verify` pages and `/api/verify/search`. It queries the KSA registry directly when `KSA_DATABASE_URL` is set; otherwise it uses the academy's read-only public verification API. It never calls the old portal's private API with credentials.
- Both verification paths are read-only: the site only runs `SELECT` queries against the certificate registry and rate-limits searches in memory. Use a database role with `SELECT`-only permission when `KSA_DATABASE_URL` is configured.
- Other route handlers validate input and return a clearly labelled preview response where an external service is not connected yet.
- Gallery endpoints: `POST /api/gallery/admin/login`, `POST /api/gallery/admin/logout`, `POST /api/gallery/items`, `PATCH|DELETE /api/gallery/items/[id]`, and `GET /api/gallery/items/[id]/image`.

## Deployment

The site builds with `npm run build` and runs on Vercel, a Node host, or a container.

- Vercel: import the repository and set `NEXT_PUBLIC_SITE_URL`, `DATABASE_URL`, `GALLERY_ADMIN_PASSWORD`, `GALLERY_SESSION_SECRET`, and optionally `KSA_DATABASE_URL` (direct registry), `KSA_VERIFY_API_ORIGIN`, `SESSION_SECRET`, and `CONTACT_TO_EMAIL` in the project environment.
- Node host: run `npm ci && npm run build && npm run start` behind HTTPS. The start script listens on `0.0.0.0:3000`.
- The gallery requires a reachable PostgreSQL database and the Node.js runtime. The schema is created automatically.
- Certificate verification works without `KSA_DATABASE_URL` via the read-only KSA portal API. To query the registry directly instead, set `KSA_DATABASE_URL` to a connection for the KSA portal database containing the `Certificate`, `Trainee`, `Course` and `TrainingSchedule` tables.
- Use HTTPS in production so the admin session cookie is sent. Access the admin only over the production domain after deployment.
- `npm audit` is currently clean. Dependencies are pinned so the production build is reproducible.
- Set up database backups and monitor Neon storage as gallery uploads accumulate.
- Rotate the Neon password that appeared in earlier commits, then update `.env.local` and the host's environment variables.

## Content maintenance

- Courses: `lib/data/courses.ts`
- Programs: `lib/data/programs.ts`
- Articles: `lib/data/resources.ts`
- Instructors + FAQs: `lib/data/site-content.ts`
- Curated gallery images: `lib/data/gallery.ts`
- Navigation/footer/email/learner count: `lib/site.ts`

New gallery photos are managed at `/admin/gallery` and do not require a code change.

## Notes

- The **500+ learners trained** figure and the homepage headline, benefit bullets, and tagline were supplied by the site owner.
- The public email is `kigalisafetyacademy@gmail.com`. The phone number, street address details, instructor profiles, and some seed content still need owner confirmation before launch.
- The supplied logo is used as provided. Confirm rights and attribution for training photography stored in `public/assets/` and uploaded through the gallery.
- Get consent before publishing a photo that shows a recognisable learner.

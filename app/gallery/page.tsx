import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/PageHero";
import Breadcrumbs from "@/components/Breadcrumbs";
import GalleryExplorer from "@/components/GalleryExplorer";
import { siteConfig } from "@/lib/site";
import { getPublishedGalleryPhotos } from "@/lib/gallery";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Gallery",
  description:
    "See training moments, practical workshops, and safety drills from Kigali Safety Academy.",
  alternates: { canonical: "/gallery" },
  openGraph: {
    title: "Academy Gallery | Kigali Safety Academy",
    description: "Training moments, practical workshops, and safety drills.",
    url: "/gallery",
    images: [{ url: "/photos/academy-group.webp", alt: "Kigali Safety Academy learners and trainers" }],
  },
};

export default async function GalleryPage() {
  const photos = await getPublishedGalleryPhotos();

  return (
    <main>
      <PageHero
        eyebrow="ACADEMY GALLERY"
        title="Training moments from Kigali Safety Academy"
        intro="Explore practical workshops, safety drills, and learning sessions. New photos from the academy team appear here as they are published."
        actions={
          <>
            <Link className="button button-orange" href="/events">Join an upcoming event</Link>
            <Link className="button button-blue" href="/contact">Share a training moment</Link>
          </>
        }
        meta={
          <ul className="hero-stat-list">
            <li><strong>{photos.length}</strong><span>Gallery photos</span></li>
            <li><strong>{siteConfig.learnersTrained}</strong><span>Learners trained</span></li>
            <li><strong>Practical</strong><span>Workplace learning</span></li>
          </ul>
        }
      />
      <Breadcrumbs items={[{ label: "Gallery" }]} />

      <section className="site-container page-section gallery-section" aria-labelledby="gallery-title">
        <div className="section-head">
          <div>
            <span className="eyebrow">INSIDE THE ACADEMY</span>
            <h2 id="gallery-title">Learning in action</h2>
            <p>Browse moments from our courses, workshops, drills, and team sessions.</p>
          </div>
          <Link className="outline-button" href="/events">See upcoming events</Link>
        </div>
        <GalleryExplorer photos={photos} />
      </section>

      <section className="site-container cta-inline-band">
        <div>
          <h2>Have a photo from an academy session?</h2>
          <p>Send it to the academy team and we can feature it in the gallery.</p>
        </div>
        <Link className="button button-orange" href="/contact">Contact the team</Link>
      </section>
    </main>
  );
}

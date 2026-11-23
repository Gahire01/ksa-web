import type { Metadata } from "next";
import Breadcrumbs from "@/components/Breadcrumbs";
import PageHero from "@/components/PageHero";
import GalleryAdmin from "@/components/GalleryAdmin";
import GalleryAdminLogin from "@/components/GalleryAdminLogin";
import { isGalleryAdmin, isGalleryAuthConfigured } from "@/lib/gallery-auth";
import { getAdminGalleryState, isGalleryDatabaseConfigured } from "@/lib/gallery";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Gallery Admin",
  robots: { index: false, follow: false, nocache: true },
};

export default async function GalleryAdminPage() {
  const authorized = await isGalleryAdmin();
  const state = authorized
    ? await getAdminGalleryState()
    : { configured: isGalleryDatabaseConfigured(), items: [], error: undefined };

  return (
    <main>
      <PageHero
        eyebrow="GALLERY ADMIN"
        title={authorized ? "Manage academy gallery photos" : "Gallery admin"}
        intro={
          authorized
            ? "Upload, publish, and remove photos that appear in the public academy gallery."
            : "This private area is for the academy team. Sign in to publish training photos to the public gallery."
        }
        compact
      />
      <Breadcrumbs items={[{ label: "Gallery", href: "/gallery" }, { label: "Admin" }]} />

      <section className="site-container page-section admin-page">
        {authorized ? (
          <GalleryAdmin
            initialItems={state.items}
            databaseConfigured={state.configured}
            databaseError={state.error}
          />
        ) : (
          <GalleryAdminLogin configured={isGalleryAuthConfigured()} />
        )}
      </section>
    </main>
  );
}

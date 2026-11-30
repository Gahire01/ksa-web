import type { MetadataRoute } from "next";
import { getCourses, getPrograms, getResources } from "@/lib/api";
import { siteConfig } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteConfig.siteUrl.replace(/\/$/, "");
  const now = new Date();

  const staticRoutes = [
    "",
    "/courses",
    "/programs",
    "/resources",
    "/gallery",
    "/about",
    "/contact",
    "/business",
    "/partnerships",
    "/students",
    "/verify",
    "/faq",
    "/privacy",
    "/terms",
    "/login",
    "/register",
  ];

  const [courses, programs, resources] = await Promise.all([
    getCourses(),
    getPrograms(),
    getResources(),
  ]);

  const entries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: `${base}${route || "/"}`,
    lastModified: now,
    changeFrequency: route === "" ? "weekly" : "monthly",
    priority: route === "" ? 1 : route === "/courses" ? 0.9 : 0.7,
  }));

  return [
    ...entries,
    ...courses.map((course) => ({
      url: `${base}/courses/${course.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...programs.map((program) => ({
      url: `${base}/programs/${program.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...resources.map((resource) => ({
      url: `${base}/resources/${resource.slug}`,
      lastModified: new Date(`${resource.publishedAt}T00:00:00Z`),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}

import { courses, courseCategories, officialCourses } from "@/lib/data/courses";
import { programs } from "@/lib/data/programs";
import { resources } from "@/lib/data/resources";
import { faqs, instructors } from "@/lib/data/site-content";
import { seedGalleryPhotos } from "@/lib/data/gallery";
import { siteConfig } from "@/lib/site";
import type {
  Course,
  FormResult,
  GalleryPhoto,
  Program,
  ResourceArticle,
  SiteStat,
} from "@/lib/types";

/**
 * DATA ACCESS LAYER
 * -----------------
 * Every page reads through these async functions instead of importing the
 * seed arrays directly. When the backend is ready, replace the body of each
 * function with a fetch to your API (or ORM call) and keep the return types.
 * Comments marked BACKEND show the intended integration point.
 */

export async function getCourses(): Promise<Course[]> {
  // BACKEND: GET /courses
  return [...courses];
}

export async function getCourse(slug: string): Promise<Course | undefined> {
  // BACKEND: GET /courses/:slug
  return courses.find((course) => course.slug === slug);
}

export async function getCoursesBySlugs(slugs: string[]): Promise<Course[]> {
  return slugs
    .map((slug) => courses.find((course) => course.slug === slug))
    .filter((course): course is Course => Boolean(course));
}

export async function getRelatedCourses(slug: string, limit = 3): Promise<Course[]> {
  const current = courses.find((course) => course.slug === slug);
  if (!current) return [];
  const sameCategory = courses.filter((course) => course.slug !== slug && course.category === current.category);
  const others = courses.filter((course) => course.slug !== slug && course.category !== current.category);
  return [...sameCategory, ...others].slice(0, limit);
}

export async function getPrograms(): Promise<Program[]> {
  // BACKEND: GET /programs
  return [...programs];
}

export async function getProgram(slug: string): Promise<Program | undefined> {
  // BACKEND: GET /programs/:slug
  return programs.find((program) => program.slug === slug);
}

export async function getResources(limit?: number): Promise<ResourceArticle[]> {
  // BACKEND: GET /resources
  const sorted = [...resources].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  return typeof limit === "number" ? sorted.slice(0, limit) : sorted;
}

export async function getResource(slug: string): Promise<ResourceArticle | undefined> {
  // BACKEND: GET /resources/:slug
  return resources.find((resource) => resource.slug === slug);
}

export async function getRelatedResources(slug: string, limit = 3): Promise<ResourceArticle[]> {
  const current = resources.find((resource) => resource.slug === slug);
  if (!current) return [];
  const sameCategory = resources.filter((item) => item.slug !== slug && item.category === current.category);
  const others = resources.filter((item) => item.slug !== slug && item.category !== current.category);
  return [...sameCategory, ...others].slice(0, limit);
}

export async function getInstructors() {
  return [...instructors];
}

export async function getFaqs() {
  return [...faqs];
}

export async function getFaqGroups() {
  const groups = Array.from(new Set(faqs.map((item) => item.group)));
  return groups.map((group) => ({
    group,
    items: faqs.filter((item) => item.group === group),
  }));
}

export async function getSiteStats(): Promise<SiteStat[]> {
  return [
    { label: "Learners trained", value: siteConfig.learnersTrained, detail: "Individuals and teams across Rwanda" },
    { label: "Core courses", value: String(courses.length), detail: "Focused, practical safety topics" },
    { label: "Training programs", value: String(programs.length), detail: "Pathways for teams and individuals" },
  ];
}

export async function getGalleryHighlights(limit = 4): Promise<GalleryPhoto[]> {
  return seedGalleryPhotos.slice(0, limit);
}

export async function getCourseCategories() {
  return [...courseCategories];
}

export { officialCourses };

/* ------------------------------------------------------------------ */
/* Form submission stubs                                              */
/* These are called only from route handlers under app/api.           */
/* Replace the preview response with the real service when ready.     */
/* ------------------------------------------------------------------ */

export const FORM_PREVIEW_NOTICE =
  "This preview is validated locally. Delivery and storage will be enabled when the backend is connected.";

export interface ContactMessageInput {
  name: string;
  email: string;
  phone?: string;
  topic: string;
  message: string;
}

export async function submitContactMessage(input: ContactMessageInput): Promise<FormResult> {
  // BACKEND: POST to the contact service / CRM and send a confirmation email.
  // Example: await fetch(`${process.env.API_BASE_URL}/contact`, { method: "POST", ... })
  console.info("[contact] message validated", {
    name: input.name,
    email: input.email,
    topic: input.topic,
    length: input.message.length,
  });
  return {
    ok: true,
    message: `Thanks, ${input.name.split(" ")[0] || "there"}. Your message has been validated. The academy team can reply at ${input.email} once message delivery is connected. For an immediate response, email ${siteConfig.email}.`,
  };
}

export async function subscribeToUpdates(email: string): Promise<FormResult> {
  // BACKEND: POST to the newsletter service.
  console.info("[newsletter] subscriber validated", { email });
  return {
    ok: true,
    message: "You are on the preview list. Subscriber storage will be enabled when the backend is connected.",
  };
}

export async function verifyCertificate(certificateId: string, lastName: string): Promise<FormResult> {
  // BACKEND: GET /certificates/verify?id=...&lastName=...
  console.info("[verify] certificate lookup requested", { certificateId, lastName });
  return {
    ok: false,
    message:
      "Certificate verification is not connected yet. Please contact the academy with the certificate ID and learner name so the team can confirm it manually.",
  };
}

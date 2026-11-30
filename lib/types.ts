export type CourseLevel = "Beginner" | "Intermediate" | "Advanced" | "All levels";

export interface Course {
  slug: string;
  title: string;
  category: string;
  summary: string;
  description: string;
  duration: string;
  level: CourseLevel;
  delivery: string;
  image: string;
  modules: string[];
  outcomes: string[];
  audience: string[];
  certificate: string;
  featured?: boolean;
  popular?: boolean;
  recommended?: boolean;
}

export interface Program {
  slug: string;
  title: string;
  category: string;
  summary: string;
  description: string;
  duration: string;
  image: string;
  courseSlugs: string[];
  outcomes: string[];
  audience: string;
}

export interface ArticleSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface ResourceArticle {
  slug: string;
  title: string;
  category: string;
  summary: string;
  image: string;
  readingTime: string;
  publishedAt: string;
  author: string;
  featured?: boolean;
  sections: ArticleSection[];
}

export interface Instructor {
  name: string;
  role: string;
  focus: string;
  bio: string;
  initials: string;
}

export interface FaqItem {
  question: string;
  answer: string;
  group: string;
}

export interface SiteStat {
  label: string;
  value: string;
  detail: string;
}

export interface TestimonialItem {
  id: string;
  name: string;
  role: string;
  rating: number;
  message: string;
  avatarUrl: string | null;
  createdAt: string;
}

export interface GalleryPhoto {
  id: string;
  title: string;
  caption: string;
  category: string;
  altText: string;
  imageUrl: string;
  source: "academy" | "upload";
}

export interface GalleryAdminItem extends GalleryPhoto {
  published: boolean;
  createdAt: string;
}

export interface FormResult {
  ok: boolean;
  message: string;
}

export interface GalleryFormResult extends FormResult {
  item?: GalleryAdminItem;
}

import { courses } from "@/lib/data/courses";

export const siteConfig = {
  name: "Kigali Safety Academy",
  shortName: "KSA",
  tagline: "Empowering safe workplaces",
  description:
    "Practical occupational safety, first aid, fire safety, and rigging training for individuals and organizations in Rwanda.",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "https://kigalisafetyacademy.com",
  email: "kigalisafetyacademy@gmail.com",
  phoneNumbers: [
    { number: "+250 794 420 003", href: "+250794420003" },
    { number: "+250 783 038 052", href: "+250783038052" },
  ],
  address: "1 KN 78 Street, Norrsken House, Kigali, Rwanda",
  founder: "Niyoniringiye Fredson",
  hours: "Monday–Friday, 08:00–17:00 CAT",
  founded: "2020",
  learnersTrained: "500+",
  socials: [
    { label: "Facebook", href: "https://www.facebook.com/p/Kigali-Safety-Academy-100066390016593/" },
    { label: "LinkedIn", href: "https://rw.linkedin.com/in/kigali-safety-academy-353697367" },
    { label: "TikTok", href: "https://www.tiktok.com/@fred_208582" },
    { label: "YouTube", href: "https://www.youtube.com/@kigalisafetyacademy" },
    { label: "Instagram", href: "https://www.instagram.com/kigalisafetyacademy/" },
  ],
} as const;

export interface NavLink {
  label: string;
  href: string;
}

export interface NavGroup {
  title: string;
  links: NavLink[];
}

export interface NavItem {
  label: string;
  href: string;
  icon?: "home";
  groups?: NavGroup[];
}

export const navigation: NavItem[] = [
  { label: "Home", href: "/", icon: "home" },
  {
    label: "Training",
    href: "/courses",
    groups: [
      {
        title: "Explore training",
        links: [
          { label: "Course catalog", href: "/courses" },
          { label: "Training programs", href: "/programs" },
          { label: "Learning approach", href: "/about#approach" },
          { label: "Training for organizations", href: "/business" },
        ],
      },
      {
        title: "Core courses",
        links: courses.map((course) => ({ label: course.title, href: `/courses/${course.slug}` })),
      },
    ],
  },
  {
    label: "Resources",
    href: "/resources",
    groups: [
      {
        title: "Safety library",
        links: [
          { label: "Safety spotlight", href: "/resources" },
          { label: "Workplace topics", href: "/resources" },
        ],
      },
      {
        title: "Student tools",
        links: [
          { label: "Student hub", href: "/students" },
          { label: "Verify a certificate", href: "/verify" },
          { label: "Frequently asked questions", href: "/faq" },
        ],
      },
    ],
  },
  {
    label: "About",
    href: "/about",
    groups: [
      {
        title: "Kigali Safety Academy",
        links: [
          { label: "Our History", href: "/about#history" },
          { label: "About us", href: "/about" },
          { label: "Our approach", href: "/about#approach" },
          { label: "Our instructors", href: "/about#instructors" },
          { label: "Academy gallery", href: "/gallery" },
          { label: "Learning partnerships", href: "/partnerships" },
        ],
      },
      {
        title: "Connect",
        links: [
          { label: "Contact us", href: "/contact" },
          { label: "Privacy information", href: "/privacy" },
          { label: "Terms of use", href: "/terms" },
        ],
      },
    ],
  },
  { label: "Verify certificate", href: "/verify" },
  { label: "Contact", href: "/contact" },
];

export const footerGroups: NavGroup[] = [
  {
    title: "Training",
    links: [
      { label: "Course catalog", href: "/courses" },
      { label: "Training programs", href: "/programs" },
      { label: "For organizations", href: "/business" },
      { label: "Learning approach", href: "/about#approach" },
    ],
  },
  {
    title: "Students",
    links: [
      { label: "Student hub", href: "/students" },
      { label: "Sign in", href: "/login" },
      { label: "Create an account", href: "/register" },
      { label: "Verify a certificate", href: "/verify" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Safety resources", href: "/resources" },
      { label: "FAQ", href: "/faq" },
    ],
  },
  {
    title: "About",
    links: [
      { label: "Our History", href: "/about#history" },
      { label: "About us", href: "/about" },
      { label: "Instructors", href: "/about#instructors" },
      { label: "Academy gallery", href: "/gallery" },
      { label: "Partnerships", href: "/partnerships" },
      { label: "Contact", href: "/contact" },
    ],
  },
];

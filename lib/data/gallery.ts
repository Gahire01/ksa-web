import type { GalleryPhoto } from "@/lib/types";

/**
 * Curated academy images shown alongside photos uploaded through the gallery
 * admin. Keep the admin uploads in the database; these images stay in the app.
 */
export const seedGalleryPhotos: GalleryPhoto[] = [
  {
    id: "academy-first-aid-practice",
    title: "Hands-on first aid practice",
    caption: "Learners practise CPR, bleeding control, and casualty care in small guided groups.",
    category: "First aid",
    altText: "First aid training equipment and manikins arranged for a practical session.",
    imageUrl: "/assets/index-slider-11.jpg",
    source: "academy",
  },
  {
    id: "academy-fire-safety",
    title: "Fire safety drill",
    caption: "Evacuation roles, extinguisher selection, and supervised practical drills.",
    category: "Fire safety",
    altText: "Fire safety training equipment used during a practical drill.",
    imageUrl: "/assets/index-slider-2.jpg",
    source: "academy",
  },
  {
    id: "academy-rigging-workshop",
    title: "Lifting and rigging workshop",
    caption: "Gear inspection, sling angles, lift planning, and clear hand signals.",
    category: "Rigging",
    altText: "Lifting and rigging equipment prepared for a training workshop.",
    imageUrl: "/assets/index-slider-9.jpg",
    source: "academy",
  },
  {
    id: "academy-construction-briefing",
    title: "Construction safety briefing",
    caption: "Practical risk control and site safety conversations for construction teams.",
    category: "Construction",
    altText: "Construction workers at a site safety briefing.",
    imageUrl: "/assets/index-slider-7.jpg",
    source: "academy",
  },
  {
    id: "academy-workplace-session",
    title: "Workplace safety session",
    caption: "Building shared awareness of everyday hazards and practical controls.",
    category: "Workplace safety",
    altText: "Safety training session with participants at workstations.",
    imageUrl: "/assets/index-slider-1.jpg",
    source: "academy",
  },
  {
    id: "academy-heat-awareness",
    title: "Heat stress awareness",
    caption: "Recognising early warning signs and planning safer work in hot conditions.",
    category: "Workplace safety",
    altText: "Outdoor workers during a heat stress awareness session.",
    imageUrl: "/assets/index-slider-10.jpg",
    source: "academy",
  },
];

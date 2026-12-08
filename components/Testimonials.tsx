"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
} from "react";
import { createPortal } from "react-dom";
import type { TestimonialItem } from "@/lib/types";

const STORAGE_KEY = "ksa-learner-stories-v1";
const AUTOPLAY_MS = 8000;
const MAX_MESSAGE_LENGTH = 600;
const MAX_SOURCE_IMAGE_BYTES = 12 * 1024 * 1024;
const RATING_LABELS = ["", "Needs work", "Fair", "Good", "Great", "Excellent"];

const seedTestimonials: TestimonialItem[] = [
  {
    id: "seed-eric",
    name: "Eric M.",
    role: "Site Supervisor",
    rating: 5,
    message:
      "The practical field visits made all the difference. I now walk onto my site knowing exactly what to check, how to correct unsafe acts, and how to keep my crew focused on prevention.",
    avatarUrl: "/testimonials/daniel.jpg",
    createdAt: "",
  },
  {
    id: "seed-alice",
    name: "Alice K.",
    role: "OSH Student",
    rating: 5,
    message:
      "The Sunday classroom sessions were perfect for my schedule. The trainers explained every topic with real examples, and I finally feel ready to take on safety responsibilities at work.",
    avatarUrl: "/testimonials/amara.jpg",
    createdAt: "",
  },
  {
    id: "seed-jean",
    name: "Jean P.",
    role: "Safety Officer",
    rating: 5,
    message:
      "Professional instructors and very hands-on training. The First Aid course was excellent, and the scenario practice gave our team the confidence to respond calmly in an emergency.",
    avatarUrl: "/testimonials/kevin.jpg",
    createdAt: "",
  },
  {
    id: "seed-josiane",
    name: "Josiane U.",
    role: "HSE Coordinator",
    rating: 5,
    message:
      "We sent our site team to the construction safety programme and the change was immediate. Toolbox talks are sharper, hazards are reported earlier, and everyone understands the why behind the rules.",
    avatarUrl: "/testimonials/claudine.jpg",
    createdAt: "",
  },
  {
    id: "seed-emmanuel",
    name: "Emmanuel N.",
    role: "Construction Foreman",
    rating: 5,
    message:
      "The rigging and lifting sessions were practical, patient, and clear. I left with checks I can apply on site the same day, and my crew now treats every lift as a planned operation.",
    avatarUrl: "/testimonials/samuel.jpg",
    createdAt: "",
  },
  {
    id: "seed-diane",
    name: "Diane M.",
    role: "First Aid Learner",
    rating: 5,
    message:
      "Learning CPR and emergency response in a supportive, hands-on environment made all the difference. I would recommend Kigali Safety Academy to anyone who wants to be ready to help.",
    avatarUrl: "/testimonials/grace.jpg",
    createdAt: "",
  },
];

type TestimonialsResponse = {
  ok: boolean;
  message?: string;
  testimonials?: TestimonialItem[];
  testimonial?: TestimonialItem;
};

function getInitials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "KSA"
  );
}

function readStoredTestimonials(): TestimonialItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((entry): entry is TestimonialItem => {
        if (!entry || typeof entry !== "object") return false;
        const item = entry as Record<string, unknown>;
        return (
          typeof item.id === "string" &&
          typeof item.name === "string" &&
          typeof item.role === "string" &&
          typeof item.message === "string" &&
          typeof item.rating === "number" &&
          (item.avatarUrl === null || typeof item.avatarUrl === "string") &&
          typeof item.createdAt === "string"
        );
      })
      .slice(0, 12);
  } catch {
    return [];
  }
}

function persistLocalTestimonials(items: TestimonialItem[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, 12)));
  } catch {
    return;
  }
}

function normalizeTestimonial(item: TestimonialItem): TestimonialItem {
  return {
    id: item.id,
    name: item.name,
    role: item.role || "Learner",
    rating: Math.min(5, Math.max(1, Math.round(item.rating))),
    message: item.message,
    avatarUrl: item.avatarUrl || null,
    createdAt: item.createdAt || new Date().toISOString(),
  };
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("That photo could not be read."));
    reader.readAsDataURL(file);
  });
}

function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("That photo could not be read."));
    image.src = source;
  });
}

async function prepareAvatar(file: File): Promise<{ preview: string; file: File }> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Choose a JPEG, PNG, or WebP image.");
  }
  if (file.size > MAX_SOURCE_IMAGE_BYTES) {
    throw new Error("Choose an image smaller than 12 MB.");
  }

  const dataUrl = await readFileAsDataUrl(file);
  const image = await loadImage(dataUrl);
  const side = Math.min(image.naturalWidth, image.naturalHeight);
  if (!side) throw new Error("That photo could not be read.");

  const outputSize = 320;
  const canvas = document.createElement("canvas");
  canvas.width = outputSize;
  canvas.height = outputSize;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Your browser could not process that photo.");

  const sourceX = (image.naturalWidth - side) / 2;
  const sourceY = (image.naturalHeight - side) / 2;
  context.drawImage(image, sourceX, sourceY, side, side, 0, 0, outputSize, outputSize);

  const preview = canvas.toDataURL("image/jpeg", 0.86);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.86));
  if (!blob) throw new Error("Your browser could not process that photo.");

  const baseName = file.name.replace(/\.[^.]+$/, "") || "learner";
  return {
    preview,
    file: new File([blob], `${baseName}-avatar.jpg`, { type: "image/jpeg" }),
  };
}

function StoryAvatar({
  item,
  className,
}: {
  item: Pick<TestimonialItem, "name" | "avatarUrl">;
  className: string;
}) {
  if (item.avatarUrl) {
    return <img alt="" className={`${className} object-cover`} height={160} src={item.avatarUrl} width={160} />;
  }

  return (
    <span
      aria-hidden="true"
      className={`${className} grid place-items-center bg-[#0e305e] text-sm font-extrabold text-white`}
    >
      {getInitials(item.name)}
    </span>
  );
}

function Stars({
  rating,
  className = "",
  starClassName = "h-4 w-4",
}: {
  rating: number;
  className?: string;
  starClassName?: string;
}) {
  return (
    <span
      aria-label={`${rating} out of 5 stars`}
      className={`inline-flex items-center gap-0.5 ${className}`}
      role="img"
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <svg
          aria-hidden="true"
          className={starClassName}
          fill={star <= rating ? "currentColor" : "none"}
          key={star}
          stroke="currentColor"
          strokeWidth="1.4"
          viewBox="0 0 20 20"
        >
          <path
            d="M10 1.8l2.47 5.01 5.53.8-4 3.9.94 5.5L10 14.42l-4.94 2.6.94-5.5-4-3.9 5.53-.8L10 1.8Z"
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </span>
  );
}

export default function Testimonials() {
  const [savedTestimonials, setSavedTestimonials] = useState<TestimonialItem[]>([]);
  const [localTestimonials, setLocalTestimonials] = useState<TestimonialItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [submitted, setSubmitted] = useState<TestimonialItem | null>(null);
  const [submittedNote, setSubmittedNote] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [imageBusy, setImageBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const testimonials = useMemo(() => {
    const seen = new Set<string>();
    return [...localTestimonials, ...savedTestimonials, ...seedTestimonials].filter((item) => {
      if (!item.id || seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  }, [localTestimonials, savedTestimonials]);

  const averageRating = useMemo(() => {
    if (!testimonials.length) return "5.0";
    const total = testimonials.reduce((sum, item) => sum + item.rating, 0);
    return (total / testimonials.length).toFixed(1);
  }, [testimonials]);

  const currentIndex = testimonials.length ? activeIndex % testimonials.length : 0;
  const currentTestimonial = testimonials[currentIndex] ?? seedTestimonials[0];
  const displayRating = hoveredRating || rating;

  useEffect(() => {
    setLocalTestimonials(readStoredTestimonials());
  }, []);

  useEffect(() => {
    let active = true;

    async function loadTestimonials() {
      try {
        const response = await fetch("/api/testimonials", { cache: "no-store" });
        const result = (await response.json()) as TestimonialsResponse;
        if (!response.ok || !result.testimonials) return;
        if (active) {
          setSavedTestimonials(result.testimonials.map(normalizeTestimonial));
          setActiveIndex(0);
        }
      } catch {
        return;
      }
    }

    void loadTestimonials();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isFormOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSubmitting) {
        setIsFormOpen(false);
        setSubmitted(null);
        setSubmittedNote("");
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isFormOpen, isSubmitting]);

  useEffect(() => {
    if (!isFormOpen || submitted) return;
    if (!window.matchMedia("(min-width: 768px) and (hover: hover) and (pointer: fine)").matches) return;
    const input = document.getElementById("ksa-story-name") as HTMLInputElement | null;
    input?.focus();
  }, [isFormOpen, submitted]);

  useEffect(() => {
    if (isPaused || isFormOpen || !isInView || testimonials.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % testimonials.length);
    }, AUTOPLAY_MS);

    return () => window.clearInterval(timer);
  }, [isInView, isPaused, isFormOpen, testimonials.length]);

  function goPrevious() {
    setActiveIndex((current) => (current - 1 + testimonials.length) % testimonials.length);
  }

  function goNext() {
    setActiveIndex((current) => (current + 1) % testimonials.length);
  }

  function openForm() {
    setIsFormOpen(true);
    setSubmitted(null);
    setSubmittedNote("");
    setFormError("");
    setName("");
    setMessage("");
    setRating(0);
    setHoveredRating(0);
    setAvatarPreview("");
    setAvatarFile(null);
    setImageBusy(false);
  }

  function closeForm() {
    if (isSubmitting) return;
    setIsFormOpen(false);
    setSubmitted(null);
    setSubmittedNote("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function shareAnother() {
    setSubmitted(null);
    setSubmittedNote("");
    setFormError("");
    setName("");
    setMessage("");
    setRating(0);
    setHoveredRating(0);
    setAvatarPreview("");
    setAvatarFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleAvatarFile(file: File | undefined) {
    if (!file) return;
    setFormError("");
    setImageBusy(true);
    try {
      const prepared = await prepareAvatar(file);
      setAvatarPreview(prepared.preview);
      setAvatarFile(prepared.file);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "That photo could not be processed.");
    } finally {
      setImageBusy(false);
    }
  }

  function handleAvatarDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (imageBusy || isSubmitting) return;
    void handleAvatarFile(event.dataTransfer.files?.[0]);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanName = name.trim().replace(/\s+/g, " ");
    const cleanMessage = message.trim();

    if (rating < 1 || rating > 5) {
      setFormError("Choose a star rating first.");
      return;
    }
    if (cleanName.length < 2) {
      setFormError("Enter your name so we know who to thank.");
      return;
    }
    if (cleanMessage.length < 10) {
      setFormError("Write at least 10 characters about your experience.");
      return;
    }
    if (cleanMessage.length > MAX_MESSAGE_LENGTH) {
      setFormError("Please keep your story under 600 characters.");
      return;
    }

    setIsSubmitting(true);
    setFormError("");

    try {
      const data = new FormData();
      data.set("name", cleanName);
      data.set("message", cleanMessage);
      data.set("rating", String(rating));
      if (avatarFile) data.set("avatar", avatarFile);

      const response = await fetch("/api/testimonials", { method: "POST", body: data });
      let result: TestimonialsResponse | null = null;
      try {
        result = (await response.json()) as TestimonialsResponse;
      } catch {
        result = null;
      }

      if (response.ok && result?.testimonial) {
        const saved = normalizeTestimonial(result.testimonial);
        setSavedTestimonials((current) => [saved, ...current.filter((item) => item.id !== saved.id)]);
        setActiveIndex(0);
        setSubmitted(saved);
        setSubmittedNote("");
        return;
      }

      if (response.status === 503 || /not configured/i.test(result?.message ?? "")) {
        const fallback: TestimonialItem = {
          id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: cleanName,
          role: "Learner",
          rating,
          message: cleanMessage,
          avatarUrl: avatarPreview || null,
          createdAt: new Date().toISOString(),
        };
        const nextLocal = [fallback, ...localTestimonials.filter((item) => item.id !== fallback.id)].slice(0, 12);
        setLocalTestimonials(nextLocal);
        persistLocalTestimonials(nextLocal);
        setActiveIndex(0);
        setSubmitted(fallback);
        setSubmittedNote(
          "Saved on this device. Your story will join the live learner wall once the review database is connected.",
        );
        return;
      }

      setFormError(result?.message || "Your testimonial could not be saved. Please try again.");
    } catch {
      setFormError("We could not reach the server. Check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section
      aria-labelledby="home-testimonials-title"
      className="ksa-stories relative isolate overflow-hidden bg-[#0e305e] py-16 text-white normal-case sm:py-20 lg:py-24"
      id="learner-stories"
      onBlurCapture={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      ref={sectionRef}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-[#a01a33]" />

      <div className="site-container relative">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,0.72fr)_minmax(0,1.28fr)] lg:items-center lg:gap-14">
          <header className="max-w-[430px]">
            <p className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.28em] text-white/70">
              <span aria-hidden="true" className="h-px w-8 bg-[#a01a33]" />
              Learner stories
            </p>
            <h2
              className="mt-5 text-[clamp(2.15rem,4.3vw,3.45rem)] font-extrabold leading-[1.02] tracking-[-0.04em] text-white"
              id="home-testimonials-title"
            >
              Safety training,
              <br />
              <span className="relative inline-block text-white">
                in their words.
                <span aria-hidden="true" className="absolute inset-x-0 -bottom-1 h-1 bg-[#a01a33]" />
              </span>
            </h2>
            <p className="mt-5 text-sm leading-7 text-white/70 sm:text-[15px]">
              Short, honest notes from learners who trained with us and put it to work.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-2.5 text-xs text-white/60">
              <span className="inline-flex items-center gap-1.5 font-bold text-white">
                <svg
                  aria-hidden="true"
                  className="h-4 w-4"
                  fill="currentColor"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  viewBox="0 0 20 20"
                >
                  <path
                    d="M10 1.8l2.47 5.01 5.53.8-4 3.9.94 5.5L10 14.42l-4.94 2.6.94-5.5-4-3.9 5.53-.8L10 1.8Z"
                    strokeLinejoin="round"
                  />
                </svg>
                {averageRating} / 5
              </span>
              <span aria-hidden="true" className="h-3 w-px bg-white/15" />
              <span>Learner rating across Rwanda</span>
            </div>
            <button
              className="group mt-8 inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-full bg-[#a01a33] px-6 text-sm font-extrabold text-white shadow-[0_14px_34px_rgba(160,26,51,0.3)] transition hover:-translate-y-0.5 hover:bg-[#86172c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:w-auto"
              onClick={openForm}
              type="button"
            >
              Share your story
              <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">
                →
              </span>
            </button>
          </header>

          <div className="min-w-0">
            <article
              className="ksa-story-swap relative overflow-hidden rounded-[26px] border border-[#e5e7eb] bg-white p-6 text-[#0e305e] shadow-[0_30px_90px_rgba(0,0,0,0.28)] sm:p-9"
              key={currentTestimonial.id}
            >
              <div className="relative">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Stars
                    className="text-[#a01a33]"
                    rating={currentTestimonial.rating}
                    starClassName="h-4 w-4"
                  />
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#a01a33]">
                    <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#a01a33]" />
                    KSA learner
                  </span>
                </div>

                <blockquote className="mt-6 text-[clamp(1.1rem,1.75vw,1.45rem)] font-medium leading-[1.7] text-[#0e305e] [overflow-wrap:anywhere] sm:mt-7">
                  “{currentTestimonial.message}”
                </blockquote>

                <div className="mt-7 flex items-center gap-3 border-t border-[#e5e7eb] pt-5 sm:mt-8">
                  <span className="h-12 w-12 shrink-0 overflow-hidden rounded-full ring-2 ring-[#e5e7eb]">
                    <StoryAvatar className="h-12 w-12 rounded-full" item={currentTestimonial} />
                  </span>
                  <div className="min-w-0">
                    <strong className="block truncate text-[15px] text-[#0e305e]">{currentTestimonial.name}</strong>
                    <p className="mt-0.5 truncate text-[11px] font-semibold uppercase tracking-[0.13em] text-[#0e305e]/60">
                      {currentTestimonial.role}
                    </p>
                  </div>
                </div>
              </div>
            </article>

            <div className="mt-5 flex items-center justify-between gap-4">
              <div aria-label="Choose a learner story" className="flex -space-x-2" role="group">
                {testimonials.slice(0, 6).map((item, index) => (
                  <button
                    aria-label={`Show story by ${item.name}`}
                    aria-pressed={item.id === currentTestimonial.id}
                    className={`relative h-10 w-10 overflow-hidden rounded-full ring-2 transition ${
                      item.id === currentTestimonial.id
                        ? "z-10 scale-110 ring-[#a01a33]"
                        : "ring-white/20 opacity-70 hover:opacity-100"
                    }`}
                    key={item.id}
                    onClick={() => setActiveIndex(index)}
                    type="button"
                  >
                    <StoryAvatar className="h-10 w-10 rounded-full" item={item} />
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <span className="mr-1 text-[11px] font-semibold tabular-nums text-white/60">
                  {currentIndex + 1} / {testimonials.length}
                </span>
                <button
                  aria-label="Previous learner story"
                  className="grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-white/[0.05] text-white transition hover:border-white/40 hover:bg-white/10"
                  onClick={goPrevious}
                  type="button"
                >
                  <svg
                    aria-hidden="true"
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                  >
                    <path d="m15 18-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                <button
                  aria-label="Next learner story"
                  className="grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-white/[0.05] text-white transition hover:border-white/40 hover:bg-white/10"
                  onClick={goNext}
                  type="button"
                >
                  <svg
                    aria-hidden="true"
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                  >
                    <path d="m9 18 6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {isFormOpen
        ? createPortal(
            <div
              className="ksa-story-backdrop fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-[#0e305e]/85 p-3 normal-case backdrop-blur-sm sm:p-5"
              onMouseDown={(event) => {
                if (event.target === event.currentTarget && !isSubmitting) closeForm();
              }}
            >
              <div
                aria-labelledby="ksa-story-modal-title"
                aria-modal="true"
                className="ksa-story-modal relative my-auto w-[min(580px,100%)] overflow-hidden rounded-[24px] bg-[#ffffff] text-[#0e305e] shadow-[0_40px_120px_rgba(0,0,0,0.5)]"
                role="dialog"
              >
                <div aria-hidden="true" className="h-1.5 bg-[#a01a33]" />
                <button
                  aria-label="Close testimonial form"
                  className="absolute right-3 top-4 z-10 grid h-9 w-9 place-items-center rounded-full bg-white text-[#0e305e] shadow-sm transition hover:bg-[#0e305e] hover:text-white disabled:opacity-50"
                  disabled={isSubmitting}
                  onClick={closeForm}
                  type="button"
                >
                  <svg
                    aria-hidden="true"
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                  >
                    <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
                  </svg>
                </button>

                {submitted ? (
                  <div className="relative overflow-hidden p-7 text-center sm:p-10">
                    <span className="relative mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#eef1f6] text-[#0e305e] ring-1 ring-[#0e305e]/15">
                      <svg
                        aria-hidden="true"
                        className="h-7 w-7"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        viewBox="0 0 24 24"
                      >
                        <path d="m5 13 4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                    <p className="relative mt-5 text-[10px] font-bold uppercase tracking-[0.24em] text-[#a01a33]">
                      Story received
                    </p>
                    <h2
                      className="relative mt-2 text-2xl font-extrabold tracking-[-0.02em] text-[#0e305e] sm:text-3xl"
                      id="ksa-story-modal-title"
                    >
                      Thank you, {submitted.name.split(" ")[0]}!
                    </h2>
                    <p className="relative mx-auto mt-3 max-w-[420px] text-sm leading-6 text-[#66738a]">
                      {submittedNote || "Your experience is now part of the Kigali Safety Academy learner wall."}
                    </p>
                    <div className="relative mt-7 flex flex-col justify-center gap-2.5 sm:flex-row">
                      <button
                        className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#a01a33] px-5 text-xs font-extrabold text-white transition hover:bg-[#86172c]"
                        onClick={closeForm}
                        type="button"
                      >
                        Back to stories
                      </button>
                      <button
                        className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#e5e7eb] bg-white px-5 text-xs font-bold text-[#0e305e] transition hover:border-[#0e305e]"
                        onClick={shareAnother}
                        type="button"
                      >
                        Share another
                      </button>
                    </div>
                  </div>
                ) : (
                  <form className="p-5 sm:p-8" onSubmit={handleSubmit}>
                    <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.24em] text-[#a01a33]">
                      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#a01a33]" />
                      Your experience matters
                    </p>
                    <h2
                      className="mt-3 text-2xl font-extrabold tracking-[-0.02em] text-[#0e305e] sm:text-3xl"
                      id="ksa-story-modal-title"
                    >
                      Share your story
                    </h2>
                    <p className="mt-2 text-sm leading-6 text-[#66738a]">
                      A few honest words help the next learner choose with confidence.
                    </p>

                    <div className="mt-6 grid gap-5">
                      <div
                        aria-busy={imageBusy}
                        className="flex items-center gap-3 rounded-2xl border border-[#e5e7eb] bg-white p-3.5"
                        onDragOver={(event) => event.preventDefault()}
                        onDrop={handleAvatarDrop}
                      >
                        <span className="relative grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-full bg-[#eef1f6]">
                          {avatarPreview ? (
                            <img
                              alt="Your profile preview"
                              className="h-14 w-14 object-cover"
                              height={56}
                              src={avatarPreview}
                              width={56}
                            />
                          ) : (
                            <svg
                              aria-hidden="true"
                              className="h-5 w-5 text-[#7f8da0]"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.6"
                              viewBox="0 0 24 24"
                            >
                              <path
                                d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1L9 4h6l1.5 2h1A2.5 2.5 0 0 1 20 8.5v9A2.5 2.5 0 0 1 17.5 20h-11A2.5 2.5 0 0 1 4 17.5v-9Z"
                                strokeLinejoin="round"
                              />
                              <circle cx="12" cy="13" r="3.5" />
                            </svg>
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-[#0e305e]">
                            Add a photo <span className="font-normal text-[#8a93a3]">(optional)</span>
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-3">
                            <button
                              className="rounded-full bg-[#0e305e] px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-[#092446] disabled:opacity-50"
                              disabled={imageBusy || isSubmitting}
                              onClick={() => fileInputRef.current?.click()}
                              type="button"
                            >
                              {imageBusy ? "Processing..." : avatarPreview ? "Change photo" : "Choose photo"}
                            </button>
                            {avatarPreview ? (
                              <button
                                className="text-[11px] font-bold text-[#a01a33] hover:underline"
                                disabled={imageBusy || isSubmitting}
                                onClick={() => {
                                  setAvatarPreview("");
                                  setAvatarFile(null);
                                }}
                                type="button"
                              >
                                Remove
                              </button>
                            ) : (
                              <span className="text-[10px] text-[#9a9389]">JPG, PNG or WebP</span>
                            )}
                          </div>
                        </div>
                        <input
                          accept="image/jpeg,image/png,image/webp"
                          aria-label="Profile photo"
                          className="sr-only"
                          id="ksa-story-avatar"
                          onChange={(event) => {
                            const file = event.currentTarget.files?.[0];
                            event.currentTarget.value = "";
                            void handleAvatarFile(file);
                          }}
                          ref={fileInputRef}
                          type="file"
                        />
                      </div>

                      <label className="block" htmlFor="ksa-story-name">
                        <span className="text-xs font-bold text-[#0e305e]">Your name</span>
                        <input
                          autoComplete="name"
                          className="mt-1.5 w-full rounded-xl border border-[#e2e5eb] bg-white px-4 py-3 text-sm text-[#0e305e] outline-none transition placeholder:text-[#a4aab6] focus:border-[#0e305e] focus:ring-4 focus:ring-[#0e305e]/10"
                          id="ksa-story-name"
                          maxLength={80}
                          minLength={2}
                          onChange={(event) => {
                            setName(event.currentTarget.value);
                            setFormError("");
                          }}
                          placeholder="e.g. Eric M."
                          required
                          type="text"
                          value={name}
                        />
                      </label>

                      <fieldset>
                        <legend className="text-xs font-bold text-[#0e305e]">Your rating</legend>
                        <div className="mt-2 flex items-center gap-3">
                          <div className="flex items-center gap-1" onMouseLeave={() => setHoveredRating(0)}>
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                aria-label={`${star} star${star === 1 ? "" : "s"}`}
                                aria-pressed={rating === star}
                                className="rounded-full p-1 transition hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a01a33]"
                                key={star}
                                onClick={() => {
                                  setRating(star);
                                  setFormError("");
                                }}
                                onBlur={() => setHoveredRating(0)}
                                onFocus={() => setHoveredRating(star)}
                                onMouseEnter={() => setHoveredRating(star)}
                                type="button"
                              >
                                <svg
                                  aria-hidden="true"
                                  className={`h-7 w-7 ${
                                    star <= displayRating ? "text-[#a01a33]" : "text-[#d7dbe2]"
                                  }`}
                                  fill={star <= displayRating ? "currentColor" : "none"}
                                  stroke="currentColor"
                                  strokeWidth="1.4"
                                  viewBox="0 0 20 20"
                                >
                                  <path
                                    d="M10 1.8l2.47 5.01 5.53.8-4 3.9.94 5.5L10 14.42l-4.94 2.6.94-5.5-4-3.9 5.53-.8L10 1.8Z"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                              </button>
                            ))}
                          </div>
                          <span className="text-xs font-bold text-[#a01a33]">{RATING_LABELS[displayRating]}</span>
                        </div>
                      </fieldset>

                      <label className="block" htmlFor="ksa-story-message">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="text-xs font-bold text-[#0e305e]">Your story</span>
                          <span className="text-[10px] text-[#9a9389]">
                            {message.length}/{MAX_MESSAGE_LENGTH}
                          </span>
                        </span>
                        <textarea
                          className="mt-1.5 w-full resize-y rounded-xl border border-[#e2e5eb] bg-white px-4 py-3 text-sm leading-6 text-[#0e305e] outline-none transition placeholder:text-[#a4aab6] focus:border-[#0e305e] focus:ring-4 focus:ring-[#0e305e]/10"
                          id="ksa-story-message"
                          maxLength={MAX_MESSAGE_LENGTH}
                          minLength={10}
                          onChange={(event) => {
                            setMessage(event.currentTarget.value);
                            setFormError("");
                          }}
                          placeholder="What changed for you after training?"
                          required
                          rows={4}
                          value={message}
                        />
                      </label>

                      {formError ? (
                        <p
                          className="rounded-xl border border-[#e5b8c0] bg-[#fdf1f3] px-3.5 py-2.5 text-xs font-semibold leading-5 text-[#a01a33]"
                          role="alert"
                        >
                          {formError}
                        </p>
                      ) : null}

                      <button
                        className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-full bg-[#a01a33] px-6 text-sm font-extrabold text-white shadow-[0_12px_30px_rgba(160,26,51,0.3)] transition hover:bg-[#86172c] disabled:cursor-wait disabled:opacity-70"
                        disabled={isSubmitting || imageBusy}
                        type="submit"
                      >
                        {isSubmitting ? (
                          <>
                            <span aria-hidden="true" className="ksa-story-spinner" />
                            Publishing...
                          </>
                        ) : (
                          <>
                            Publish my story
                            <span aria-hidden="true">→</span>
                          </>
                        )}
                      </button>
                      <p className="text-center text-[10px] leading-4 text-[#9a9389]">
                        Your name and photo will be published with your review.
                      </p>
                    </div>
                  </form>
                )}
              </div>
            </div>,
            document.body,
          )
        : null}
    </section>
  );
}

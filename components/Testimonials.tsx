"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { TestimonialItem } from "@/lib/types";

const initialTestimonials: TestimonialItem[] = [
  {
    id: "seed-eric",
    message: "The practical field visits made all the difference. I feel confident managing safety on my site now.",
    name: "Eric M.",
    role: "Site Supervisor",
    rating: 5,
    avatarUrl: null,
    createdAt: "",
  },
  {
    id: "seed-alice",
    message: "The Sunday classroom sessions were perfect for my schedule. Highly recommend Kigali Safety Academy!",
    name: "Alice K.",
    role: "OSH Student",
    rating: 5,
    avatarUrl: null,
    createdAt: "",
  },
  {
    id: "seed-jean",
    message: "Professional instructors and very hands-on training. The First Aid course was excellent.",
    name: "Jean P.",
    role: "Safety Officer",
    rating: 5,
    avatarUrl: null,
    createdAt: "",
  },
];

type TestimonialsResponse = {
  ok: boolean;
  message?: string;
  testimonials?: TestimonialItem[];
  testimonial?: TestimonialItem;
};

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export default function Testimonials() {
  const [testimonials, setTestimonials] = useState(initialTestimonials);
  const [activeIndex, setActiveIndex] = useState(0);
  const [newestId, setNewestId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [formError, setFormError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [submitMessage, setSubmitMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadTestimonials() {
      try {
        const response = await fetch("/api/testimonials", { cache: "no-store" });
        const result = await response.json() as TestimonialsResponse;
        if (!response.ok || !result.testimonials) {
          throw new Error(result.message || "Testimonials could not be loaded.");
        }

        if (active) {
          setTestimonials((current) => {
            const savedIds = new Set(result.testimonials?.map((item) => item.id) ?? []);
            return [
              ...(result.testimonials ?? []),
              ...current.filter((item) => !savedIds.has(item.id)),
            ];
          });
          setActiveIndex(0);
          setLoadError("");
        }
      } catch (error) {
        console.error("[testimonials] could not fetch testimonials", error);
        if (active) {
          setLoadError("Saved reviews are temporarily unavailable; featured learner reviews are shown instead.");
        }
      }
    }

    void loadTestimonials();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isModalOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSubmitting) setIsModalOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isModalOpen, isSubmitting]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;

    if (rating < 1 || rating > 5) {
      setFormError("Please select a star rating.");
      return;
    }

    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();
    if (name.length < 2 || message.length < 10) {
      setFormError("Enter your name and a testimonial of at least 10 characters.");
      return;
    }
    data.set("name", name);
    data.set("message", message);
    data.set("rating", String(rating));

    setIsSubmitting(true);
    setFormError("");
    setSubmitMessage("");

    try {
      const response = await fetch("/api/testimonials", { method: "POST", body: data });
      const result = await response.json() as TestimonialsResponse;
      if (!response.ok || !result.testimonial) {
        throw new Error(result.message || "Your testimonial could not be saved.");
      }

      setTestimonials((current) => [
        result.testimonial as TestimonialItem,
        ...current.filter((item) => item.id !== result.testimonial?.id),
      ]);
      setNewestId(result.testimonial.id);
      setActiveIndex(0);
      setIsModalOpen(false);
      setRating(0);
      form.reset();
      setSubmitMessage("Thank you for sharing your experience.");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Your testimonial could not be saved.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const activeTestimonial = testimonials[activeIndex] ?? testimonials[0];
  if (!activeTestimonial) return null;

  return (
    <section className="site-container page-section home-testimonials-section" aria-labelledby="home-testimonials-title">
      <div className="section-head">
        <div>
          <span className="eyebrow">TESTIMONIALS</span>
          <h2 id="home-testimonials-title">What our learners say</h2>
        </div>
      </div>

      <div className={`testimonial-featured-card${newestId === activeTestimonial.id ? " is-new" : ""}`} key={activeTestimonial.id}>
        <button
          aria-label="Previous testimonial"
          className="testimonial-carousel-arrow is-previous"
          onClick={() => setActiveIndex((current) => (current - 1 + testimonials.length) % testimonials.length)}
          type="button"
        >
          ‹
        </button>
        <div className="testimonial-profile">
          {activeTestimonial.avatarUrl ? (
            <img
              alt={`${activeTestimonial.name}'s profile`}
              className="testimonial-avatar"
              height="88"
              src={activeTestimonial.avatarUrl}
              width="88"
            />
          ) : (
            <div aria-label={`${activeTestimonial.name} avatar`} className="testimonial-avatar testimonial-avatar-placeholder" role="img">
              {initials(activeTestimonial.name)}
            </div>
          )}
          <div className="testimonial-profile-copy">
            <strong>{activeTestimonial.name}</strong>
            <span>{activeTestimonial.role}</span>
          </div>
        </div>
        <div className="testimonial-quote-mark" aria-hidden="true">“</div>
        <div className="testimonial-stars" role="img" aria-label={`${activeTestimonial.rating} out of 5 stars`}>
          {Array.from({ length: 5 }, (_, index) => (
            <span aria-hidden="true" key={index}>{index < activeTestimonial.rating ? "★" : "☆"}</span>
          ))}
        </div>
        <blockquote className="testimonial-featured-quote">{activeTestimonial.message}</blockquote>
        <button
          aria-label="Next testimonial"
          className="testimonial-carousel-arrow is-next"
          onClick={() => setActiveIndex((current) => (current + 1) % testimonials.length)}
          type="button"
        >
          ›
        </button>
      </div>

      <div aria-label="Choose a testimonial" className="testimonial-carousel-dots" role="group">
        {testimonials.map((testimonial, index) => (
          <button
            aria-label={`Show testimonial ${index + 1} by ${testimonial.name}`}
            aria-pressed={index === activeIndex}
            className={index === activeIndex ? "testimonial-carousel-dot is-active" : "testimonial-carousel-dot"}
            key={testimonial.id}
            onClick={() => setActiveIndex(index)}
            type="button"
          />
        ))}
      </div>

      {loadError ? <p className="testimonial-load-error" role="status">{loadError}</p> : null}
      {submitMessage ? <p className="testimonial-submit-message" role="status">{submitMessage}</p> : null}
      <button className="testimonial-share-button" onClick={() => setIsModalOpen(true)} type="button">
        Share Your Experience
      </button>

      {isModalOpen ? (
        <div
          className="testimonial-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isSubmitting) setIsModalOpen(false);
          }}
        >
          <div aria-labelledby="testimonial-modal-title" aria-modal="true" className="testimonial-modal" role="dialog">
            <button
              aria-label="Close testimonial form"
              className="testimonial-modal-close"
              disabled={isSubmitting}
              onClick={() => setIsModalOpen(false)}
              type="button"
            >
              ×
            </button>
            <span className="eyebrow">YOUR EXPERIENCE MATTERS</span>
            <h2 id="testimonial-modal-title">Share your experience</h2>
            <p className="testimonial-modal-intro">Tell future learners what studying with Kigali Safety Academy was like.</p>
            <form className="testimonial-modal-form" onSubmit={handleSubmit}>
              <div className="testimonial-form-field">
                <label htmlFor="testimonial-name">Name</label>
                <input id="testimonial-name" name="name" type="text" minLength={2} maxLength={80} required autoFocus />
              </div>
              <fieldset className="testimonial-rating-field">
                <legend>Your rating</legend>
                <div className="testimonial-rating-selector">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      aria-label={`${star} star${star === 1 ? "" : "s"}`}
                      aria-pressed={rating === star}
                      className={star <= rating ? "testimonial-rating-star is-selected" : "testimonial-rating-star"}
                      key={star}
                      onClick={() => {
                        setRating(star);
                        setFormError("");
                      }}
                      type="button"
                    >
                      ★
                    </button>
                  ))}
                </div>
              </fieldset>
              <div className="testimonial-form-field">
                <label htmlFor="testimonial-avatar">Profile picture <span>(optional)</span></label>
                <input id="testimonial-avatar" name="avatar" type="file" accept="image/*" />
                <small>JPEG, PNG, or WebP; maximum 2 MB.</small>
              </div>
              <div className="testimonial-form-field">
                <label htmlFor="testimonial-message">Your testimonial</label>
                <textarea
                  id="testimonial-message"
                  name="message"
                  placeholder="Tell others about your experience..."
                  minLength={10}
                  maxLength={600}
                  rows={4}
                  required
                />
              </div>
              {formError ? <p className="testimonial-form-error" role="alert">{formError}</p> : null}
              <button className="testimonial-submit" disabled={isSubmitting} type="submit">
                {isSubmitting ? "Submitting…" : "Submit Testimonial"}
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </section>
  );
}

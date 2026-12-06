"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import CourseCard from "@/components/CourseCard";
import type { Course } from "@/lib/types";

export default function CourseCatalog({ courses, categories }: { courses: Course[]; categories: string[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All courses");
  const [paused, setPaused] = useState(false);
  const [canScroll, setCanScroll] = useState(false);
  const carouselRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return courses.filter((course) => {
      const matchesCategory = category === "All courses" || course.category === category;
      const matchesQuery =
        !normalized ||
        course.title.toLowerCase().includes(normalized) ||
        course.summary.toLowerCase().includes(normalized) ||
        course.category.toLowerCase().includes(normalized) ||
        course.audience.some((audience) => audience.toLowerCase().includes(normalized));
      return matchesCategory && matchesQuery;
    });
  }, [courses, query, category]);

  const moveCarousel = useCallback((direction: -1 | 1) => {
    const carousel = carouselRef.current;
    if (!carousel) return;

    const slides = carousel.children;
    const step = slides.length > 1
      ? slides[1].getBoundingClientRect().left - slides[0].getBoundingClientRect().left
      : carousel.clientWidth;
    const maxScroll = Math.max(0, carousel.scrollWidth - carousel.clientWidth);
    if (maxScroll <= 2) return;
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

    if (direction > 0 && carousel.scrollLeft >= maxScroll - 2) {
      carousel.scrollTo({ left: 0, behavior });
    } else if (direction < 0 && carousel.scrollLeft <= 2) {
      carousel.scrollTo({ left: maxScroll, behavior });
    } else {
      carousel.scrollBy({ left: step * direction, behavior });
    }
  }, []);

  useEffect(() => {
    const carousel = carouselRef.current;
    if (!carousel) {
      setCanScroll(false);
      return;
    }

    const updateScrollState = () => setCanScroll(carousel.scrollWidth > carousel.clientWidth + 2);
    updateScrollState();
    window.addEventListener("resize", updateScrollState);
    return () => window.removeEventListener("resize", updateScrollState);
  }, [filtered]);

  useEffect(() => {
    carouselRef.current?.scrollTo({ left: 0, behavior: "auto" });
  }, [filtered]);

  useEffect(() => {
    if (paused || !canScroll || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const interval = window.setInterval(() => moveCarousel(1), 3000);
    return () => window.clearInterval(interval);
  }, [canScroll, moveCarousel, paused]);

  return (
    <div
      className="catalog"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false);
      }}
    >
      <div className="catalog-controls">
        <div className="catalog-search">
          <label className="sr-only" htmlFor="catalog-search">Search courses</label>
          <input
            id="catalog-search"
            type="search"
            placeholder="Search courses, topics, or audiences"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <div className="filter-chips" role="group" aria-label="Filter courses by category">
          {categories.map((item) => (
            <button
              key={item}
              type="button"
              className={`filter-chip${category === item ? " is-active" : ""}`}
              aria-pressed={category === item}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="catalog-summary">
          <span>{filtered.length} course{filtered.length === 1 ? "" : "s"}</span>
          {(query || category !== "All courses") && (
            <button type="button" className="text-button" onClick={() => { setQuery(""); setCategory("All courses"); }}>
              Clear filters
            </button>
          )}
        </div>
      </div>

      {filtered.length ? (
        <>
          <div className="catalog-carousel-controls" role="group" aria-label="Course carousel controls">
            <button type="button" aria-label="Previous courses" disabled={!canScroll} onClick={() => moveCarousel(-1)}>
              <span aria-hidden="true">‹</span>
            </button>
            <button type="button" aria-label="Next courses" disabled={!canScroll} onClick={() => moveCarousel(1)}>
              <span aria-hidden="true">›</span>
            </button>
          </div>
          <div
            ref={carouselRef}
            className="catalog-carousel"
            role="region"
            aria-label="Available courses"
            aria-roledescription="carousel"
            tabIndex={0}
          >
            {filtered.map((course, index) => (
              <div
                className="catalog-slide"
                key={course.slug}
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${filtered.length}: ${course.title}`}
              >
                <CourseCard course={course} index={index} />
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="empty-state">
          <h3>No courses match that search</h3>
          <p>Try a different keyword or choose another category.</p>
          <button type="button" className="button-inline" onClick={() => { setQuery(""); setCategory("All courses"); }}>
            Show all courses
          </button>
        </div>
      )}
    </div>
  );
}

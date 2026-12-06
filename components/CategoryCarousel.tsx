"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

interface CategoryItem {
  name: string;
  duration: string;
  image: string;
  link: string;
}

export default function CategoryCarousel({ categories }: { categories: CategoryItem[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [canScroll, setCanScroll] = useState(false);

  const slides = useMemo(() => {
    if (categories.length < 2) return categories;
    const repeats = Math.max(2, Math.ceil(8 / categories.length));
    return Array.from({ length: repeats }, () => categories).flat();
  }, [categories]);

  const moveCarousel = useCallback(
    (direction: -1 | 1) => {
      const carousel = trackRef.current;
      if (!carousel || categories.length < 2) return;

      const items = carousel.children;
      if (items.length < 2) return;
      const step = items[1].getBoundingClientRect().left - items[0].getBoundingClientRect().left;
      if (step <= 0) return;

      const setWidth = step * categories.length;
      const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

      const normalized = ((carousel.scrollLeft % setWidth) + setWidth) % setWidth;
      if (Math.abs(normalized - carousel.scrollLeft) > 1) carousel.scrollLeft = normalized;

      if (direction > 0 && normalized + step >= setWidth - 1) {
        carousel.scrollLeft = 0;
      } else if (direction < 0 && normalized < step - 1) {
        carousel.scrollLeft = setWidth;
      }

      carousel.scrollBy({ left: step * direction, behavior });
    },
    [categories.length],
  );

  useEffect(() => {
    const carousel = trackRef.current;
    if (!carousel) {
      setCanScroll(false);
      return;
    }

    const updateScrollState = () => setCanScroll(carousel.scrollWidth > carousel.clientWidth + 2);
    updateScrollState();
    window.addEventListener("resize", updateScrollState);
    return () => window.removeEventListener("resize", updateScrollState);
  }, [slides.length]);

  useEffect(() => {
    if (paused || !canScroll || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const interval = window.setInterval(() => moveCarousel(1), 3000);
    return () => window.clearInterval(interval);
  }, [canScroll, moveCarousel, paused]);

  return (
    <div
      className="category-carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false);
      }}
    >
      <div
        className="catalog-carousel-controls category-carousel-controls"
        role="group"
        aria-label="Training category carousel controls"
      >
        <button
          type="button"
          aria-label="Previous training categories"
          disabled={!canScroll}
          onClick={() => moveCarousel(-1)}
        >
          <span aria-hidden="true">‹</span>
        </button>
        <button
          type="button"
          aria-label="Next training categories"
          disabled={!canScroll}
          onClick={() => moveCarousel(1)}
        >
          <span aria-hidden="true">›</span>
        </button>
      </div>
      <div
        className="category-grid"
        ref={trackRef}
        role="region"
        aria-label="Training categories, scroll horizontally for more"
        tabIndex={0}
      >
        {slides.map((category, index) => {
          const clone = index >= categories.length;
          return (
            <Link
              className="category-card"
              href={category.link}
              key={`${category.name}-${index}`}
              aria-hidden={clone || undefined}
              tabIndex={clone ? -1 : undefined}
              style={{
                backgroundImage: `linear-gradient(0deg,rgba(0,0,0,.72),transparent 62%),url(${category.image})`,
              }}
            >
              <span className="category-title">{category.name}</span>
              <span className="category-button">{category.duration}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

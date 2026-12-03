"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Course } from "@/lib/types";

export default function CourseCard({ course, index = 0 }: { course: Course; index?: number }) {
  const cardRef = useRef<HTMLElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;

    if (
      typeof IntersectionObserver === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -36px 0px" },
    );

    observer.observe(card);
    return () => observer.disconnect();
  }, []);

  return (
    <article
      ref={cardRef}
      className={`course-card reveal-card${isVisible ? " is-visible" : ""}`}
      style={{ "--reveal-delay": `${Math.min(index, 5) * 80}ms` } as CSSProperties}
    >
      <Link className="course-card-media" href={`/courses/${course.slug}`} tabIndex={-1} aria-hidden="true">
        <img src={course.image} alt="" width="420" height="240" loading="lazy" />
        <span className="course-card-category">{course.category}</span>
      </Link>
      <div className="course-card-body">
        <div className="card-meta-line">
          <span>{course.level}</span>
          <span aria-hidden="true">·</span>
          <span>{course.duration}</span>
        </div>
        <h3><Link href={`/courses/${course.slug}`}>{course.title}</Link></h3>
        <p>{course.summary}</p>
        <div className="card-foot">
          <span>{course.delivery}</span>
          <Link className="text-link" href={`/courses/${course.slug}`}>View course <span aria-hidden="true">›</span></Link>
        </div>
      </div>
    </article>
  );
}

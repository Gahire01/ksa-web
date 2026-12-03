"use client";

import { useEffect } from "react";

type MotionVariant = "up" | "zoom" | "left" | "right";

const groupTargets: Array<{ selector: string; variant?: MotionVariant }> = [
  { selector: ".card-grid" },
  { selector: ".step-grid" },
  { selector: ".approach-grid" },
  { selector: ".gallery-grid", variant: "zoom" },
  { selector: ".home-gallery-grid", variant: "zoom" },
  { selector: ".category-grid", variant: "zoom" },
  { selector: ".feature-grid" },
  { selector: ".testimonial-grid" },
  { selector: ".discovery-grid" },
  { selector: ".editorial-grid" },
  { selector: ".contact-card-grid", variant: "zoom" },
  { selector: ".stats-row" },
  { selector: ".footer-top-inner" },
  { selector: ".footer-main" },
  { selector: ".cta-inner" },
  { selector: ".auth-grid" },
  { selector: ".about-intro" },
  { selector: ".business-split" },
  { selector: ".business-form-layout" },
  { selector: ".legal-layout" },
  { selector: ".verify-layout" },
  { selector: ".faq-groups" },
  { selector: ".detail-sidebar" },
  { selector: ".contact-aside" },
];

const singleTargets: Array<{ selector: string; variant?: MotionVariant }> = [
  { selector: ".section-head" },
  { selector: ".section-title" },
  { selector: ".spotlight-banner" },
  { selector: ".community-strip", variant: "left" },
  { selector: ".cta-inline-band" },
  { selector: ".delivery-info-card" },
  { selector: ".featured-resource" },
  { selector: ".gallery-toolbar" },
  { selector: ".contact-faq" },
  { selector: ".empty-state" },
  { selector: ".form-card" },
  { selector: ".detail-main > section" },
];

const counterSelector = ".stats-row strong, .hero-stat-list strong";

function isBelowViewport(element: HTMLElement) {
  return element.getBoundingClientRect().top > window.innerHeight * 0.92;
}

function countUp(element: HTMLElement) {
  const raw = element.textContent?.trim() ?? "";
  const match = raw.match(/^([\d,]+)(.*)$/);
  if (!match) return;

  const target = Number(match[1].replace(/,/g, ""));
  if (!Number.isFinite(target) || target < 2) return;

  const suffix = match[2];
  const start = performance.now();
  const duration = 1200;

  const tick = (now: number) => {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    element.textContent = `${Math.round(target * eased).toLocaleString("en-US")}${suffix}`;
    if (progress < 1) {
      window.requestAnimationFrame(tick);
    } else {
      element.textContent = raw;
    }
  };

  element.textContent = `0${suffix}`;
  window.requestAnimationFrame(tick);
}

export default function SiteMotion() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (typeof IntersectionObserver === "undefined") return;

    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-inview");
          revealObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
    );

    const counterObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          countUp(entry.target as HTMLElement);
          counterObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.45 },
    );

    function register(element: Element, index: number, variant: MotionVariant = "up") {
      if (!(element instanceof HTMLElement)) return;
      if (element.classList.contains("reveal-card")) return;

      if (element.dataset.motionReveal === "true") {
        if (!element.classList.contains("is-inview")) revealObserver.observe(element);
        return;
      }

      // Content already on screen keeps its natural state, so hydration never
      // hides something the visitor is currently reading.
      if (!isBelowViewport(element)) return;

      element.dataset.motionReveal = "true";
      element.classList.add("motion-reveal");
      if (variant !== "up") element.classList.add(`motion-reveal--${variant}`);
      if (index > 0) {
        element.style.setProperty("--motion-delay", `${Math.min(index, 6) * 70}ms`);
      }
      revealObserver.observe(element);
    }

    function setupCounters() {
      document.querySelectorAll<HTMLElement>(counterSelector).forEach((element) => {
        if (element.dataset.motionCounted === "true") return;
        element.dataset.motionCounted = "true";
        if (!isBelowViewport(element)) return;
        counterObserver.observe(element);
      });
    }

    function scan() {
      if (window.location.pathname.startsWith("/admin")) return;

      groupTargets.forEach(({ selector, variant }) => {
        document.querySelectorAll<HTMLElement>(selector).forEach((group) => {
          Array.from(group.children).forEach((child, index) => register(child, index, variant));
        });
      });

      singleTargets.forEach(({ selector, variant }) => {
        document.querySelectorAll<HTMLElement>(selector).forEach((element) => register(element, 0, variant));
      });

      setupCounters();
    }

    scan();

    let frame = 0;
    const scheduleScan = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(scan);
    };

    const mutationObserver = new MutationObserver((mutations) => {
      if (mutations.some((mutation) => mutation.addedNodes.length > 0)) scheduleScan();
    });

    const main = document.getElementById("main-content");
    if (main) mutationObserver.observe(main, { childList: true, subtree: true });

    return () => {
      window.cancelAnimationFrame(frame);
      mutationObserver.disconnect();
      revealObserver.disconnect();
      counterObserver.disconnect();
    };
  }, []);

  return null;
}

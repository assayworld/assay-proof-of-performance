"use client";

import { useEffect } from "react";

export function DocsAnimations() {
  useEffect(() => {
    // Smooth scroll for sidebar links
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const anchor = target.closest("a[href^='#']") as HTMLAnchorElement | null;
      if (!anchor) return;
      const id = anchor.getAttribute("href")?.slice(1);
      if (!id) return;
      const el = document.getElementById(id);
      if (!el) return;
      e.preventDefault();
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    document.addEventListener("click", handleClick);

    // Highlight active sidebar link based on scroll position
    const sections = Array.from(document.querySelectorAll(".docs-section[id]"));
    const sidebarLinks = document.querySelectorAll(".docs-sidebar__link[href^='#']");

    const setActive = (id: string) => {
      sidebarLinks.forEach((link) => {
        const href = link.getAttribute("href");
        link.classList.toggle("active", href === `#${id}`);
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActive(entry.target.id);
          }
        }
      },
      { rootMargin: "-20% 0px -70% 0px", threshold: 0 }
    );

    sections.forEach((s) => observer.observe(s));

    // Fade-in for content sections
    const fadeObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("docs-visible");
            fadeObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.06, rootMargin: "0px 0px -32px 0px" }
    );

    document.querySelectorAll(".docs-fade").forEach((el) => fadeObserver.observe(el));

    return () => {
      document.removeEventListener("click", handleClick);
      observer.disconnect();
      fadeObserver.disconnect();
    };
  }, []);

  return null;
}

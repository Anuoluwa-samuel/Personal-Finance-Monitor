"use client";
import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { useRef, type ReactNode } from "react";

gsap.registerPlugin(useGSAP);

/**
 * Entrance animation for the dashboard: cards rise, charts wipe in and figures count up.
 * The server renders the exact figures; counting only rewrites them while it runs and always ends on the original text.
 */
export function Motion({ children, className }: { children: ReactNode; className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.from("[data-enter]", { y: 18, opacity: 0, stagger: 0.05, duration: 0.5, ease: "power3.out", clearProps: "transform,opacity" });
      gsap.fromTo("[data-wipe]", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 0.8, delay: 0.15, ease: "power3.out", clearProps: "clipPath" });

      const restore: (() => void)[] = [];
      root.current?.querySelectorAll("[data-count]").forEach((el) => {
        // Change the existing text node (not textContent) so React keeps ownership of it.
        const node = el.firstChild;
        const exact = node?.nodeValue;
        const digits = exact?.match(/\d[\d,]*(\.\d+)?/)?.[0];
        if (!node || !exact || !digits) return;
        const decimals = digits.split(".")[1]?.length ?? 0;
        const format = new Intl.NumberFormat("en-NG", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
        const counter = { value: 0 };
        const reset = () => { node.nodeValue = exact; };
        restore.push(reset);
        gsap.to(counter, {
          value: Number(digits.replaceAll(",", "")),
          duration: 0.75,
          ease: "power3.out",
          onUpdate: () => { node.nodeValue = exact.replace(digits, format.format(counter.value)); },
          onComplete: reset,
        });
      });
      return () => restore.forEach((reset) => reset());
    },
    { scope: root },
  );
  return <div ref={root} className={className}>{children}</div>;
}

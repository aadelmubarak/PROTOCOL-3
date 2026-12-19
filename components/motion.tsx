"use client";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import type { ReactNode } from "react";

/** One spring for the whole app. It follows the phone's "reduce motion" setting. */
export const SPRING = { type: "spring", stiffness: 210, damping: 26 } as const;

export function Motion({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user" transition={SPRING}>{children}</MotionConfig>;
}

/** Headline that arrives letter by letter. Hindi and Telugu go word by word, so letters stay joined. */
export function Reveal({ text, delay = 0 }: { text: string; delay?: number }) {
  const latin = /^[\u0000-\u024f\u2000-\u206f]*$/.test(text);
  const parts = text.split(" ").map((word) => (latin ? [...word] : [word]));
  const starts = parts.map((_, i) => parts.slice(0, i).reduce((n, p) => n + p.length, 0));
  return <>
    <span className="sr-only">{text}</span>
    <span aria-hidden key={text}>
      {parts.map((letters, w) => (
        <span key={w}>
          <span className="inline-block whitespace-nowrap">
            {letters.map((letter, i) => (
              <span key={i} className="letter" style={{ animationDelay: `${delay + (starts[w] + i) * (latin ? 26 : 90)}ms` }}>{letter}</span>
            ))}
          </span>{" "}
        </span>
      ))}
    </span>
  </>;
}

/** Rolls to the new value when it changes. */
export function Rolling({ value, className = "" }: { value: string | number; className?: string }) {
  return (
    <span className={`relative inline-flex overflow-hidden ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={value} className="inline-block" initial={{ y: "70%", opacity: 0 }} animate={{ y: 0, opacity: 1 }}
          exit={{ y: "-70%", opacity: 0, transition: { duration: 0.18 } }}>{value}</motion.span>
      </AnimatePresence>
    </span>
  );
}

/** A panel that rises into place, with its cards following one after another. */
export function Rise({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div className={className} initial={{ y: 48, opacity: 0, scale: 0.97 }} animate={{ y: 0, opacity: 1, scale: 1 }}
      transition={{ ...SPRING, delay }}>{children}</motion.div>
  );
}

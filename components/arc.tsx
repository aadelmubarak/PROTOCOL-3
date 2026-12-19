"use client";
import { AnimatePresence, motion } from "motion/react";

// Degrees around a point far below the screen: served tokens leave to the left, the next ones wait on the right.
const ANGLES: Record<number, number> = { [-3]: -31, [-2]: -22.5, [-1]: -14.5, 0: 0, 1: 14.5, 2: 22.5, 3: 31, 4: 40 };
const SMALL = 0.36;

/** The queue as tickets on an arc. Calling the next token turns the arc and that ticket grows into the centre. */
export function TicketArc({ serving, next, recent, callCount }: { serving: string | null; next: string[]; recent: string[]; callCount: number }) {
  const items = [
    ...recent.filter((l) => l !== serving).map((label, i) => ({ label, slot: -1 - i })),
    ...(serving ? [{ label: serving, slot: 0 }] : []),
    ...next.map((label, i) => ({ label, slot: i + 1 })),
  ];
  return (
    <div className="relative h-[calc(var(--s)*27)] w-full">
      <div className="absolute top-0 left-1/2 flex h-[calc(var(--s)*25)] w-[calc(var(--s)*38)] -translate-x-1/2 items-center justify-center rounded-[calc(var(--s)*3)] border-2 border-dashed border-white/25 text-[calc(var(--s)*6)] text-white/50" aria-hidden>
        {!serving && "···"}
      </div>
      <AnimatePresence initial={false}>
        {items.map(({ label, slot }) => (
          <motion.div key={label} className="absolute top-0 left-1/2 -ml-[calc(var(--s)*19)]"
            style={{ transformOrigin: "50% calc(var(--s) * 122)", zIndex: 10 - Math.abs(slot) }}
            initial={{ rotate: slot < 0 ? -40 : 40, opacity: 0 }}
            animate={{ rotate: ANGLES[slot], opacity: slot < 0 ? 0.4 : 1 }}
            exit={{ rotate: -40, opacity: 0 }}
            transition={{ type: "spring", stiffness: 70, damping: 16 }}>
            <motion.div animate={{ scale: slot === 0 ? 1 : SMALL }} transition={{ type: "spring", stiffness: 80, damping: 15 }}>
              <motion.div key={slot === 0 ? callCount : "idle"} initial={false} animate={slot === 0 ? { rotate: [0, -2.5, 2, -1, 0] } : {}} transition={{ duration: 0.7, delay: 0.5 }}
                className={`ticket flex h-[calc(var(--s)*25)] w-[calc(var(--s)*38)] items-center justify-center rounded-[calc(var(--s)*3)] text-[calc(var(--s)*15.5)] leading-none font-bold tracking-tight whitespace-nowrap text-ink transition-colors duration-700 ${slot === 0 ? "bg-lime" : "bg-paper"}`}>
                <span className="translate-y-[0.06em]">{label}</span>
              </motion.div>
            </motion.div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

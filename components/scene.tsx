"use client";
import { AnimatePresence, motion } from "motion/react";
import { useRef, type CSSProperties, type PointerEvent, type ReactNode } from "react";

/** The path from the clinic door (0) to the front of the picture (1). */
function onPath(t: number) {
  const p = [[948, 566], [985, 640], [690, 690], [800, 925]], u = 1 - t;
  const at = (i: number) => u ** 3 * p[0][i] + 3 * u * u * t * p[1][i] + 3 * u * t * t * p[2][i] + t ** 3 * p[3][i];
  return { x: at(0), y: at(1), scale: 0.44 + 0.85 * t };
}
const MAX = 7;
const DOOR = { x: onPath(0).x, y: onPath(0).y };
const COATS = ["#1f5a5c", "#e9e4cf", "#7d3b4e", "#2d3f7a", "#d9a52b", "#4b6b34", "#b9502a", "#f3f0e2"];
const SKIN = ["#8d5a3b", "#a86f48", "#74482e", "#b98157"];

function Person({ i, color, x = 0, y = 0, s = 1, sit = false }: { i: number; color: string; x?: number; y?: number; s?: number; sit?: boolean }) {
  const skin = SKIN[i % SKIN.length];
  const saree = i % 2 === 1;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="10" cy="2" rx="30" ry="6" fill="#1c3018" opacity=".28" />
      {sit ? <path d="M-13 0v-18l26-4 3 22h-6l-2-14-14 2v12z" fill="#26362c" />
        : saree ? <path d="M-19 0l7-60h24l8 60z" fill={color} /> : <path d="M-10 0l1-40h18l1 40h-7l-2-28-3 28z" fill="#26362c" />}
      <g transform={sit ? "translate(0 34)" : undefined}>
        <path d={saree ? "M-13-38q-4-42 13-42t14 42l-8 14z" : "M-15-30q-3-50 15-50t15 50z"} fill={color} />
        {saree && <path d="M-12-70l22 38 5-8-17-38z" fill="#fff" opacity=".28" />}
        <path d="M12-66q10 14 1 26" fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" />
        <rect x="6" y="-47" width="8" height="13" rx="2" fill="#10201a" transform="rotate(-14 10 -40)" />
        <circle cy="-92" r="13" fill={skin} />
        <path d="M-14-91a14 14 0 0 1 28-3q-9-5-15-5t-13 8z" fill="#1c1714" />
        {saree && <circle cx="-13" cy="-90" r="6" fill="#1c1714" />}
      </g>
    </g>
  );
}

/** Tall ashoka tree, common in front of Indian hospitals. */
const Ashoka = ({ x, y, s = 1, c = "#1f4a35" }: { x: number; y: number; s?: number; c?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx="22" cy="3" rx="52" ry="9" fill="#1c3018" opacity=".25" />
    <rect x="-5" y="-30" width="10" height="32" fill="#4a3322" />
    <path d="M0-300c34 60 44 150 36 226-4 34-20 48-36 48s-32-14-36-48c-8-76 2-166 36-226z" fill={c} />
    <path d="M0-300c34 60 44 150 36 226-4 34-20 48-36 48 22-70 24-190 0-274z" fill="#0b2620" opacity=".28" />
    <path d="M-24-90l12 10M-27-130l14 11M-24-170l12 10M-18-210l10 9M-8-120l12 10M-6-165l11 9M-4-70l12 9" stroke="#8fb04a" strokeWidth="4" strokeLinecap="round" opacity=".55" />
  </g>
);

const Cow = ({ x, y, s = 1, c = "#f1ecdc", flip }: { x: number; y: number; s?: number; c?: string; flip?: boolean }) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
    <ellipse cy="2" rx="58" ry="8" fill="#1c3018" opacity=".25" />
    <path d="M-40 0v-34h9V0zM-24 0v-30h8V0zM18 0v-30h8V0zM32 0v-34h9V0z" fill="#3a2d25" />
    <path d="M-46-34q-4-34 24-36h34q10-12 24-8l20 4q8 4 2 14l-14 10q0 22-16 22h-60q-12 0-14-6z" fill={c} />
    <path d="M-46-60q-10 14-6 30" stroke={c} strokeWidth="5" fill="none" strokeLinecap="round" />
    <path d="M38-76q2-16 12-16M30-76q-8-12-2-18" stroke="#3a2d25" strokeWidth="4" fill="none" strokeLinecap="round" />
    <path d="M-20-66q14-2 18 12t-14 14-18-10 14-16z" fill="#7a5138" opacity=".75" /><circle cx="44" cy="-66" r="2.6" fill="#1c1714" />
  </g>
);

const Clinic = () => (
  <g transform="translate(948 566)">
    <path d="M-120 4h270l44 16h-320z" fill="#1c3018" opacity=".2" />
    <path d="M-112 0v-104h224V0z" fill="#f4ecd6" /><path d="M40 0v-104h72V0z" fill="#d8c9a4" />
    <path d="M-132-98l34-62h196l34 62z" fill="#f0701f" /><path d="M40-98l18-62h40l34 62z" fill="#c9530f" />
    <path d="M-122-112h244M-114-126h228M-106-141h212" stroke="#b8480b" strokeWidth="2.5" opacity=".55" />
    <path d="M-20 0v-62q20-16 40 0V0z" fill="#ffe27a" /><path d="M-20 0v-62q8-6 14-8V0z" fill="#8c4a1d" />
    <rect x="-88" y="-72" width="40" height="34" rx="3" fill="#1f5a5c" /><rect x="54" y="-72" width="40" height="34" rx="3" fill="#174547" />
    <path d="M-68-72v34M-88-55h40M74-72v34M54-55h40" stroke="#f4ecd6" strokeWidth="3" />
    <rect x="-21" y="-146" width="42" height="36" rx="7" fill="#f8fbe9" /><path d="M0-140v24M-12-128h24" stroke="#1c7a4c" strokeWidth="8" />
    <path d="M-30 0h60l8 8h-76z" fill="#cbbd98" />
  </g>
);

const Scooter = () => (
  <g transform="translate(1220 880)">
    <ellipse cx="4" cy="4" rx="110" ry="12" fill="#1c3018" opacity=".3" />
    {[-58, 62].map((cx) => <g key={cx}><circle cx={cx} cy="-24" r="25" fill="#14201a" /><circle cx={cx} cy="-24" r="10" fill="#d9ddcd" /></g>)}
    <path d="M-72-38q4-34 34-34h20l16 34q22 6 36 0l14-62 12 4-10 74H-24q-6-26-34-26-8 0-14 10z" fill="#f0701f" />
    <path d="M-44-74h50q6 0 6 8h-56z" fill="#26362c" /><path d="M42-104l26-8M74-96l10 2" stroke="#26362c" strokeWidth="6" strokeLinecap="round" />
    <path d="M-30-78q-6-66 22-72 22-2 20 34l-4 38z" fill="#1f5a5c" /><path d="M-4-138l28 30 26 2" fill="none" stroke="#1f5a5c" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M-8-82l36 6 2 44" fill="none" stroke="#26362c" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="2" cy="-168" r="17" fill="#a86f48" /><path d="M-18-166q-2-24 20-24 22 0 21 20z" fill="#c8f135" />
  </g>
);

const WALK = { type: "spring", stiffness: 45, damping: 14 } as const;
/** Moves along the path, and grows from the feet as it comes closer. */
const Walker = ({ at, children }: { at: ReturnType<typeof onPath>; children: ReactNode }) => (
  <motion.g initial={{ x: at.x, y: at.y, opacity: 0 }} animate={{ x: at.x, y: at.y, opacity: 1 }} exit={{ ...DOOR, opacity: 0 }} transition={WALK}>
    <motion.g style={{ originX: 0.5, originY: 1 }} initial={false} animate={{ scale: at.scale }} transition={WALK}>{children}</motion.g>
  </motion.g>
);

const Layer = ({ d, children }: { d: number; children: ReactNode }) => (
  <g className="layer" style={{ "--d": d } as CSSProperties}><g>{children}</g></g>
);

/**
 * The clinic, and the queue walking towards it. `ahead` people stand between the door and
 * the visitor with the tag, so the picture shows the same number as the text.
 */
export function Scene({ ahead, label, view = "0 0 1600 1000", className = "" }: { ahead: number; label: string; view?: string; className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const shown = Math.min(ahead, MAX);
  function follow(e: PointerEvent) {
    if (e.pointerType !== "mouse" || !root.current) return;
    const box = root.current.getBoundingClientRect();
    root.current.style.setProperty("--mx", String(0.5 - (e.clientX - box.left) / box.width));
    root.current.style.setProperty("--my", String(0.5 - (e.clientY - box.top) / box.height));
  }
  return (
    <div ref={root} onPointerMove={follow} aria-hidden className={`overflow-hidden bg-[#a9b53d] ${className}`}>
      <svg viewBox={view} preserveAspectRatio="xMidYMax slice" className="block h-full w-full">
        <defs>
          <linearGradient id="sky" x2="0" y2="1"><stop stopColor="#0d3138" /><stop offset=".55" stopColor="#1f5f58" /><stop offset="1" stopColor="#9db556" /></linearGradient>
          <linearGradient id="far" x2="0" y2="1"><stop stopColor="#1d5149" /><stop offset="1" stopColor="#3c7546" /></linearGradient>
          <linearGradient id="mid" x2="0" y2="1"><stop stopColor="#2f6a41" /><stop offset="1" stopColor="#7d9c3c" /></linearGradient>
          <linearGradient id="near" x2="0" y2="1"><stop stopColor="#86a23b" /><stop offset=".5" stopColor="#b3bd3f" /><stop offset="1" stopColor="#c9c945" /></linearGradient>
          <pattern id="grass" width="46" height="38" patternUnits="userSpaceOnUse">
            <path d="M6 12l3-8M24 30l3-9M38 14l-2-8M14 34l-2-6" stroke="#f4f7a8" strokeWidth="2" strokeLinecap="round" opacity=".38" />
            <path d="M30 10l2-7M8 26l3-7M42 34l2-6" stroke="#33572c" strokeWidth="2" strokeLinecap="round" opacity=".3" />
          </pattern>
        </defs>
        <rect x="-200" y="-1400" width="2000" height="1401" fill="#0d3138" />
        <rect x="-200" width="2000" height="620" fill="url(#sky)" />
        <Layer d={10}>
          <path d="M-200 560Q120 120 470 330T980 400Q1290 110 1800 360V760H-200z" fill="url(#far)" />
          <path d="M-200 560Q120 120 470 330T980 400Q1290 110 1800 360V760H-200z" fill="url(#grass)" opacity=".5" />
        </Layer>
        <Layer d={22}>
          <path d="M-200 520Q160 420 520 520T1180 500T1800 470V900H-200z" fill="url(#mid)" />
          <path d="M-200 520Q160 420 520 520T1180 500T1800 470V900H-200z" fill="url(#grass)" opacity=".7" />
          <Ashoka x={560} y={545} s={0.62} c="#235a3e" /><Ashoka x={620} y={556} s={0.74} /><Ashoka x={1180} y={540} s={0.66} c="#235a3e" /><Ashoka x={1240} y={552} s={0.8} /><Ashoka x={1310} y={545} s={0.68} c="#235a3e" />
        </Layer>
        <Layer d={36}>
          <path d="M-200 600Q300 530 800 572T1800 560V1300H-200z" fill="url(#near)" /><path d="M-200 600Q300 530 800 572T1800 560V1300H-200z" fill="url(#grass)" />
          <path d="M928 572C950 640 600 700 640 1060H980C940 720 1040 640 972 572z" fill="#ecd9a0" opacity=".75" />
          <Clinic />
          <Ashoka x={180} y={720} s={1.15} /><Ashoka x={1500} y={730} s={1.2} /><Ashoka x={60} y={760} s={1.35} c="#2a6344" />
          <Cow x={390} y={690} s={0.62} /><Cow x={1380} y={690} s={0.6} c="#8a5a3c" flip /><Cow x={300} y={860} s={1.05} c="#f6f1e2" flip />
          <path d="M478 760h130M492 760v24M594 760v24" stroke="#5b3d27" strokeWidth="9" strokeLinecap="round" />
          <Person i={1} color="#f3f0e2" x={515} y={782} s={0.85} sit /><Person i={2} color="#b9502a" x={568} y={782} s={0.85} sit />
          <Person i={3} color="#2d3f7a" x={1130} y={700} s={0.66} /><Person i={4} color="#e9e4cf" x={1170} y={706} s={0.66} />
          {/* Keys count back from this visitor, so everyone steps forward when the front person goes in. */}
          <AnimatePresence initial={false}>
            {Array.from({ length: shown }, (_, i) => ({ key: ahead - i, at: onPath(i / (MAX + 0.6)) })).map(({ key, at }) => (
              <Walker key={key} at={at}><Person i={key} color={COATS[key % COATS.length]} /></Walker>
            ))}
            <Walker key="you" at={onPath((shown && shown + 0.6) / (MAX + 0.6))}>
              <Person i={0} color="#f0701f" />
              <path d="M-8-122h16l-8 11z" fill="#c8f135" /><rect x={label.length > 5 ? -66 : -46} y="-164" width={label.length > 5 ? 132 : 92} height="43" rx="21" fill="#c8f135" />
              <text y="-133" textAnchor="middle" fontSize="30" fontWeight="700" fill="#14201a">{label}</text>
            </Walker>
          </AnimatePresence>
        </Layer>
        <Layer d={64}><g className="ride"><Scooter /></g></Layer>
      </svg>
    </div>
  );
}

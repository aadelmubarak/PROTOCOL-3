import type { visitorView } from "./queue";
import { dict, spokenToken, type Lang } from "./i18n";

export type Intent = "status" | "now" | "later" | "leave";
type View = NonNullable<Awaited<ReturnType<typeof visitorView>>>;

/**
 * What a visitor is asking, from their words in English, Hindi or Telugu. Plain word rules, not a
 * chatbot: it can only answer from the live queue, so it cannot make anything up. "How long" is
 * checked first because "time" also appears in "I need more time". Anything else gets the status.
 */
const RULES: [Intent, RegExp][] = [
  ["status", /how (long|many|much)|\bwhen\b|कितन|कब|ఎంత|ఎప్పుడు|ఎన్ని/i],
  ["later", /more time|\blate\b|\blater\b|need (some |a little )?time|और समय|(थोड़|ज़्यादा|ज्यादा).*(समय|टाइम|वक्त|वक़्त)|देर|మరికొంత|ఇంకొంచెం|(కొంచెం|కొంత).*(సమయం|టైమ్|టైం)|ఆలస్యం/i],
  ["leave", /\bleave\b|\bcancel\b|छोड़|रद्द|వదిలి|వదిలే|రద్దు/i],
  ["now", /\bwho\b|which (token|number)|being served|now serving|कौन|किसक|किसकी|ఎవరు|ఎవరి|ఏ టోకెన్/i],
];
export const understand = (words: string): Intent => RULES.find(([, rule]) => rule.test(words))?.[0] ?? "status";

/** The answer in the visitor's language, always from the live queue. */
export function answer(lang: Lang, view: View, intent: Intent): string {
  const t = dict[lang];
  if (view.status === "called") return t.yourTurn;
  if (view.status !== "waiting") return t[view.status];
  if (intent === "later") return view.canWait ? t.askLater : t.askNobodyBehind;
  if (intent === "leave") return t.askLeave;
  const serving = view.serving ? t.askNow.replace("{t}", spokenToken(view.serving)) : "";
  if (intent === "now" && serving) return serving;
  const token = t.askToken.replace("{t}", spokenToken(view.label));
  const place = view.ahead === 0 ? `${t.youAreNext}.` : t.askAhead.replace("{n}", String(view.ahead)).replace("{m}", String(view.waitMinutes));
  const pause = view.pause ? `${t.paused.replace("{n}", String(view.pause.minutes))}. ${t[view.pause.reason]}.` : "";
  return [token, pause, place, view.goNow ? t.goNow : ""].filter(Boolean).join(" ");
}

/**
 * The name from a sentence such as "My name is Ravi", "Mera naam Ravi hai" or "Naa peru Ravi".
 * Digits are dropped, so a spoken phone number is never saved.
 */
export function spokenName(words: string): string {
  const name = words.replace(/[^\p{L}\p{M}\s'.-]/gu, " ").replace(/[.\s]+/g, " ").trim()
    .replace(/^(hello|hi|namaste|namaskaram)\s+/i, "")
    .replace(/^(my name is|my name's|name is|i am|i'm|this is|(mera|meraa) (naam|nam)|main|naa? peru|nenu)\s+/i, "")
    .replace(/\s+(hai|hain|hoon|hun|hu|andi)$/i, "").trim();
  let short = "";
  for (const word of name.split(" ")) if ((short + " " + word).trim().length <= 30) short = `${short} ${word}`.trim(); else break;
  return short.charAt(0).toUpperCase() + short.slice(1);
}

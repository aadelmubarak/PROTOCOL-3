"use client";
import { toString } from "qrcode";
import { useEffect, useState } from "react";

/** QR code for a page on this site, drawn in the browser. */
export function QrCode({ path, className }: { path: string; className?: string }) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    toString(window.location.origin + path, { type: "svg", margin: 1 }).then(setSvg).catch(() => setSvg(""));
  }, [path]);
  return <div role="img" aria-label="QR code to join the queue" className={`aspect-square ${className}`} dangerouslySetInnerHTML={{ __html: svg }} />;
}

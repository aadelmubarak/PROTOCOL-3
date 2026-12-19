"use client";
import { toString } from "qrcode";
import { useEffect, useState } from "react";

/** QR code for a page on this site, drawn in the browser. */
export function QrCode({ path, className, label = "QR code to join the queue" }: { path: string; className?: string; label?: string }) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    toString(window.location.origin + path, { type: "svg", margin: 1 }).then(setSvg).catch(() => setSvg(""));
  }, [path]);
  return <div role="img" aria-label={label} className={`aspect-square ${className}`} dangerouslySetInnerHTML={{ __html: svg }} />;
}

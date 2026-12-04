"use client";

// 3D-staden i heron. Stillbilden visas alltid först (och är det enda som
// visas vid reducerad rörelse, sparat data, svag enhet eller utan WebGL).
// På andra enheter laddas 3D:n när sidan är klar och tonas in över bilden.

import { useEffect, useState } from "react";
import { CityScene } from "@/components/landing/scenes";

function canRun3D() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return false;
  if ((nav.hardwareConcurrency ?? 8) < 4) return false;
  if ((nav.deviceMemory ?? 8) < 4) return false;
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function HeroScene() {
  const [live, setLive] = useState(false);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (!canRun3D()) return;
    const start = () => setLive(true);
    const idle = (cb: () => void) =>
      typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(cb, { timeout: 2000 }) : setTimeout(cb, 600);
    if (document.readyState === "complete") idle(start);
    else window.addEventListener("load", () => idle(start), { once: true });
  }, []);

  useEffect(() => {
    if (!live) return;
    const t = window.setTimeout(() => setShown(true), 400);
    return () => window.clearTimeout(t);
  }, [live]);

  return (
    <div className="relative h-full w-full" aria-hidden="true">
      <picture>
        <source media="(min-width: 768px)" srcSet="/scen/stad-desktop.webp" />
        <img
          src="/scen/stad-mobil.webp"
          alt=""
          fetchPriority="high"
          className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-700 ${shown ? "opacity-0" : ""}`}
        />
      </picture>
      {live && (
        <div className={`absolute inset-0 transition-opacity duration-700 ${shown ? "opacity-100" : "opacity-0"}`}>
          <CityScene accent="#ff5a1f" />
        </div>
      )}
    </div>
  );
}

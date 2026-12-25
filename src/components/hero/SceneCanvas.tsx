"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { dayProgress } from "@/lib/day";

const SmartphoneScene = dynamic(() => import("./SmartphoneScene"), {
  ssr: false,
  loading: () => <div className="fallback">Loading the Niagara scene…</div>,
});

export function SceneCanvas() {
  const [ready, setReady] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [webgl, setWebgl] = useState(true);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 960px)");
    const update = () => setMobile(media.matches);
    update();
    media.addEventListener("change", update);
    dayProgress.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    try {
      const canvas = document.createElement("canvas");
      setWebgl(Boolean(canvas.getContext("webgl") || canvas.getContext("experimental-webgl")));
    } catch {
      setWebgl(false);
    }
    setReady(true);
    return () => media.removeEventListener("change", update);
  }, []);

  if (!ready) return <div className="fallback">Preparing the scene…</div>;
  if (!webgl) {
    return (
      <div className="fallback">
        A miniature Niagara Falls on a phone. This browser cannot show the 3D scene, and the rest of the page still works.
      </div>
    );
  }
  return <SmartphoneScene mobile={mobile} />;
}

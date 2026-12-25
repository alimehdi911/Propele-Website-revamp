"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { dayProgress } from "@/lib/day";

const SmartphoneScene = dynamic(() => import("./SmartphoneScene"), {
  ssr: false,
  loading: () => <div className="scene-loading" aria-hidden="true" />,
});

function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (onStoreChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onStoreChange);
      return () => mql.removeEventListener("change", onStoreChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

let cachedWebgl: boolean | null = null;
function getWebglSupport() {
  if (typeof window === "undefined") return true;
  if (cachedWebgl !== null) return cachedWebgl;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
    cachedWebgl = Boolean(gl);
    if (gl && "getExtension" in gl) {
      (gl as WebGLRenderingContext).getExtension("WEBGL_lose_context")?.loseContext();
    }
  } catch {
    cachedWebgl = false;
  }
  return cachedWebgl;
}

const noopSubscribe = () => () => {};

export function SceneCanvas() {
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const mobile = useMediaQuery("(max-width: 960px)");
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const webgl = useSyncExternalStore(noopSubscribe, getWebglSupport, () => true);

  const dragStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    dayProgress.reduced = reduced;
  }, [reduced]);

  useEffect(() => {
    if (reduced || mobile) return;
    const onMove = (e: PointerEvent) => {
      dayProgress.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      dayProgress.pointerY = (e.clientY / window.innerHeight) * 2 - 1;
      if (dragStart.current && dayProgress.isDragging) {
        const dx = e.clientX - dragStart.current.x;
        const dy = e.clientY - dragStart.current.y;
        dragStart.current = { x: e.clientX, y: e.clientY };
        dayProgress.dragRotY = Math.max(-0.85, Math.min(0.85, dayProgress.dragRotY + dx * 0.005));
        dayProgress.dragRotX = Math.max(-0.35, Math.min(0.35, dayProgress.dragRotX + dy * 0.003));
      }
    };
    const onUp = () => {
      dayProgress.isDragging = false;
      dragStart.current = null;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [reduced, mobile]);

  if (!mounted) return <div className="scene-loading" aria-hidden="true" />;

  if (!webgl) {
    return (
      <div className="scene-fallback" aria-hidden="true">
        <div className="fallback-sun" />
        <div className="fallback-aurora" />
      </div>
    );
  }

  return (
    <div
      className="scene-canvas-inner"
      onPointerDown={(e) => {
        if (mobile || reduced) return;
        dayProgress.isDragging = true;
        dragStart.current = { x: e.clientX, y: e.clientY };
      }}
    >
      <SmartphoneScene mobile={mobile} />
    </div>
  );
}

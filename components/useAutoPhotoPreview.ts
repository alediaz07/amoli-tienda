"use client";

import { useEffect, useState } from "react";

/** Recorre las fotos únicamente mientras un mouse permanece sobre la tarjeta. */
export function useAutoPhotoPreview(photoCount: number, intervalMs = 1250) {
  const [activePhoto, setActivePhoto] = useState(0);
  const [hovering, setHovering] = useState(false);

  useEffect(() => {
    if (!hovering || photoCount < 2) return;
    setActivePhoto(1);
    const timer = window.setInterval(() => {
      setActivePhoto((current) => (current + 1) % photoCount);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [hovering, photoCount, intervalMs]);

  useEffect(() => {
    if (activePhoto >= photoCount) setActivePhoto(0);
  }, [activePhoto, photoCount]);

  const start = (pointerType: string) => {
    if (pointerType === "mouse" && photoCount > 1) setHovering(true);
  };
  const stop = () => {
    setHovering(false);
    setActivePhoto(0);
  };
  const focus = () => {
    if (photoCount > 1) setActivePhoto(1);
  };

  return { activePhoto, hovering, start, stop, focus };
}

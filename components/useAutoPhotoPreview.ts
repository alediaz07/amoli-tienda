"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Recorre las fotos mientras el cursor está sobre la tarjeta.
 * En pantallas táctiles, el primer toque inicia la vista previa y el segundo abre el producto.
 */
export function useAutoPhotoPreview(photoCount: number, intervalMs = 1250) {
  const [activePhoto, setActivePhoto] = useState(0);
  const [hovering, setHovering] = useState(false);
  const touchPrimed = useRef(false);
  const suppressNextTouchClick = useRef(false);
  const touchStopTimer = useRef<number | null>(null);

  useEffect(() => {
    if (!hovering || photoCount < 2) return;
    const timer = window.setInterval(() => {
      setActivePhoto((current) => (current + 1) % photoCount);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [hovering, photoCount, intervalMs]);

  useEffect(() => {
    if (activePhoto >= photoCount) setActivePhoto(0);
  }, [activePhoto, photoCount]);

  useEffect(() => () => {
    if (touchStopTimer.current !== null) window.clearTimeout(touchStopTimer.current);
  }, []);

  const reset = () => {
    setHovering(false);
    setActivePhoto(0);
    touchPrimed.current = false;
    suppressNextTouchClick.current = false;
    if (touchStopTimer.current !== null) {
      window.clearTimeout(touchStopTimer.current);
      touchStopTimer.current = null;
    }
  };

  const startMouse = () => {
    if (photoCount > 1) setHovering(true);
  };

  const stopMouse = () => {
    if (!touchPrimed.current) reset();
  };

  const startTouch = () => {
    if (photoCount < 2 || touchPrimed.current) return;
    touchPrimed.current = true;
    suppressNextTouchClick.current = true;
    setHovering(true);

    if (touchStopTimer.current !== null) window.clearTimeout(touchStopTimer.current);
    touchStopTimer.current = window.setTimeout(reset, 10000);
  };

  const consumeTouchClick = () => {
    if (!suppressNextTouchClick.current) return false;
    suppressNextTouchClick.current = false;
    return true;
  };

  const focus = () => {
    if (photoCount > 1) setHovering(true);
  };

  const blur = () => {
    if (!touchPrimed.current) reset();
  };

  return {
    activePhoto,
    hovering,
    startMouse,
    stopMouse,
    startTouch,
    consumeTouchClick,
    focus,
    blur,
  };
}

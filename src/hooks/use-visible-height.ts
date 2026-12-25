"use client";

import { useEffect, useState } from "react";

/**
 * The height left above the on-screen keyboard. iOS slides the page up instead
 * of resizing it, which hides the top, so the page has to be resized by hand.
 */
export function useVisibleHeight() {
  const [height, setHeight] = useState<number>();

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;

    const update = () => {
      // Zooming in also shrinks the viewport, and must not resize the page
      if (viewport.scale > 1.01) return;
      setHeight(viewport.height);
      window.scrollTo(0, 0);
    };
    viewport.addEventListener("resize", update);
    return () => viewport.removeEventListener("resize", update);
  }, []);

  return height;
}

"use client";

import Image, { type ImageProps } from "next/image";
import { type ReactNode, useState } from "react";

export interface ImageWithFallbackProps extends ImageProps {
  /** What to show instead when the image fails to load. */
  fallback: ReactNode;
}

// next/image, but if the image fails to load (broken URL, server down),
// show `fallback` instead of the browser's broken-image icon.
export function ImageWithFallback({
  fallback,
  onError,
  ...imageProps
}: ImageWithFallbackProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return fallback;
  }

  return (
    <Image
      {...imageProps}
      onError={(event) => {
        setFailed(true);
        onError?.(event);
      }}
      // The page is rendered on the server, so the browser can start loading
      // (and fail) the image before React is ready to hear onError. This catches
      // that case: a finished image with no width means it failed.
      ref={(img) => {
        if (img?.complete && img.naturalWidth === 0) {
          setFailed(true);
        }
      }}
    />
  );
}

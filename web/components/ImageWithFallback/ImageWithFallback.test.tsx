import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ImageWithFallback } from "./ImageWithFallback";

function renderImage(onError?: () => void) {
  return render(
    <ImageWithFallback
      src="https://placehold.co/500x750/png"
      alt="A poster"
      width={500}
      height={750}
      fallback={<p>Image unavailable</p>}
      onError={onError}
    />,
  );
}

describe("ImageWithFallback", () => {
  it("shows the image while it hasn't failed", () => {
    renderImage();

    expect(screen.getByRole("img", { name: "A poster" })).toBeInTheDocument();
    expect(screen.queryByText("Image unavailable")).not.toBeInTheDocument();
  });

  it("swaps in the fallback when the image fails to load", () => {
    renderImage();

    // This is what the browser does when the image can't be loaded.
    fireEvent.error(screen.getByRole("img", { name: "A poster" }));

    expect(screen.getByText("Image unavailable")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("still calls an onError passed in by the parent", () => {
    const onError = vi.fn();
    renderImage(onError);

    fireEvent.error(screen.getByRole("img", { name: "A poster" }));

    expect(onError).toHaveBeenCalledOnce();
  });
});

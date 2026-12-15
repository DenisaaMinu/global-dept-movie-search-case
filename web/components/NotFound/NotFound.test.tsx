import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { NotFound } from "./NotFound";

describe("NotFound", () => {
  it("shows the title as the page's h1, the message, and a way back to all movies", () => {
    render(
      <NotFound
        title="Movie not found"
        message="We couldn't find a movie at this address."
      />,
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "Movie not found" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("We couldn't find a movie at this address."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Browse all movies" }),
    ).toHaveAttribute("href", "/");
  });
});

import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import moviesJson from "~/data/movies.json";
import type { MovieDetail } from "~/types/movie";

import { MovieHero } from "./MovieHero";

// Use the real data, so these tests cover the real missing-data cases.
const movies: MovieDetail[] = moviesJson;
function movie(title: string): MovieDetail {
  const found = movies.find((m) => m.title === title);
  if (!found) throw new Error(`No movie called ${title} in movies.json`);
  return found;
}

describe("MovieHero", () => {
  it("shows the title as the page's h1, with tagline, genres and overview", () => {
    render(<MovieHero movie={movie("Top Gun: Maverick")} />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Top Gun: Maverick" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Feel the need... The need for speed."),
    ).toBeInTheDocument();
    const genres = screen.getByRole("list", { name: "Genres" });
    expect(within(genres).getAllByRole("listitem")).toHaveLength(2);
    expect(
      screen.getByText(/After more than thirty years/),
    ).toBeInTheDocument();
  });

  it("labels the meta values for screen readers", () => {
    render(<MovieHero movie={movie("Top Gun: Maverick")} />);

    expect(screen.getByText("Runtime")).toHaveClass("sr-only");
    expect(screen.getByText("2 hours 10 minutes")).toBeInTheDocument();
    expect(screen.getByText("Age rating")).toBeInTheDocument();
    expect(screen.getByText("PG-13")).toBeInTheDocument();
    expect(screen.getByText("2022")).toHaveAttribute("datetime", "2022-05-27");
  });

  it("leaves out runtime and age rating when they are null (Home Alone)", () => {
    render(<MovieHero movie={movie("Home Alone")} />);

    expect(screen.queryByText("Runtime")).not.toBeInTheDocument();
    expect(screen.queryByText("Age rating")).not.toBeInTheDocument();
    expect(screen.getByText("1990")).toBeInTheDocument();
    // Only rating + year are left: exactly one dot, and it comes BEFORE the
    // year (so it sits between them, not at the end).
    const dots = screen.getAllByText("·");
    expect(dots).toHaveLength(1);
    const yearValue = screen.getByText("1990").closest("dd");
    expect(yearValue?.firstElementChild).toBe(dots[0]);
  });

  it("shows no rating (not '0.0/10') when nobody has voted yet", () => {
    // No movie in the data has 0 votes, so Home Alone is given a 0 here.
    render(<MovieHero movie={{ ...movie("Home Alone"), voteAverage: 0 }} />);

    expect(screen.queryByText(/out of 10/)).not.toBeInTheDocument();
    expect(screen.queryByText("Rating")).not.toBeInTheDocument();
    // Home Alone has no runtime or age rating either, so only the year is
    // left: no dots at all, not one dangling before it.
    expect(screen.getByText("1990")).toBeInTheDocument();
    expect(screen.queryAllByText("·")).toHaveLength(0);
  });

  it("doesn't render an empty tagline (Paddington 2)", () => {
    const { container } = render(<MovieHero movie={movie("Paddington 2")} />);

    expect(container.querySelector("p.italic")).toBeNull();
  });

  it("hides the Play trailer button when there are no videos (Paddington 2)", () => {
    render(<MovieHero movie={movie("Paddington 2")} />);

    expect(
      screen.queryByRole("button", { name: "Play trailer" }),
    ).not.toBeInTheDocument();
  });

  it("shows the Play trailer button when there is a video", () => {
    render(<MovieHero movie={movie("Home Alone")} />);

    expect(
      screen.getByRole("button", { name: "Play trailer" }),
    ).toBeInTheDocument();
  });

  it("shows a placeholder when there is no poster (Back to the Future)", () => {
    render(<MovieHero movie={movie("Back to the Future")} />);

    expect(screen.getByText("No poster")).toBeInTheDocument();
  });

  it("still renders without a backdrop (Jurassic Park)", () => {
    render(<MovieHero movie={movie("Jurassic Park")} />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Jurassic Park" }),
    ).toBeInTheDocument();
  });
});

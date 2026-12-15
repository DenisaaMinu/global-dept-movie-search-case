import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { Movie } from "~/types/movie";

import { MovieCard } from "./MovieCard";

const movie: Movie = {
  id: 1,
  title: "A Trending Movie",
  overview: null,
  posterPath: null,
  backdropPath: null,
  voteAverage: 8.1,
  releaseDate: "2024-05-01",
};

describe("MovieCard", () => {
  it("renders the movie title and rating", () => {
    render(<MovieCard movie={movie} />);

    expect(screen.getByText("A Trending Movie")).toBeInTheDocument();
    expect(screen.getByText("★ 8.1")).toBeInTheDocument();
    expect(screen.getByText("2024")).toBeInTheDocument();
  });

  it("links to the movie's detail page, named by its title only", () => {
    render(<MovieCard movie={movie} />);

    // getByRole finds it the way a screen reader would: as a link with this name.
    const link = screen.getByRole("link", { name: "A Trending Movie" });
    expect(link).toHaveAttribute("href", "/movies/1");
  });

  it("gives screen readers the rating in words", () => {
    render(<MovieCard movie={movie} />);

    expect(screen.getByText("Rated 8.1 out of 10")).toBeInTheDocument();
    expect(screen.getByText("★ 8.1")).toHaveAttribute("aria-hidden", "true");
  });

  it("uses the full poster URL from the data as-is", () => {
    const posterPath = "https://placehold.co/500x750/png?text=Poster";
    const { container } = render(
      <MovieCard movie={{ ...movie, posterPath }} />,
    );

    // next/image rewrites src to its optimizer (/_next/image?url=...),
    // so check that our URL is passed through untouched inside it.
    const img = container.querySelector("img");
    expect(img).not.toBeNull();
    expect(decodeURIComponent(img?.getAttribute("src") ?? "")).toContain(
      posterPath,
    );
    // Decorative: the title is already there as text.
    expect(img).toHaveAttribute("alt", "");
  });

  it("shows no rating (not '★ 0.0') when nobody has voted yet", () => {
    render(<MovieCard movie={{ ...movie, voteAverage: 0 }} />);

    expect(screen.queryByText(/★/)).not.toBeInTheDocument();
    expect(screen.queryByText(/out of 10/)).not.toBeInTheDocument();
    expect(screen.getByText("2024")).toBeInTheDocument();
  });

  it("shows a placeholder when there is no poster", () => {
    render(<MovieCard movie={movie} />);

    expect(screen.getByText("No poster")).toBeInTheDocument();
  });

  it("shows the same placeholder when the poster fails to load", () => {
    const { container } = render(
      <MovieCard
        movie={{ ...movie, posterPath: "https://placehold.co/broken.png" }}
      />,
    );

    const img = container.querySelector("img");
    expect(img).not.toBeNull();
    fireEvent.error(img!);

    expect(screen.getByText("No poster")).toBeInTheDocument();
  });
});

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { Video } from "~/types/movie";

import { PlayTrailerButton } from "./PlayTrailerButton";
import { TrailerDialogProvider } from "./TrailerDialog";

const trailer: Video = {
  key: "jEDaVHmw7r4",
  name: "Home Alone (1990) Trailer",
  type: "Trailer",
  duration: "2:14",
};

function renderWithButton() {
  render(
    <TrailerDialogProvider movieTitle="Home Alone">
      <PlayTrailerButton video={trailer} />
    </TrailerDialogProvider>,
  );
  return screen.getByRole("button", { name: "Play trailer" });
}

describe("TrailerDialog", () => {
  it("is closed and has no video until the button is clicked", () => {
    renderWithButton();

    expect(screen.queryByTitle(/YouTube video/)).not.toBeInTheDocument();
  });

  it("opens with the video's name, the movie and type, and the YouTube embed", () => {
    fireEvent.click(renderWithButton());

    const dialog = screen.getByRole("dialog", {
      name: "Home Alone (1990) Trailer",
    });
    expect(dialog).toHaveAttribute("open");
    expect(screen.getByText("Home Alone · Trailer")).toBeInTheDocument();
    expect(
      screen.getByTitle("Home Alone (1990) Trailer (YouTube video)"),
    ).toHaveAttribute(
      "src",
      "https://www.youtube.com/embed/jEDaVHmw7r4?autoplay=1",
    );
  });

  it("puts focus on the close button when it opens", () => {
    fireEvent.click(renderWithButton());

    expect(screen.getByRole("button", { name: "Close trailer" })).toHaveFocus();
  });

  it("closes with the close button, stops the video, and returns focus to the button that opened it", () => {
    const playButton = renderWithButton();
    // No playButton.focus() first: like in Safari, where clicking a button
    // doesn't focus it. Focus must still come back to it on close.
    fireEvent.click(playButton);

    fireEvent.click(screen.getByRole("button", { name: "Close trailer" }));

    expect(screen.queryByTitle(/YouTube video/)).not.toBeInTheDocument();
    expect(playButton).toHaveFocus();
  });

  it("closes when clicking the dark area outside the box", () => {
    fireEvent.click(renderWithButton());
    const dialog = screen.getByRole("dialog");

    // A press and click whose target is the <dialog> itself = the backdrop.
    fireEvent.pointerDown(dialog);
    fireEvent.click(dialog);

    expect(dialog).not.toHaveAttribute("open");
    expect(screen.queryByTitle(/YouTube video/)).not.toBeInTheDocument();
  });

  it("stays open when a press starts inside the box and ends outside it (selecting text)", () => {
    fireEvent.click(renderWithButton());
    const dialog = screen.getByRole("dialog");

    // Press on the title, drag out, release on the backdrop: the browser
    // fires the click on the <dialog>, the element that contains both points.
    fireEvent.pointerDown(screen.getByText("Home Alone (1990) Trailer"));
    fireEvent.click(dialog);

    expect(dialog).toHaveAttribute("open");
  });

  it("does not close when clicking inside the box", () => {
    fireEvent.click(renderWithButton());

    fireEvent.click(screen.getByText("Home Alone · Trailer"));

    expect(screen.getByRole("dialog")).toHaveAttribute("open");
  });
});

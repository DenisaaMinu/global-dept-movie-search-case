import { fireEvent, render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";

import type { Video } from "~/types/movie";

import { PlayTrailerButton } from "./PlayTrailerButton";
import { TrailerDialogProvider } from "./TrailerDialog";

// jsdom (the fake browser tests run in) doesn't support <dialog> yet, so we
// add a minimal version that does what browsers do: set `open`, and fire a
// "close" event when it closes.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function close() {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
});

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

    // A click whose target is the <dialog> itself = the backdrop.
    fireEvent.click(dialog);

    expect(dialog).not.toHaveAttribute("open");
    expect(screen.queryByTitle(/YouTube video/)).not.toBeInTheDocument();
  });

  it("does not close when clicking inside the box", () => {
    fireEvent.click(renderWithButton());

    fireEvent.click(screen.getByText("Home Alone · Trailer"));

    expect(screen.getByRole("dialog")).toHaveAttribute("open");
  });
});

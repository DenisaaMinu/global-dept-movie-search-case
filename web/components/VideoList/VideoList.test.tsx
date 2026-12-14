import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TrailerDialogProvider } from "~/components/TrailerDialog";
import type { Video } from "~/types/movie";

import { VideoList } from "./VideoList";

const videos: Video[] = [
  {
    key: "WRrCVyT09ow",
    name: "Theatrical Trailer",
    type: "Trailer",
    duration: "1:17",
  },
  {
    key: "ez6WQ7IX72U",
    name: "Anniversary Teaser",
    type: "Teaser",
    duration: "1:32",
  },
];

function renderList(list: Video[]) {
  return render(
    <TrailerDialogProvider movieTitle="Back to the Future">
      <VideoList videos={list} />
    </TrailerDialogProvider>,
  );
}

describe("VideoList", () => {
  it("shows a Videos heading and one card per video", () => {
    renderList(videos);

    expect(
      screen.getByRole("heading", { level: 2, name: "Videos" }),
    ).toBeInTheDocument();
    const list = screen.getByRole("list");
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
  });

  it("shows each video's name, type and duration", () => {
    renderList(videos);

    expect(screen.getByText("Theatrical Trailer")).toBeInTheDocument();
    expect(screen.getByText("Teaser")).toBeInTheDocument();
    expect(screen.getByText("1:32")).toBeInTheDocument();
  });

  it("uses the YouTube thumbnail for each video", () => {
    const { container } = renderList(videos);

    const sources = Array.from(container.querySelectorAll("img")).map((img) =>
      decodeURIComponent(img.getAttribute("src") ?? ""),
    );
    expect(sources[0]).toContain(
      "https://img.youtube.com/vi/WRrCVyT09ow/hqdefault.jpg",
    );
  });

  it("gives each card a clear name for screen readers", () => {
    renderList(videos);

    expect(
      screen.getByRole("button", {
        name: "Play Anniversary Teaser (Teaser, 1:32)",
      }),
    ).toBeInTheDocument();
  });

  it("opens the pop-up with the clicked video", () => {
    renderList(videos);

    fireEvent.click(
      screen.getByRole("button", { name: /Play Anniversary Teaser/ }),
    );

    expect(
      screen.getByRole("dialog", { name: "Anniversary Teaser" }),
    ).toHaveAttribute("open");
    expect(screen.getByText("Back to the Future · Teaser")).toBeInTheDocument();
  });

  it("renders nothing when there are no videos (Paddington 2)", () => {
    renderList([]);

    expect(screen.queryByRole("heading", { name: "Videos" })).toBeNull();
  });
});

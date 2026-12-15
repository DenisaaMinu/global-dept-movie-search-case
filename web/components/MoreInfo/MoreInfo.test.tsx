import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import moviesJson from "~/data/movies.json";
import type { MovieDetail } from "~/types/movie";

import { MoreInfo } from "./MoreInfo";

// Use the real data, so these tests cover the real missing-data cases.
const movies: MovieDetail[] = moviesJson;
function movie(title: string): MovieDetail {
  const found = movies.find((m) => m.title === title);
  if (!found) throw new Error(`No movie called ${title} in movies.json`);
  return found;
}

// <summary> is exposed to screen readers as a button with the section name.
function sectionButton(name: string) {
  // The title text sits in a <span> inside the <summary>.
  const summary = screen
    .getByText(name, { selector: "summary > span" })
    .closest("summary");
  if (!summary) throw new Error(`No summary for ${name}`);
  return summary;
}

describe("MoreInfo", () => {
  it("has Cast, Crew and Details sections; Cast starts open, the others closed", () => {
    render(<MoreInfo movie={movie("Top Gun: Maverick")} />);

    expect(sectionButton("Cast").closest("details")).toHaveAttribute("open");
    expect(sectionButton("Crew").closest("details")).not.toHaveAttribute(
      "open",
    );
    expect(sectionButton("Details").closest("details")).not.toHaveAttribute(
      "open",
    );
  });

  it("opens and closes a section when its summary is clicked", () => {
    render(<MoreInfo movie={movie("Top Gun: Maverick")} />);
    const crew = sectionButton("Crew").closest("details");

    fireEvent.click(sectionButton("Crew"));
    expect(crew).toHaveAttribute("open");

    fireEvent.click(sectionButton("Crew"));
    expect(crew).not.toHaveAttribute("open");
  });

  it("shows each cast member with their character", () => {
    render(<MoreInfo movie={movie("Top Gun: Maverick")} />);

    expect(screen.getByText("Tom Cruise")).toBeInTheDocument();
    expect(
      screen.getByText('as Capt. Pete "Maverick" Mitchell'),
    ).toBeInTheDocument();
  });

  it("groups the crew by job, with plural labels", () => {
    render(<MoreInfo movie={movie("Top Gun: Maverick")} />);
    const crew = sectionButton("Crew").closest("details") as HTMLElement;

    expect(within(crew).getByText("Director")).toBeInTheDocument();
    expect(within(crew).getByText("Writers")).toBeInTheDocument();
    expect(
      within(crew).getByText(
        "Ehren Kruger, Eric Warren Singer, Christopher McQuarrie",
      ),
    ).toBeInTheDocument();
    expect(within(crew).getByText("Music")).toBeInTheDocument();
  });

  it("formats the details like the design", () => {
    render(<MoreInfo movie={movie("Dune: Part Two")} />);
    const details = sectionButton("Details").closest("details") as HTMLElement;

    expect(within(details).getByText("1 March 2024")).toBeInTheDocument();
    expect(within(details).getByText("165 minutes")).toBeInTheDocument();
    expect(within(details).getByText("English")).toBeInTheDocument();
    expect(within(details).getByText("$190,000,000")).toBeInTheDocument();
    expect(within(details).getByText("$715,000,000")).toBeInTheDocument();
  });

  it("leaves out detail rows whose value is null (Home Alone)", () => {
    render(<MoreInfo movie={movie("Home Alone")} />);
    const details = sectionButton("Details").closest("details") as HTMLElement;

    expect(within(details).queryByText("Runtime")).not.toBeInTheDocument();
    expect(within(details).queryByText("Age rating")).not.toBeInTheDocument();
    expect(within(details).getByText("Budget")).toBeInTheDocument();
  });

  it("leaves out Cast and Crew when they are empty (Elf)", () => {
    render(<MoreInfo movie={movie("Elf")} />);

    expect(
      screen.queryByText("Cast", { selector: "summary > span" }),
    ).toBeNull();
    expect(
      screen.queryByText("Crew", { selector: "summary > span" }),
    ).toBeNull();
    expect(sectionButton("Details")).toBeInTheDocument();
  });
});

import { describe, expect, it } from "vitest";

import { groupCrewByJob } from "./crew";

describe("groupCrewByJob", () => {
  it("puts everyone with the same job in one group, in the order jobs first appear", () => {
    // Back to the Future: Zemeckis directs AND writes.
    const groups = groupCrewByJob([
      { name: "Robert Zemeckis", job: "Director" },
      { name: "Robert Zemeckis", job: "Writer" },
      { name: "Bob Gale", job: "Writer" },
      { name: "Alan Silvestri", job: "Music" },
    ]);

    expect(groups).toEqual([
      { job: "Director", label: "Director", names: ["Robert Zemeckis"] },
      {
        job: "Writer",
        label: "Writers",
        names: ["Robert Zemeckis", "Bob Gale"],
      },
      { job: "Music", label: "Music", names: ["Alan Silvestri"] },
    ]);
  });

  it("doesn't add an s to Music (Top Gun: Maverick has three composers)", () => {
    const [music] = groupCrewByJob([
      { name: "Harold Faltermeyer", job: "Music" },
      { name: "Hans Zimmer", job: "Music" },
      { name: "Lady Gaga", job: "Music" },
    ]);

    expect(music?.label).toBe("Music");
    expect(music?.names).toHaveLength(3);
  });

  it("lists someone only once per job, even if the data repeats them", () => {
    const [writers] = groupCrewByJob([
      { name: "Paul King", job: "Writer" },
      { name: "Paul King", job: "Writer" },
    ]);

    expect(writers).toEqual({
      job: "Writer",
      label: "Writer",
      names: ["Paul King"],
    });
  });

  it("returns no groups for an empty crew (Elf)", () => {
    expect(groupCrewByJob([])).toEqual([]);
  });
});

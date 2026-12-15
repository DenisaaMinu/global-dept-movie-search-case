import type { CrewMember } from "~/types/movie";

export interface CrewGroup {
  /** The job as in the data: "Writer". */
  job: string;
  /** The label to show: "Writers" when there's more than one person. */
  label: string;
  names: string[];
}

// Jobs that don't get an "s" in the plural ("Music", not "Musics").
const NO_PLURAL = new Set(["Music"]);

// The data has one entry per person per job. The design shows one row per job:
//   Director  Freya Holm
//   Writers   Freya Holm, Daniel Ruiz
// Jobs keep the order they first appear in, which is the order of the data
// (Director first).
export function groupCrewByJob(crew: CrewMember[]): CrewGroup[] {
  const namesByJob = new Map<string, string[]>();

  for (const { job, name } of crew) {
    const names = namesByJob.get(job) ?? [];
    // Skip duplicates, in case the same person is listed twice for one job.
    if (!names.includes(name)) {
      names.push(name);
    }
    namesByJob.set(job, names);
  }

  return Array.from(namesByJob, ([job, names]) => ({
    job,
    label: names.length > 1 && !NO_PLURAL.has(job) ? `${job}s` : job,
    names,
  }));
}

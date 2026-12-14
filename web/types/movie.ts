// The short version of a movie: just what a card on the home page needs.
// This is what GET /api/movies sends back.
export interface Movie {
  id: number;
  title: string;
  overview: string | null;
  /** Full image URL. */
  posterPath: string | null;
  /** Full image URL. */
  backdropPath: string | null;
  /** 0 to 10. */
  voteAverage: number;
  /** YYYY-MM-DD. */
  releaseDate: string | null;
}

export interface CastMember {
  name: string;
  character: string;
}

// One entry per person per job, so someone who directs AND writes is in here twice.
export interface CrewMember {
  name: string;
  job: string;
}

export interface Video {
  /** YouTube video ID. */
  key: string;
  name: string;
  /** e.g. "Trailer", "Teaser". */
  type: string;
  /** Display string, e.g. "2:14". */
  duration: string;
}

// The full version of a movie: everything in movies.json.
// This is what GET /api/movies/[id] sends back.
export interface MovieDetail extends Movie {
  tagline: string | null;
  /** In minutes. */
  runtime: number | null;
  /** Age rating, e.g. "PG-13". */
  certification: string | null;
  originalLanguage: string;
  /** In US dollars. */
  budget: number | null;
  /** Box office, in US dollars. */
  revenue: number | null;
  genres: string[];
  cast: CastMember[];
  crew: CrewMember[];
  videos: Video[];
}

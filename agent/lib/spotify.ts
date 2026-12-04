import type { ToolContext } from "eve/tools";
import { z } from "zod";
import { spotifyAuth } from "./spotify-auth";

const API_URL = "https://api.spotify.com/v1";

const trackSchema = z.object({
  uri: z.string(),
  name: z.string(),
  popularity: z.number().optional(),
  artists: z.array(z.object({ name: z.string() })),
  album: z.object({ name: z.string() }).optional(),
});

const searchResponseSchema = z.object({
  tracks: z.object({ items: z.array(trackSchema) }).optional(),
});

const profileSchema = z.object({
  id: z.string(),
  display_name: z.string().nullable(),
  product: z.string().optional(),
  country: z.string().optional(),
});

const recentlyPlayedResponseSchema = z.object({
  items: z.array(
    z.object({
      played_at: z.string(),
      track: trackSchema,
    }),
  ),
});

const topTracksResponseSchema = z.object({
  items: z.array(trackSchema),
});

export const topTracksTimeRangeSchema = z.enum([
  "last_4_weeks",
  "last_6_months",
  "last_12_months",
]);

export type TopTracksTimeRange = z.infer<typeof topTracksTimeRangeSchema>;

const TOP_TRACKS_TIME_RANGES: Record<TopTracksTimeRange, string> = {
  last_4_weeks: "short_term",
  last_6_months: "medium_term",
  last_12_months: "long_term",
};

const createPlaylistResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  external_urls: z.object({ spotify: z.string().optional() }).optional(),
});

export type SpotifyTrack = z.infer<typeof trackSchema>;

export const MAX_PLAYLIST_TRACKS = 20;

export const playlistSourceSchema = z.union([
  z.object({ artist: z.string().min(1) }),
  z.object({ genre: z.string().min(1) }),
]);

export type PlaylistSource = z.infer<typeof playlistSourceSchema>;

// Spotify caps search at 10 results per request (offset up to 1000).
const SEARCH_PAGE_SIZE = 10;
const MAX_SEARCH_PAGES = 5;
const MAX_TRACKS_PER_GENRE_ARTIST = 2;

export function describePlaylistSource(source: PlaylistSource) {
  return "artist" in source ? source.artist : source.genre;
}

function normalize(value: string) {
  return value.trim().toLowerCase();
}

export async function getSpotifyClient(ctx: ToolContext) {
  const { token } = await ctx.getToken(spotifyAuth);

  async function request(
    path: string,
    params: Record<string, string> = {},
    init: Omit<RequestInit, "body"> & { json?: unknown } = {},
  ) {
    const { json, headers: initHeaders, ...rest } = init;
    const url = new URL(`${API_URL}${path}`);

    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, value);
    }

    const headers = new Headers(initHeaders);
    headers.set("authorization", `Bearer ${token}`);

    if (json !== undefined) {
      headers.set("content-type", "application/json");
    }

    const res = await fetch(url, {
      ...rest,
      headers,
      body: json === undefined ? undefined : JSON.stringify(json),
      signal: ctx.abortSignal,
    });

    if (res.status === 401) {
      ctx.requireAuth(spotifyAuth);
    }

    return res;
  }

  async function readJson(res: Response): Promise<unknown> {
    return res.status === 204 ? undefined : res.json();
  }

  function ensureOk(
    res: Response,
    action: string,
    { playback = false }: { playback?: boolean } = {},
  ) {
    if (res.ok) {
      return;
    }

    if (playback && res.status === 404) {
      throw new Error(
        "Spotify has no active device. Ask the user to start playing something in the Spotify app, then try again.",
      );
    }

    if (playback && res.status === 403) {
      throw new Error(
        "Spotify refused the request. Playback control requires a Premium account.",
      );
    }

    if (res.status === 429) {
      const retryAfter = res.headers.get("retry-after");
      throw new Error(
        `Spotify rate limit hit${retryAfter ? `; retry in ${retryAfter}s` : ""}.`,
      );
    }

    throw new Error(`Spotify ${action} failed (${res.status}).`);
  }

  async function getProfile() {
    const res = await request("/me");
    ensureOk(res, "profile request");

    const me = profileSchema.parse(await readJson(res));
    return {
      id: me.id,
      displayName: me.display_name,
      plan: me.product,
      country: me.country,
    };
  }

  async function searchTracks(
    query: string,
    limit = SEARCH_PAGE_SIZE,
    offset = 0,
  ): Promise<SpotifyTrack[]> {
    const response = await request("/search", {
      q: query,
      type: "track",
      limit: String(Math.min(limit, SEARCH_PAGE_SIZE)),
      offset: String(offset),
    });

    ensureOk(response, "search");

    const body = searchResponseSchema.parse(await readJson(response));

    return body.tracks?.items ?? [];
  }

  /**
   * Finds the best matching track: prefers exact title matches (and the artist,
   * if given), then the most popular. Returns undefined when nothing matches.
   */
  async function findTrack({
    song,
    artist,
  }: {
    song: string;
    artist?: string;
  }): Promise<SpotifyTrack | undefined> {
    let candidates: SpotifyTrack[];

    if (artist) {
      candidates = await searchTracks(`track:"${song}" artist:"${artist}"`);

      if (candidates.length === 0) {
        candidates = await searchTracks(`${song} ${artist}`);
      }
    } else {
      candidates = await searchTracks(song);
    }

    const wantedTitle = normalize(song);
    const wantedArtist = artist ? normalize(artist) : undefined;

    function score(t: SpotifyTrack) {
      const titleScore = normalize(t.name) === wantedTitle ? 2 : 0;
      const artistScore =
        wantedArtist &&
        t.artists.some((a) => normalize(a.name).includes(wantedArtist))
          ? 2
          : 0;
      return titleScore + artistScore;
    }

    return [...candidates].sort(
      (a, b) =>
        score(b) - score(a) || (b.popularity ?? 0) - (a.popularity ?? 0),
    )[0];
  }

  async function addToQueue(trackUri: string) {
    const res = await request(
      "/me/player/queue",
      { uri: trackUri },
      { method: "POST" },
    );

    ensureOk(res, "queue request", { playback: true });
  }

  async function getRecentlyPlayed(limit = 20) {
    const res = await request("/me/player/recently-played", {
      limit: String(limit),
    });

    ensureOk(res, "recently played request");

    const body = recentlyPlayedResponseSchema.parse(await readJson(res));

    return body.items.map((item) => ({
      playedAt: item.played_at,
      track: item.track,
    }));
  }

  async function getTopTracks(timeRange: TopTracksTimeRange, limit = 20) {
    const res = await request("/me/top/tracks", {
      time_range: TOP_TRACKS_TIME_RANGES[timeRange],
      limit: String(limit),
    });

    ensureOk(res, "top tracks request");

    const body = topTracksResponseSchema.parse(await readJson(res));

    return body.items;
  }

  async function createPlaylist({
    name,
    description,
    isPublic,
  }: {
    name: string;
    description?: string;
    isPublic: boolean;
  }) {
    const res = await request(
      "/me/playlists",
      {},
      { method: "POST", json: { name, description, public: isPublic } },
    );

    ensureOk(res, "playlist creation");

    const playlist = createPlaylistResponseSchema.parse(await readJson(res));

    return {
      id: playlist.id,
      uri: `spotify:playlist:${playlist.id}`,
      name: playlist.name,
      url: playlist.external_urls?.spotify,
    };
  }

  async function playPlaylist(playlistUri: string) {
    const res = await request(
      "/me/player/play",
      {},
      { method: "PUT", json: { context_uri: playlistUri } },
    );

    ensureOk(res, "playback request", { playback: true });
  }

  async function addTracksToPlaylist(playlistId: string, uris: string[]) {
    const res = await request(
      `/playlists/${encodeURIComponent(playlistId)}/items`,
      {},
      { method: "POST", json: { uris } },
    );

    ensureOk(res, "adding tracks to the playlist");
  }

  // Lazily yields unseen tracks for a source, paging through search results
  // only as far as the consumer pulls. Marks yielded tracks in `seen` so
  // sources never produce the same song twice.
  async function* streamSourceTracks(
    source: PlaylistSource,
    seen: Set<string>,
  ) {
    const wantedArtist = "artist" in source ? normalize(source.artist) : null;
    const term = describePlaylistSource(source).replaceAll('"', "");
    const query = wantedArtist ? `artist:"${term}"` : `genre:"${term}"`;
    const perArtist = new Map<string, number>();

    for (let page = 0; page < MAX_SEARCH_PAGES; page++) {
      const tracks = await searchTracks(
        query,
        SEARCH_PAGE_SIZE,
        page * SEARCH_PAGE_SIZE,
      );

      if (tracks.length === 0) {
        return;
      }

      for (const track of tracks) {
        const primaryArtist = normalize(track.artists[0]?.name ?? "");

        if (
          wantedArtist &&
          !track.artists.some((a) => normalize(a.name) === wantedArtist)
        ) {
          continue;
        }

        const titleKey = `${normalize(track.name)}|${primaryArtist}`;

        if (seen.has(track.uri) || seen.has(titleKey)) {
          continue;
        }

        // Keep genre playlists varied instead of dominated by one artist.
        if (!wantedArtist) {
          const count = perArtist.get(primaryArtist) ?? 0;

          if (count >= MAX_TRACKS_PER_GENRE_ARTIST) {
            continue;
          }

          perArtist.set(primaryArtist, count + 1);
        }

        seen.add(track.uri);
        seen.add(titleKey);
        yield track;
      }
    }
  }

  /**
   * Splits `trackCount` evenly across the sources (earlier sources get the
   * remainder), tops up from sources with spare tracks when another runs dry,
   * and interleaves the result so sources alternate.
   */
  async function buildPlaylistTracks({
    sources,
    trackCount,
  }: {
    sources: PlaylistSource[];
    trackCount: number;
  }) {
    const seen = new Set<string>();
    const streams = sources.map((source) => streamSourceTracks(source, seen));
    const picked: SpotifyTrack[][] = sources.map(() => []);
    const exhausted = sources.map(() => false);

    const base = Math.floor(trackCount / sources.length);
    const remainder = trackCount % sources.length;
    const quotas = sources.map(
      (_, index) => base + (index < remainder ? 1 : 0),
    );
    console.log("base: ", base);
    console.log("remaineder: ", remainder);
    console.log("quotas: ", quotas);

    async function take(index: number, count: number) {
      let remaining = count;

      while (remaining > 0 && !exhausted[index]) {
        const next = await streams[index].next();
        console.log("next: , ", next);

        if (next.done) {
          exhausted[index] = true;
          return;
        }

        picked[index].push(next.value);
        remaining--;
      }
    }

    await Promise.all(quotas.map((quota, index) => take(index, quota)));

    let missing = trackCount - picked.flat().length;

    while (missing > 0 && exhausted.some((done) => !done)) {
      for (let index = 0; index < sources.length && missing > 0; index++) {
        if (exhausted[index]) {
          continue;
        }

        const before = picked[index].length;
        await take(index, 1);
        missing -= picked[index].length - before;
      }
    }

    const tracks: SpotifyTrack[] = [];
    const longest = Math.max(...picked.map((list) => list.length));

    for (let round = 0; round < longest; round++) {
      for (const list of picked) {
        const track = list[round];

        if (track) {
          tracks.push(track);
        }
      }
    }

    return {
      tracks,
      sources: sources.map((source, index) => ({
        source: describePlaylistSource(source),
        requested: quotas[index],
        added: picked[index].length,
      })),
    };
  }

  return {
    getProfile,
    searchTracks,
    findTrack,
    addToQueue,
    getRecentlyPlayed,
    getTopTracks,
    createPlaylist,
    playPlaylist,
    addTracksToPlaylist,
    buildPlaylistTracks,
  };
}

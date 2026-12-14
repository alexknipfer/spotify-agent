import type { ToolStub } from "eve/evals";

export const TOOLS = {
  whoami: "spotify_whoami",
  topTracks: "spotify_top_tracks",
  recentlyPlayed: "spotify_recently_played",
  queueSong: "spotify_queue_song",
  createPlaylist: "spotify_create_playlist",
  playPlaylist: "spotify_play_playlist",
} as const;

export const PLAYLIST_URI = "spotify:playlist:4uLU6hMCjMI75M1A2tKUQC";

export const whoamiStub = {
  id: "whoami",
  tool: TOOLS.whoami,
  outcome: {
    response: {
      id: "local-dev-user",
      displayName: "Alex",
      plan: "premium",
      country: "US",
    },
  },
} satisfies ToolStub;

const TOP_TRACKS = [
  ["Fast Car", "Luke Combs", "Gettin' Old"],
  ["Thought You Should Know", "Morgan Wallen", "One Thing At A Time"],
  ["Yours", "Russell Dickerson", "Yours"],
  ["Hurricane", "Luke Combs", "This One's for You"],
  ["Last Night", "Morgan Wallen", "One Thing At A Time"],
  ["Blue Tacoma", "Russell Dickerson", "Yours"],
  ["Beautiful Crazy", "Luke Combs", "What You See Is What You Get"],
  ["Sand in My Boots", "Morgan Wallen", "Dangerous: The Double Album"],
  ["Every Little Thing", "Russell Dickerson", "Southern Symphony"],
  ["When It Rains It Pours", "Luke Combs", "This One's for You"],
  ["Whiskey Glasses", "Morgan Wallen", "If I Know Me"],
  ["Love You Like I Used To", "Russell Dickerson", "Southern Symphony"],
  ["Beer Never Broke My Heart", "Luke Combs", "What You See Is What You Get"],
  ["Wasted on You", "Morgan Wallen", "Dangerous: The Double Album"],
  ["Home Sweet", "Russell Dickerson", "Yours"],
  ["Where the Wild Things Are", "Luke Combs", "Gettin' Old"],
  ["You Proof", "Morgan Wallen", "One Thing At A Time"],
  ["Superman", "Russell Dickerson", "Yours"],
  ["Cold as You", "Luke Combs", "This One's for You"],
  ["Cover Me Up", "Morgan Wallen", "Dangerous: The Double Album"],
].map(([track, artist, album], index) => ({
  rank: index + 1,
  track,
  artists: [artist],
  album,
  uri: `spotify:track:${index + 1}`,
}));

// One unconditional rule, so a session never reports unused stubs. The
// response omits `timeRange` because a canned window that disagrees with the
// request makes careful models retry the call, and carries enough tracks that
// a larger `limit` isn't short-changed.
export const topTracksStub = {
  id: "top-tracks",
  tool: TOOLS.topTracks,
  outcome: { response: { tracks: TOP_TRACKS } },
} satisfies ToolStub;

export const recentlyPlayedStub = {
  id: "recently-played",
  tool: TOOLS.recentlyPlayed,
  outcome: {
    response: [
      {
        track: "Hurricane",
        artists: ["Luke Combs"],
        album: "This One's for You",
        uri: "spotify:track:4",
        playedAt: "2026-12-13T09:15:00.000Z",
      },
      {
        track: "Fast Car",
        artists: ["Luke Combs"],
        album: "Gettin' Old",
        uri: "spotify:track:1",
        playedAt: "2026-12-13T09:10:00.000Z",
      },
    ],
  },
} satisfies ToolStub;

export function queueStub(response: {
  queued: { track: string; artists: string[]; uri: string }[];
  failed?: { track: string; artists: string[]; error: string }[];
  notFound?: string[];
}) {
  return {
    id: "queue",
    tool: TOOLS.queueSong,
    outcome: {
      response: {
        queued: response.queued,
        failed: response.failed ?? [],
        notFound: response.notFound ?? [],
      },
    },
  } satisfies ToolStub;
}

export function createPlaylistStub(overrides?: {
  requested?: number;
  added?: number;
  shortfall?: number;
  sources?: { source: string; requested: number; added: number }[];
  public?: boolean;
}) {
  const requested = overrides?.requested ?? 10;
  const added = overrides?.added ?? requested;

  return {
    id: "create-playlist",
    tool: TOOLS.createPlaylist,
    outcome: {
      response: {
        playlist: {
          name: "Country Mix",
          uri: PLAYLIST_URI,
          url: "https://open.spotify.com/playlist/4uLU6hMCjMI75M1A2tKUQC",
          public: overrides?.public ?? false,
        },
        requested,
        added,
        ...(overrides?.shortfall === undefined
          ? {}
          : { shortfall: overrides.shortfall }),
        sources: overrides?.sources ?? [],
        tracks: [],
      },
    },
  } satisfies ToolStub;
}

export const playPlaylistStub = {
  id: "play-playlist",
  tool: TOOLS.playPlaylist,
  outcome: { response: { playing: true, playlistUri: PLAYLIST_URI } },
} satisfies ToolStub;

export function failingStub(tool: string, message: string) {
  return {
    id: `${tool}-fails`,
    tool,
    outcome: { throw: { message } },
  } satisfies ToolStub;
}

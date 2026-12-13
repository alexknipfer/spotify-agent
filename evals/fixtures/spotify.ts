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

export const topTracksStub = {
  id: "top-tracks",
  tool: TOOLS.topTracks,
  outcome: {
    response: {
      timeRange: "last_4_weeks",
      tracks: [
        {
          rank: 1,
          track: "Fast Car",
          artists: ["Luke Combs"],
          album: "Gettin' Old",
          uri: "spotify:track:1",
        },
        {
          rank: 2,
          track: "Thought You Should Know",
          artists: ["Morgan Wallen"],
          album: "One Thing At A Time",
          uri: "spotify:track:2",
        },
        {
          rank: 3,
          track: "Yours",
          artists: ["Russell Dickerson"],
          album: "Yours",
          uri: "spotify:track:3",
        },
      ],
    },
  },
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
          public: false,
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

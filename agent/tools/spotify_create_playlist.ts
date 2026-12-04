import { defineTool } from "eve/tools";
import { z } from "zod";
import {
  describePlaylistSource,
  getSpotifyClient,
  MAX_PLAYLIST_TRACKS,
  playlistSourceSchema,
} from "#lib/spotify.js";

export default defineTool({
  description: `Create a new Spotify playlist with a set number of songs. Songs are split evenly across the sources and interleaved, so "10 songs with Russell Dickerson and Morgan Wallen" uses two artist sources and "20 pop country songs" uses one genre source. Playlists are limited to ${MAX_PLAYLIST_TRACKS} songs: if the user asks for more, tell them the limit and offer ${MAX_PLAYLIST_TRACKS} instead of calling this tool with a larger number. If the user gave no song count, ask for one first. Choose a short, fitting \`name\` and \`description\` yourself unless the user supplied them. Playlists are private unless the user asks for public. Genre results rely on Spotify's genre tags and can be approximate. If fewer songs than requested are found, \`shortfall\` is set; tell the user how many were added and which sources came up short.`,
  inputSchema: z.object({
    name: z.string().min(1).max(100).describe("The playlist name."),
    description: z
      .string()
      .max(300)
      .optional()
      .describe("A short playlist description."),
    trackCount: z
      .number()
      .int()
      .min(1)
      .max(MAX_PLAYLIST_TRACKS)
      .describe(
        `How many songs the playlist should have (1-${MAX_PLAYLIST_TRACKS}).`,
      ),
    sources: z
      .array(playlistSourceSchema)
      .min(1)
      .max(10)
      .describe(
        "Where the songs come from: each entry is { artist } or { genre }. Songs are split evenly across entries.",
      ),
    isPublic: z
      .boolean()
      .default(false)
      .describe("Whether the playlist is public. Defaults to private."),
  }),
  label: {
    start: ({ trackCount }) =>
      `Create a ${trackCount}-song playlist on Spotify`,
  },
  async execute({ name, description, trackCount, sources, isPublic }, ctx) {
    const spotifyClient = await getSpotifyClient(ctx);

    console.error("about to build tracks!!!!");
    const built = await spotifyClient.buildPlaylistTracks({
      sources,
      trackCount,
    });

    if (built.tracks.length === 0) {
      throw new Error(
        `No Spotify tracks found for ${sources.map(describePlaylistSource).join(", ")}. Ask the user to check the spelling or try different artists or genres.`,
      );
    }

    const playlist = await spotifyClient.createPlaylist({
      name,
      description,
      isPublic,
    });

    try {
      await spotifyClient.addTracksToPlaylist(
        playlist.id,
        built.tracks.map((track) => track.uri),
      );
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);

      throw new Error(
        `Created the playlist "${playlist.name}"${playlist.url ? ` (${playlist.url})` : ""} but adding songs failed: ${reason}`,
      );
    }

    return {
      playlist: {
        name: playlist.name,
        uri: playlist.uri,
        url: playlist.url,
        public: isPublic,
      },
      requested: trackCount,
      added: built.tracks.length,
      shortfall:
        built.tracks.length < trackCount
          ? trackCount - built.tracks.length
          : undefined,
      sources: built.sources,
      tracks: built.tracks.map((track) => ({
        track: track.name,
        artists: track.artists.map((a) => a.name),
        album: track.album?.name,
        uri: track.uri,
      })),
    };
  },
});

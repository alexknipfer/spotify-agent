import { defineTool } from "eve/tools";
import { z } from "zod";
import { getSpotifyClient } from "#lib/spotify.js";

export default defineTool({
  description:
    "Start playing a Spotify playlist from its first song. You can only play a playlist whose URI you already have (from the user or from a playlist you just created). If you do not have one, do not call this tool and do not guess a URI: ask the user which playlist they mean and for its link or URI. Requires a Premium account and an active Spotify device (the user must have Spotify open); if there is none, tell the user to start playing something in the Spotify app and try again.",
  inputSchema: z.object({
    playlistUri: z
      .string()
      .regex(/^spotify:playlist:[A-Za-z0-9]+$/)
      .describe(
        "The playlist URI, e.g. spotify:playlist:37i9dQZF1DXcBWIGoYBM5M.",
      ),
    playlistName: z
      .string()
      .optional()
      .describe("The playlist's name, used only to label the action."),
  }),
  label: {
    start: ({ playlistName }) =>
      playlistName
        ? `Play "${playlistName}" on Spotify`
        : "Play playlist on Spotify",
  },
  async execute({ playlistUri }, ctx) {
    const spotifyClient = await getSpotifyClient(ctx);

    await spotifyClient.playPlaylist(playlistUri);

    return { playing: true, playlistUri };
  },
});

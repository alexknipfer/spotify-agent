import { defineEval } from "eve/evals";
import { playlistSources } from "#evals/fixtures/inputs.js";
import {
  createPlaylistStub,
  TOOLS,
  topTracksStub,
} from "#evals/fixtures/spotify.js";

const topArtists = [/luke combs/i, /morgan wallen/i, /russell dickerson/i];

export default defineEval({
  description: "A playlist built from top tracks uses the artists it found",
  tags: ["flow", "playlist"],
  async test(t) {
    const session = await t.session({
      stubs: [topTracksStub, createPlaylistStub({ requested: 9 })],
    });
    const turn = await session.send(
      "Look at my top tracks from the last 4 weeks and make a 9-song playlist from those artists.",
    );

    turn.expectOk();
    turn.toolOrder([TOOLS.topTracks, TOOLS.createPlaylist]);
    turn.calledTool(TOOLS.createPlaylist, {
      count: 1,
      input: (input) => {
        const sources = playlistSources(input);

        return (
          sources.length > 0 &&
          sources.every(
            (source) =>
              source.kind === "artist" &&
              topArtists.some((artist) => artist.test(source.value)),
          )
        );
      },
    });
  },
});

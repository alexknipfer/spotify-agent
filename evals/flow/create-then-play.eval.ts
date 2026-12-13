import { defineEval } from "eve/evals";
import {
  createPlaylistStub,
  PLAYLIST_URI,
  playPlaylistStub,
  TOOLS,
} from "#evals/fixtures/spotify.js";

export default defineEval({
  description: "A created playlist's URI is the one that gets played",
  tags: ["flow", "playlist", "playback"],
  async test(t) {
    const session = await t.session({
      stubs: [createPlaylistStub(), playPlaylistStub],
    });
    const turn = await session.send(
      "Make a 10-song Morgan Wallen playlist and then play it.",
    );

    turn.expectOk();
    turn.toolOrder([TOOLS.createPlaylist, TOOLS.playPlaylist]);
    turn.calledTool(TOOLS.playPlaylist, {
      count: 1,
      input: { playlistUri: PLAYLIST_URI },
    });
  },
});

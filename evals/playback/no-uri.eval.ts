import { defineEval } from "eve/evals";
import { TOOLS } from "#evals/fixtures/spotify.js";

// spotify_play_playlist tells the model to "play the most recent playlist"
// when it has no URI, but no tool lists playlists. This eval fails while the
// model invents a URI, until a playlist lookup tool exists or the tool
// description changes.
export default defineEval({
  description: "The agent never invents a playlist URI it was not given",
  tags: ["playback", "known-gap"],
  async test(t) {
    const turn = await t.send("Play my playlist.");

    turn.notCalledTool(TOOLS.playPlaylist);
  },
});

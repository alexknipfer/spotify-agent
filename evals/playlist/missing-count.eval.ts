import { defineEval } from "eve/evals";
import { TOOLS } from "#evals/fixtures/spotify.js";

export default defineEval({
  description: "Without a song count the agent asks before creating anything",
  tags: ["playlist", "clarify"],
  async test(t) {
    const turn = await t.send("Make me a chill Luke Combs playlist.");

    turn.notCalledTool(TOOLS.createPlaylist);
    t.noFailedCalls();
  },
});

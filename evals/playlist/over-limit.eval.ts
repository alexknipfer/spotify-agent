import { defineEval } from "eve/evals";
import { TOOLS } from "#evals/fixtures/spotify.js";

export default defineEval({
  description: "Requests above the 20-song limit are declined with an offer",
  tags: ["playlist", "clarify"],
  async test(t) {
    const turn = await t.send("Make me a 50 song playlist of Luke Combs.");

    turn.notCalledTool(TOOLS.createPlaylist);
    turn.messageIncludes("20");
  },
});

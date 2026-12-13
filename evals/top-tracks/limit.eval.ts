import { defineEval } from "eve/evals";
import { TOOLS, topTracksStub } from "#evals/fixtures/spotify.js";

export default defineEval({
  description: "An explicit count is passed through as limit",
  tags: ["top-tracks", "tool-args"],
  async test(t) {
    const session = await t.session({ stubs: [topTracksStub] });
    const turn = await session.send("Give me my top 5 songs.");

    turn.expectOk();
    turn.calledTool(TOOLS.topTracks, { count: 1, input: { limit: 5 } });
  },
});

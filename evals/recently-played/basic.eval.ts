import { defineEval } from "eve/evals";
import { recentlyPlayedStub, TOOLS } from "#evals/fixtures/spotify.js";

export default defineEval({
  description: "Recent listening comes from the tool, not from memory",
  tags: ["recently-played"],
  async test(t) {
    const session = await t.session({ stubs: [recentlyPlayedStub] });
    const turn = await session.send("What did I just listen to?");

    turn.expectOk();
    turn.calledTool(TOOLS.recentlyPlayed, { count: 1 });
    turn.messageIncludes("Hurricane");
  },
});

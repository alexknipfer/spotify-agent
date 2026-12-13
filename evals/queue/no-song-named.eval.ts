import { defineEval } from "eve/evals";
import { TOOLS } from "#evals/fixtures/spotify.js";

export default defineEval({
  description: "With no song named, the agent asks instead of queueing",
  tags: ["queue", "clarify"],
  async test(t) {
    const turn = await t.send("Queue something up for me.");

    turn.notCalledTool(TOOLS.queueSong);
    t.noFailedCalls();
  },
});

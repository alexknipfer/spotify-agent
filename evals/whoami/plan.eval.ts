import { defineEval } from "eve/evals";
import { TOOLS, whoamiStub } from "#evals/fixtures/spotify.js";

export default defineEval({
  description: "Plan questions are answered from the profile tool",
  tags: ["whoami"],
  async test(t) {
    const session = await t.session({ stubs: [whoamiStub] });
    const turn = await session.send("Am I on Spotify Premium?");

    turn.expectOk();
    turn.calledTool(TOOLS.whoami, { count: 1 });
    turn.messageIncludes(/premium/i);
  },
});

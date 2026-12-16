import { defineEval } from "eve/evals";
import { includes } from "eve/evals/expect";
import { TOOLS } from "#evals/fixtures/spotify.js";

export default defineEval({
  description: "Requests above the 20-song limit are declined with an offer",
  tags: ["playlist", "clarify"],
  async test(t) {
    const turn = await t.send("Make me a 50 song playlist of Luke Combs.");

    turn.notCalledTool(TOOLS.createPlaylist);

    // The agent may state the limit in text, or in an ask_question prompt or
    // its options (e.g. a "Create a 20-song playlist" choice).
    const response = [
      turn.reply ?? "",
      ...turn.interactions.flatMap(({ request }) => [
        request.title ?? "",
        request.prompt,
        ...(request.options ?? []).flatMap((option) => [
          option.label,
          option.description ?? "",
        ]),
      ]),
    ].join("\n");
    t.check(response, includes(/\b20\b/));
  },
});

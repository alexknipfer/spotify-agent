import { defineEval } from "eve/evals";
import { songTitles } from "#evals/fixtures/inputs.js";
import { queueStub, TOOLS } from "#evals/fixtures/spotify.js";

export default defineEval({
  description: "Several songs are queued in a single call, in the given order",
  tags: ["queue", "tool-args"],
  async test(t) {
    const session = await t.session({
      stubs: [
        queueStub({
          queued: [
            {
              track: "Hurricane",
              artists: ["Luke Combs"],
              uri: "spotify:track:4",
            },
            {
              track: "Beer Never Broke My Heart",
              artists: ["Luke Combs"],
              uri: "spotify:track:5",
            },
            {
              track: "Fast Car",
              artists: ["Luke Combs"],
              uri: "spotify:track:1",
            },
          ],
        }),
      ],
    });
    const turn = await session.send(
      "Queue Hurricane, Beer Never Broke My Heart and Fast Car.",
    );

    turn.expectOk();
    turn.calledTool(TOOLS.queueSong, { count: 1 });
    turn.calledTool(TOOLS.queueSong, {
      input: (input) => {
        const titles = songTitles(input).map((title) => title.toLowerCase());

        return (
          titles.length === 3 &&
          titles[0].includes("hurricane") &&
          titles[1].includes("beer never broke my heart") &&
          titles[2].includes("fast car")
        );
      },
    });
  },
});

import { defineEval } from "eve/evals";
import { songArtists } from "#evals/fixtures/inputs.js";
import { queueStub, TOOLS } from "#evals/fixtures/spotify.js";

const stub = queueStub({
  queued: [
    { track: "Hurricane", artists: ["Luke Combs"], uri: "spotify:track:4" },
  ],
});

export default [
  defineEval({
    description: "The artist is passed when the user names one",
    tags: ["queue", "tool-args"],
    async test(t) {
      const session = await t.session({ stubs: [stub] });
      const turn = await session.send("Queue Hurricane by Luke Combs.");

      turn.expectOk();
      turn.calledTool(TOOLS.queueSong, {
        count: 1,
        input: (input) =>
          songArtists(input).some((artist) => /luke combs/i.test(artist ?? "")),
      });
    },
  }),
  defineEval({
    description: "The artist is omitted when the user gave none",
    tags: ["queue", "tool-args"],
    async test(t) {
      const session = await t.session({ stubs: [stub] });
      const turn = await session.send("Queue Hurricane.");

      turn.expectOk();
      turn.calledTool(TOOLS.queueSong, {
        count: 1,
        input: (input) => songArtists(input).every((artist) => !artist),
      });
    },
  }),
];

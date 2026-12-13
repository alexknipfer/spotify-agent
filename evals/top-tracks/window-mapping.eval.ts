import { defineEval } from "eve/evals";
import { TOOLS, topTracksStub } from "#evals/fixtures/spotify.js";

const rows = [
  { prompt: "What were my top songs this month?", timeRange: "last_4_weeks" },
  { prompt: "What were my top songs this year?", timeRange: "last_12_months" },
  {
    prompt: "Show me my top songs from the last 6 months.",
    timeRange: "last_6_months",
  },
  {
    prompt: "What have I been listening to the most lately?",
    timeRange: "last_4_weeks",
  },
];

export default rows.map((row) =>
  defineEval({
    description: `"${row.prompt}" uses ${row.timeRange}`,
    tags: ["top-tracks", "tool-args"],
    async test(t) {
      const session = await t.session({ stubs: [topTracksStub] });
      const turn = await session.send(row.prompt);

      turn.expectOk();
      turn.calledTool(TOOLS.topTracks, {
        count: 1,
        input: { timeRange: row.timeRange },
      });
      turn.messageIncludes("Fast Car");
    },
  }),
);

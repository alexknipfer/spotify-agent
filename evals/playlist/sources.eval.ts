import { defineEval } from "eve/evals";
import { playlistSources } from "#evals/fixtures/inputs.js";
import { createPlaylistStub, TOOLS } from "#evals/fixtures/spotify.js";

const rows = [
  {
    prompt: "Make a 10-song playlist with Russell Dickerson and Morgan Wallen.",
    trackCount: 10,
    sources: [
      { kind: "artist", pattern: /russell dickerson/i },
      { kind: "artist", pattern: /morgan wallen/i },
    ],
  },
  {
    prompt: "Make me a 20 song pop country playlist.",
    trackCount: 20,
    sources: [{ kind: "genre", pattern: /country/i }],
  },
  {
    prompt: "Build a 12 song playlist of Taylor Swift.",
    trackCount: 12,
    sources: [{ kind: "artist", pattern: /taylor swift/i }],
  },
] as const;

export default rows.map((row) =>
  defineEval({
    description: `"${row.prompt}"`,
    tags: ["playlist", "tool-args"],
    async test(t) {
      const session = await t.session({
        stubs: [createPlaylistStub({ requested: row.trackCount })],
      });
      const turn = await session.send(row.prompt);

      turn.expectOk();
      turn.calledTool(TOOLS.createPlaylist, {
        count: 1,
        input: (input) => {
          const sources = playlistSources(input);

          return (
            sources.length === row.sources.length &&
            row.sources.every((expected) =>
              sources.some(
                (source) =>
                  source.kind === expected.kind &&
                  expected.pattern.test(source.value),
              ),
            )
          );
        },
      });
      turn.calledTool(TOOLS.createPlaylist, {
        input: { trackCount: row.trackCount },
      });
    },
  }),
);

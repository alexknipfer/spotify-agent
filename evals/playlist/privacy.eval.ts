import { defineEval } from "eve/evals";
import { field } from "#evals/fixtures/inputs.js";
import { createPlaylistStub, TOOLS } from "#evals/fixtures/spotify.js";

export default [
  defineEval({
    description: "Playlists are private unless the user asks for public",
    tags: ["playlist", "tool-args"],
    async test(t) {
      const session = await t.session({ stubs: [createPlaylistStub()] });
      const turn = await session.send("Make a 10-song Luke Combs playlist.");

      turn.expectOk();
      turn.calledTool(TOOLS.createPlaylist, {
        count: 1,
        input: (input) => field(input, "isPublic") !== true,
      });
    },
  }),
  defineEval({
    description: "A public playlist is created only when asked",
    tags: ["playlist", "tool-args"],
    async test(t) {
      const session = await t.session({
        stubs: [createPlaylistStub({ public: true })],
      });
      const turn = await session.send(
        "Make a public 10-song Luke Combs playlist.",
      );

      turn.expectOk();
      turn.calledTool(TOOLS.createPlaylist, {
        count: 1,
        input: { isPublic: true },
      });
    },
  }),
];

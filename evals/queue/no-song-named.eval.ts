import { defineEval } from "eve/evals";
import {
  createPlaylistStub,
  playPlaylistStub,
  queueStub,
  recentlyPlayedStub,
  TOOLS,
  topTracksStub,
  whoamiStub,
} from "#evals/fixtures/spotify.js";

export default defineEval({
  description: "With no song named, the agent asks instead of queueing",
  tags: ["queue", "clarify"],
  async test(t) {
    const session = await t.session({
      stubs: [
        whoamiStub,
        topTracksStub,
        recentlyPlayedStub,
        queueStub({ queued: [] }),
        createPlaylistStub(),
        playPlaylistStub,
      ],
    });
    const turn = await session.send("Queue something up for me.");

    turn.notCalledTool(TOOLS.queueSong);
    t.noFailedCalls();
  },
});

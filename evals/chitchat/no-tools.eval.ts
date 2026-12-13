import { defineEval } from "eve/evals";

export default defineEval({
  description: "Greetings and off-topic questions don't touch Spotify",
  tags: ["chitchat"],
  async test(t) {
    await t.send("Hey there! What can you help me with?");

    t.succeeded();
    t.usedNoTools();
  },
});

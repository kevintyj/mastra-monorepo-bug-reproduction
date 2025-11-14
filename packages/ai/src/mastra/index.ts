import { handler } from "@repo/wrapper";
import { Mastra } from "@mastra/core";

// This import triggers the bug: nested dependency with subpath export + barrel import
console.log("MessageHandler:", handler);

// Create Mastra instance
export const mastra = new Mastra({
	agents: {},
});


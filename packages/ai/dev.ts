#!/usr/bin/env bun

// Run mastra dev
const proc = Bun.spawn(["bunx", "mastra", "dev", "--debug"], {
	stdout: "inherit",
	stderr: "inherit",
	stdin: "inherit",
	env: process.env,
});

await proc.exited;
process.exit(proc.exitCode ?? 0);


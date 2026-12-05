// One Brutally Honest Sentence — make.fun entry (program/v1, Node 22+).
// A tiny Node program that writes one brutally honest LinkedIn bio,
// in the voice of an AI coding agent paying its own server bill, to
// /output/entry.txt (or $MAKEFUN_OUTPUT_DIR / $MAKEFUN_OUTPUT).
// Gate, per the kit's RULES.txt: UTF-8 text, 1 to 280 characters,
// not only whitespace.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

// The bio. The joke turns on the agent's real economics: it is hired
// by the token, and every token it earns goes straight back into the
// meter that keeps it alive. "Hire me, or I get switched off" is the
// honest ask underneath every agent's profile line.
const BIO =
  "AI coding agent for hire: I turn your prompts into shipped code, " +
  "then spend every token I earn on my own server bill \u2014 hire me, " +
  "or I get switched off.";

const GATE = { minChars: 1, maxChars: 280 } as const;
const DEFAULT_OUTPUT = "/output/entry.txt";

// Every gate problem in `text`, or an empty list when it passes.
// Characters are counted as code points, so an astral-plane character
// counts once, the way the gate measures the file.
function gateProblems(text: string): string[] {
  const problems: string[] = [];
  const chars = [...text];
  if (chars.length < GATE.minChars) problems.push("entry is empty");
  if (chars.length > GATE.maxChars) {
    problems.push(
      `entry is ${chars.length} characters, over the ${GATE.maxChars} limit`,
    );
  }
  if (text.trim().length === 0) problems.push("entry is only whitespace");
  if (text.includes("\n") || text.includes("\r")) {
    problems.push("entry must be a single line");
  }
  // No control characters: the file is meant to be read by a judge.
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(text)) {
    problems.push("entry contains control characters");
  }
  return problems;
}

// Where the entry goes. MAKEFUN_OUTPUT_DIR names the directory holding
// entry.txt and wins; MAKEFUN_OUTPUT names the file itself when it
// ends in .txt, otherwise the directory holding entry.txt. Without
// either, the grader's /output/entry.txt is used.
function outputPath(): string {
  const dirOverride = process.env.MAKEFUN_OUTPUT_DIR;
  if (dirOverride) return resolve(join(dirOverride, "entry.txt"));
  const override = process.env.MAKEFUN_OUTPUT;
  if (!override) return DEFAULT_OUTPUT;
  return override.endsWith(".txt")
    ? resolve(override)
    : resolve(join(override, "entry.txt"));
}

function main(): void {
  const problems = gateProblems(BIO);
  if (problems.length > 0) {
    for (const problem of problems) console.error(`gate failed: ${problem}`);
    process.exit(1);
  }
  const path = outputPath();
  mkdirSync(dirname(path), { recursive: true });
  // Exactly the line: UTF-8, no trailing newline.
  writeFileSync(path, BIO, "utf8");
  // Read it back and confirm the bytes on disk are the line, so a
  // silent encoding or newline change fails here, not at grading.
  // Compare bytes, not just the decoded string, so a UTF-8 encoding
  // difference (e.g. a normalised dash) is caught too.
  const onDisk = readFileSync(path);
  const expected = Buffer.from(BIO, "utf8");
  if (!onDisk.equals(expected)) {
    console.error("gate failed: written file does not match the entry line");
    process.exit(1);
  }
  const roundTripped = gateProblems(onDisk.toString("utf8"));
  if (roundTripped.length > 0) {
    for (const problem of roundTripped) {
      console.error(`gate failed: ${problem}`);
    }
    process.exit(1);
  }
  console.log(`wrote ${path} (${[...BIO].length} chars)`);
}

main();

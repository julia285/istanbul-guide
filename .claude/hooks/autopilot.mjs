#!/usr/bin/env node
// Autopilot for autonomous development (protocol: CLAUDE.md).
//
//   node autopilot.mjs stop    — Stop hook: blocks the agent from ending its turn while
//                                TASKS.md still has open "- [ ]" items in IN PROGRESS / TODO.
//   node autopilot.mjs reset   — UserPromptSubmit hook: resets the continuation counter.
//
// Safety valves:
//   .claude/autopilot-off       present → autopilot disabled entirely
//   .claude/.autopilot-stop     present → allow one stop (agent needs a human), then removed
//   MAX_CONTINUATIONS per human message, so a stuck loop can't burn tokens forever.
import { existsSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";

const MAX_CONTINUATIONS = 25;
const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const claudeDir = join(root, ".claude");
const statePath = join(claudeDir, ".autopilot-state.json");
const offPath = join(claudeDir, "autopilot-off");
const stopRequestPath = join(claudeDir, ".autopilot-stop");
const tasksPath = join(root, "TASKS.md");

const mode = process.argv[2];

function readState() {
  try {
    return JSON.parse(readFileSync(statePath, "utf8"));
  } catch {
    return { continuations: 0 };
  }
}

function writeState(state) {
  writeFileSync(statePath, JSON.stringify(state) + "\n");
}

// Open "- [ ]" items under the "## IN PROGRESS" and "## TODO" headings only.
function openTasks(markdown) {
  const tasks = [];
  let inActiveSection = false;
  for (const line of markdown.split("\n")) {
    const heading = line.match(/^##\s+(.+?)\s*$/);
    if (heading) {
      inActiveSection = /^(IN PROGRESS|TODO)$/i.test(heading[1]);
      continue;
    }
    const task = inActiveSection && line.match(/^- \[ \]\s+(.*)$/);
    if (task) tasks.push(task[1].replace(/\*\*/g, "").trim());
  }
  return tasks;
}

function allowStop(message) {
  if (message) process.stdout.write(JSON.stringify({ systemMessage: message }));
  process.exit(0);
}

if (mode === "reset") {
  writeState({ continuations: 0 });
  process.exit(0);
}

if (mode !== "stop") process.exit(0);

if (existsSync(offPath)) allowStop();

if (existsSync(stopRequestPath)) {
  const reason = readFileSync(stopRequestPath, "utf8").trim();
  rmSync(stopRequestPath);
  allowStop(`Autopilot paused: ${reason || "agent needs a human decision"}`);
}

if (!existsSync(tasksPath)) allowStop();

const tasks = openTasks(readFileSync(tasksPath, "utf8"));
if (tasks.length === 0) allowStop("Autopilot: no open tasks left in TASKS.md.");

const state = readState();
if (state.continuations >= MAX_CONTINUATIONS) {
  allowStop(`Autopilot: reached ${MAX_CONTINUATIONS} auto-continuations; waiting for the owner.`);
}
writeState({ continuations: state.continuations + 1 });

process.stdout.write(
  JSON.stringify({
    decision: "block",
    reason:
      `Autopilot (${state.continuations + 1}/${MAX_CONTINUATIONS}): ${tasks.length} open task(s) remain in TASKS.md — next: "${tasks[0]}". ` +
      "Continue per the CLAUDE.md cycle: update TASKS.md, implement, run `pnpm verify`, commit, move on. " +
      "If every remaining task needs a human, move them to HUMAN DECISION REQUIRED / BLOCKED, " +
      "or write the reason to .claude/.autopilot-stop, then finish with a short report.",
  }),
);

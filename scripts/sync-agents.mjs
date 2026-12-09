#!/usr/bin/env node
// One source for agent profiles: .claude/agents/*.md (Claude Code).
// This writes the same profiles for Codex into .codex/agents/*.toml so both teams follow the same rules.
//   npm run agents
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";

const src = ".claude/agents";
const out = ".codex/agents";
mkdirSync(out, { recursive: true });
for (const file of readdirSync(src).filter((f) => f.endsWith(".md"))) {
  const text = readFileSync(`${src}/${file}`, "utf8");
  const m = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`${file}: missing front matter`);
  const meta = Object.fromEntries(m[1].split("\n").map((l) => [l.slice(0, l.indexOf(":")).trim(), l.slice(l.indexOf(":") + 1).trim()]));
  const body = m[2].trim().replaceAll("`CLAUDE.md` (or `AGENTS.md`)", "`AGENTS.md` (or `CLAUDE.md`)").replaceAll('"""', '\\"\\"\\"');
  const toml = `name = ${JSON.stringify(meta.name)}\ndescription = ${JSON.stringify(meta.description)}\n\ndeveloper_instructions = """\n${body}\n"""\n`;
  writeFileSync(`${out}/${meta.name}.toml`, toml);
  console.log(`${out}/${meta.name}.toml`);
}

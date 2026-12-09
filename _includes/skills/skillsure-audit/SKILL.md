---
name: skillsure-audit
description: "Checks a skill folder against Anthropic's latest skill-authoring rules (name and description limits, a third-person description that says when to use it, a SKILL.md body under 500 lines and about 5k tokens, references one level deep with contents lists, no missing bundled files, no dated wording) and brings a failing skill into line by cutting, moving detail to reference files, or splitting it into separate skills. Re-reads Anthropic's guide when its saved copy is over a month old. Use when asked \"is this skill too long\", \"check my SKILL.md\", \"lint this skill\", \"does this follow Anthropic's guide\", \"split this skill\", \"refresh the skill rules\", or right after writing, merging or editing any skill."
---

# SkillSure Audit

A skill's description loads in every session and its body loads every time it fires, so a bloated or vague skill taxes every conversation it touches. This skill checks skills against Anthropic's published rules and fixes what fails.

## The rules

Summary of `references/rules-snapshot.md`, which holds the full list, the source pages and the date they were last checked.

| Part | Rule |
|---|---|
| `name` | 1-64 characters: lowercase letters, digits, hyphens. No XML tags. No "anthropic" or "claude". Not vague (`helper`, `utils`, `tools`) or generic (`documents`, `data`, `files`). Gerund form preferred (`processing-pdfs`); noun phrases are fine. |
| `description` | Exactly one; non-empty, at most 1,024 characters, no XML tags, third person ("Processes X", never "I can" or "You can"). Says what the skill does and when to use it, with the words users actually type. |
| Body | Under 500 lines and under about 5k tokens. Long lines count, so check both. |
| References | Linked straight from SKILL.md, one level deep. Over 100 lines: a contents list at the top. Named for what's in them. |
| Content | No dated wording. One term per concept. Concrete examples. A default rather than many options. Nothing Claude already knows. Forward slashes in paths. Every file SKILL.md names exists. |
| Scripts | Used for exact, repeatable steps; handle their own errors; no unexplained constants; required packages listed. SKILL.md says whether to run a script or read it. |

## Workflow

0. **Check the rules are current.** Read the "Last checked" date at the top of `references/rules-snapshot.md`. If it is more than 30 days before today, or the user asks to refresh, follow "Refreshing the rules" below before checking anything.
1. **Lint.** Run `scripts/lint_skill.py` on every skill folder in scope:

   ```bash
   python3 scripts/lint_skill.py <skill-folder> [<skill-folder> ...]
   ```

   It prints PASS or FAIL per skill, then each failure, each warning, and, for a body near or over the limit, the size of every `##` section. Standard library only (uses PyYAML if installed).
2. Fix every FAIL. Fix every warning unless you can say in one line why it doesn't apply.
3. Check what the script can't see: terms used consistently, nothing Claude already knows, examples concrete, workflow steps in order, a description naming the phrases that should trigger it, and the content, scripts and testing rules in `references/rules-snapshot.md`.
4. Rerun until it passes. Report each skill's lines and tokens before and after, and what changed.

## Refreshing the rules

1. Fetch both source pages listed in `references/rules-snapshot.md` with the web-fetch tool, asking for every concrete, checkable rule with its exact numbers.
2. Compare them with the snapshot, rule by rule. List what is new, changed or removed, quoting the page for each.
3. If nothing changed: update only the "Last checked" date and say so.
4. If something changed: update the snapshot, the rules table above, and the matching constant or check in `scripts/lint_skill.py` (the snapshot's last table says where each rule lives). Run the script on this skill's own folder to confirm it still passes, then deliver the whole updated skill folder to the user and list each rule that changed.
5. If a page can't be fetched, say which and keep the old snapshot; never guess at changes.

## When a skill doesn't fit

Work down this ladder and stop at the first rung that passes:

1. **Cut.** Remove repeated rules, generic advice the model already follows, history and changelog text, and long prose that a short list would cover.
2. **Move to reference files.** Move whole sections, word for word, to files under `references/` named for the situation they serve, each linked from SKILL.md with a line saying when to read it. Exact procedures go to `scripts/`, and SKILL.md says to run them. The body keeps the workflow, the decisions and the gotchas. Check afterwards that every original line landed somewhere.
3. **Split into separate skills.** Split when the body still won't fit, when the skill does two jobs users ask for separately, or when the host can't save bundled files. Cut along jobs, not headings. Each part gets its own name, description and trigger phrases and works alone. Lint every part.

Before rung 2, find out how the host saves skills: some accept a packaged folder (a `.skill` zip with SKILL.md plus its files), others only a single SKILL.md. A SKILL.md that links to files the user never receives is broken.

## Gotchas

- A body of 300 very long lines can be 9k tokens. The line count alone passes it; the token check catches it.
- Merging descriptions by concatenation pushes past 1,024 characters and blurs the trigger. Write one description for the merged job.
- A table of contents more than about 20 lines down doesn't count as being at the top.
- A plugin's agents and commands often point into sibling skills' folders. That isn't a missing file if the target exists inside the plugin.
- Paths under `assets/` are often files in the user's project that a script creates. The script only warns on them; confirm which they are.
- After moving sections to references, test that the skill still reads the right file at the right moment: a pointer line that is too vague means the file never gets opened.

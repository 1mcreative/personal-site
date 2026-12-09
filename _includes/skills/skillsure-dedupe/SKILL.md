---
name: skillsure-dedupe
description: "Audits installed skills (account skills, plugin skills and commands, or a local skills folder) for redundancy (exact duplicates, overlapping jobs, superseded versions, advice the model already follows), merges or retires them without losing unique content, and checks every merged skill against Anthropic's authoring rules, splitting it when it won't fit. Use when asked to \"clean up my skills\", \"remove duplicate skills\", \"which skills overlap\", \"merge these skills\", \"too many skills\", \"audit my skill library\", \"is this skill too long\", or when several skills claim the same job and fire on the wrong prompts."
---

# SkillSure Dedupe

Every installed skill's description sits in every session, and two skills claiming one job make routing unpredictable. But a redundant skill can still hold something nothing else has. The goal: fewer skills, no lost capability.

## What "redundant" means here

Four kinds, from easiest to hardest to prove:

1. **Exact duplicate**: the same body installed twice (two plugins, or account and plugin). Keep one copy.
2. **Superseded version**: `x` beside `x-v1`, `x-slim`, `x-legacy`. Usually keep the newer one, but a "slim" variant may serve a smaller budget on purpose: then keep both, with a note.
3. **Overlapping job**: different skills that would fire on the same prompt. The most common kind, and the one the script finds worst, since they often use different words. Ask: would a user ever want one and not the other? If yes, they are siblings (Instagram captions vs LinkedIn posts) and need sharper descriptions, not removal. If no, merge.
4. **Already built in**: generic advice the model follows unprompted ("write clean code", "be concise"). Candidates only: retire after a typical prompt run without the skill comes out just as good. Tooling, scripts, house conventions and domain facts are never "built in".

## Workflow

### 1. Inventory

Run `scripts/inventory.py` (Python 3 standard library; uses PyYAML if installed). It reads every SKILL.md, plugin command and agent in the usual install locations plus any folder you pass (stage a folder on the user's computer first, or run the script there):

```bash
python3 scripts/inventory.py [LOCAL_SKILLS_FOLDER ...] --out <workdir>
```

`inventory.json` has every entry. `candidates.md` has the **candidate pairs** (identical bodies, same names, version suffixes, identical bundled files, overlapping wording), skills that are **possibly broken** (they name files that aren't there; verify, and a broken skill loses a tie), and who is **named by other skills** (step 3 needs it).

What actually loads is the skill listing in this session, not the disk: anything listed but not inventoried came from somewhere the script didn't look.

### 2. Cluster by job

The pairs are leads: they catch copies and miss same-job skills worded differently. Read every description and group entries by job ("humanize prose", "frontend visual design"). Open bodies only for clusters of two or more.

### 3. Decide each cluster

Open every SKILL.md in the cluster, plus its references and scripts, and give each member one verdict:

- **Keep**: the best owner of the job, or a sibling with a distinct job.
- **Merge into X**: redundant, but holds something X lacks (a gotcha, a script, an example, a domain rule). List exactly what moves.
- **Retire**: redundant and holds nothing X lacks.
- **Fix description**: distinct job, but its description overlaps a sibling's enough to misroute. Give the sharper wording.

Pick the survivor on substance: tooling or references the others lack, then more specific and correct instructions, then a narrower accurate description, then the user's own skill over a third-party one. Length is not quality.

Before marking anything Retire, check what depends on it: skills that name it (the script's list, plus a grep for prose mentions), a command that wraps it, a scheduled task or hook. Repoint dependents to the survivor in the same change.

Reading proposes a verdict; tests confirm it. Before any Merge or Retire is final, test every skill in the cluster (step 6). A verdict the tests haven't backed is labelled "untested" in the report.

### 4. Report

Write the report for the user to act on, in this order:

1. Title and one line: "<N> → <M> entries, about <K> fewer description characters per session if approved."
2. Decision table: Cluster (job) | Keep | Merge in | Retire | Fix description.
3. Per cluster: each skill's verdict with one or two sentences of evidence, and exactly what moves in each merge.
4. "Can't be removed from here": plugin skills that go only with their plugin, system skills, and the user's options.
5. "Left alone": look-alikes that do distinct jobs, and why.

Save it as a document (an artifact if offered, else markdown) and show the table in the reply.

### 5. Wait for the user's yes

Stop and ask which verdicts to apply. A request that already named what to remove, or approved your recommendations in advance, counts as approval for those items.

### 6. Apply one change at a time, tested before and after

Never merge or remove several skills in one go, even when the user approves them all at once: say you'll do them one at a time, then do it. For each single change (one merge, or one removal):

1. **Test before.** If the `skillsure-test` skill is installed, follow it. If not: on real inputs from the web (with source URLs; never invented), run each skill in the change on at least two positive cases, one edge case and one negative case (out of scope, or missing data it must not invent), plus two prompts that should route to it and two near-misses that shouldn't. Give every unique gotcha or rule its own test. Write each check before running it.
2. **Decide from the results.** Merge or retire only if the survivor passes, or will once the merge lands, every test the candidate passes. If the tests show distinct jobs, the verdict changes to Keep or Fix description. Tell the user.
3. **Make the one change.** Merges come first, so nothing is retired before its content has a home. Place moved content where it belongs in the survivor, not appended as a block, and pass the survivor through step 7.
4. **Test after.** Rerun the same tests, unchanged, on the survivor and the new listing. Any test that passed before and fails now blocks everything: undo or fix, then retest.
5. **Log it**, then start the next change.

Where each skill lives decides how it's removed (`references/removal-by-host.md`):

- **Skills on a local folder**: move retired skill folders into `_retired/<name>/` beside them with a one-line `RETIRED.md` (date, reason, where its content went). Never delete; the user empties `_retired/` when they are sure.
- **Account skills**: the files on disk are a read-only cache. Deliver merged survivors through the host's skill-proposal tool; name the skills for the user to turn off.
- **Plugin skills** go only with their plugin: offer uninstalling it, customizing it, or fixing descriptions.

Finish with what changed, what the user still has to click, and how to undo it.

### 7. Quality gate for every merged skill

A merge that bloats the survivor or blurs its trigger costs more than the duplicate it removed. Before anything is retired, every skill you wrote or rewrote (a survivor, a split part, a description fix) must meet Anthropic's skill-authoring rules. If the `skillsure-audit` skill is installed, use it on each one and follow its fixes. If not, check by hand:

- `name`: 1-64 lowercase letters, digits and hyphens, no "anthropic" or "claude".
- `description`: at most 1,024 characters, third person, saying what it does and when to use it. Write one description for the merged job; don't concatenate the old ones.
- Body: under 500 lines and about 5k tokens (roughly 20,000 characters).
- References: linked straight from SKILL.md, one level deep, with a contents list past 100 lines. Every file SKILL.md names exists.

When the merged skill doesn't fit, take the first of these that works: cut what the sources said twice and what the model already knows; move detail that only some tasks need into reference files; split it into separate skills along jobs (not headings), each with its own name, description and triggers, each working without the others installed. Split too when the host saves only a single SKILL.md and the content won't fit in one. Report the before and after size of every skill you wrote.

## Gotchas

- Copies that never load are not duplicates: mirrors plugins ship for other agents (`.agents/`, `.opencode/` inside a plugin), older synced generations (`impeccable/` beside `impeccable~g2/`), and deleted ones in the plugins `.trash/`. The script skips them; don't add them back by hand.
- Shared bundled files alone aren't redundancy (docx, pptx and xlsx carry the same office tooling on purpose). A skill whose every reference is a copy of one inside a broader skill (slides inside design) is.
- "Same skill in account and plugin" can be two real installs or one seen twice. The listing settles it.
- A command named like a skill is usually its thin wrapper. Retire both or neither.
- Platform siblings (`ig-*` and `li-*`) score high by design. Their shared helper (a humanizer) may still be a real merge candidate.
- Host system skills usually can't be removed; fix overlaps on the user's side.
- Overlap scores reward shared vocabulary, not shared jobs. Never skip step 2 because the script found few pairs.
- Removing a skill often moves its prompts to a third skill (a plugin) instead of the survivor. Rerun the routing tests after every removal; the usual fix is a phrase in the survivor's description, tested before the user saves it.
- A merge can break something the survivor did before: carrying over a "keep what's there" rule once made it keep Lorem ipsum placeholder copy too. Rerun the survivor's own tests, not just the candidate's.
- If the user removes a skill before it was tested, test the cached copy right away and say what it held, so they can decide whether to restore it.
- Before calling a result a regression, recheck the grading of both runs: a grader that misses something on one side invents a difference. When a single run is ambiguous, run both versions again under the same check.

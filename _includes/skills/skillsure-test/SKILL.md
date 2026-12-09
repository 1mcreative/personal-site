---
name: skillsure-test
description: "Tests installed skills before and after any merge, removal or rewrite, using real test data found on the web, positive, negative and edge-case scenarios, and routing checks, then compares the two runs so a change ships only if nothing that worked before breaks. Use when asked to \"test this skill\", \"test before merging\", \"will removing this skill break anything\", \"regression test my skills\", \"does the merged skill still work\", or whenever skills are about to be merged, retired or rewritten."
---

# SkillSure Test

A skill change is safe only if everything the old skills did still works afterwards. This skill builds one test suite per change, runs it before the change and again after, and blocks the change on any regression.

## Rules that don't bend

- **Real test data.** Find inputs on the web that match the skill's job (a published annual report for a PDF summarizer, a public dataset for a CSV skill, a real AI-written article for a humanizer, a sample GST invoice for an invoice extractor). Keep the source URL with every input. Never invent test data and present it as real. If nothing suitable can be found or fetched, say so and ask the user for samples; a made-up input may only appear when labelled as synthetic.
- **One change per suite.** Test, make exactly one merge or one removal, retest, compare. Only then start the next change. A request to remove several skills at once is still done one at a time, with a full test cycle between each.
- **The same suite twice.** The after-run reuses the exact inputs and checks of the before-run. Changing a test after seeing the after-run voids the comparison.
- **Write each check before running it.** A check states what a correct result contains, for example "lists revenue as Rs 2,413 crore from page 4", not "looks good".

## Build the suite

For each skill the change touches, cover every kind:

| Kind | What it proves | How many |
|---|---|---|
| Positive | The skill does its main job on typical real input | 2 or more |
| Edge | It copes with messy real input: scanned pages, huge files, mixed languages, missing fields | 1 or more |
| Negative | It refuses or hands off input outside its job, and doesn't invent missing data | 1 or more |
| Should trigger | A realistic user prompt routes to this skill | 2 or more |
| Should not trigger | A near-miss prompt (same keywords, different job) routes elsewhere | 2 or more |

Cover each unique thing a skill holds: every gotcha, script and domain rule gets at least one test that would fail without it. Those tests are what prove whether a merge kept its content.

For the trigger tests, give a fresh reviewer (a subagent, if available) the full list of skill names and descriptions as they will stand, plus the prompt, and ask which one skill it would load. Run them against the listing before the change and again against the listing after it.

Save the suite as `tests.json`: a list of objects with `id`, `kind`, `skill`, `prompt`, `input` (file path or text), `source_url` and `check`.

## Run it

1. **Before.** Run every test with the skills as they are. Use a separate subagent per test where available, given only the skill under test, so results don't leak between runs. Record `before.json`: a list of `{"id", "passed", "evidence"}`.
2. **Decide.** A skill is redundant only if the survivor passes every test the candidate passes, either already or once the candidate's unique content is merged in. If the candidate passes a test the survivor can't, the merge must carry that content over, or both stay.
3. **Change.** Make the one change.
4. **After.** Rerun the same suite against the changed skills, and the trigger tests against the new listing. Tests that targeted a retired skill now run on its survivor. Record `after.json`.
5. **Compare.** Run `scripts/compare_runs.py` (Python 3 standard library):

   ```bash
   python3 scripts/compare_runs.py before.json after.json
   ```

   It prints REGRESSED for any test that passed before and fails now, and NOT RERUN for any test missing from the after-run, and exits 1 if there are any. On a STOP, undo the change or fix the survivor, then rerun. Never move on to the next change with a regression open.

## Report

For every change, give: the suite (counts by kind, with the data sources), the before and after pass counts, every regression and how it was fixed, and the verdict. Keep `tests.json`, `before.json` and `after.json` beside the report so the user can rerun them.

## Gotchas

- A single happy-path test says nothing about a merge. The negative and edge tests catch the gotchas that get lost.
- Web pages change. Save fetched inputs as files when they're first used, and test from the saved copies.
- If the shell can't download a binary (a PDF), use the web-fetch tool's extracted text and note that the test ran on text, not the file.
- A trigger test failing after a merge often means the merged description dropped a phrase users actually type. Fix the description; don't drop the test.

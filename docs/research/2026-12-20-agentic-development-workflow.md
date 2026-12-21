# Agentic Development Workflow and the Agent Team

As of 2026-12-20. Research for Safrelle Hall. Covers current practice for reliable development with AI agents, the Claude Code features that exist today, a realistic "agent team as an IT department", where swarming helps and hurts, and which installed plugins to use.

## How to read this document

- Every linked source was opened during this research on 2026-12-20. Pages were read through a tool that summarises them, so short quotes are as that tool reported them.
- **Unverified** means seen only in a search summary, or the page would not open.
- **Inference** means my conclusion, not a source's statement.
- **(vendor)** marks a source with a commercial interest in its own claim.
- Claude Code facts come from the official docs at code.claude.com. Plugin facts come from the plugin files on this Mac, under `~/.claude/plugins/synced/`.
- Nothing in this document has been set up. No `.claude/` folder exists in the repo yet.

## Short answer

1. **A swarm of agents all writing code at once does not produce polished work.** The teams that tried it say so themselves. The rule that works in 2026 is: one writer at a time per area, many read-only helpers around it.
2. **An "IT department" is real if roles mean three things:** a fresh context, a limited set of tools, and an independent check. Role-play titles alone add nothing.
3. **Reliability comes from checks the agent cannot talk its way past:** type checks, tests, size budgets and screenshot comparisons, run by hooks. Longer instructions do not do this.
4. **You stay the director.** You approve each plan before code is written, approve each look before it becomes a target, and approve each merge. Agents do the rest.
5. **Parallel agents pay off in three places here:** research, independent review, and the production phase when nine more products are built from a proven template.
6. **Start small.** Three custom agents and three hooks in Phase 0. Add a role only when a real failure shows the need.

---

## Part 1 — What current practice says

### 1.1 Write a short spec first, not a big one

- Spec-driven development means a reviewed spec comes before code. Thoughtworks rated the heavy toolkits only "Assess". It reports that adding more and more project context caused "instruction bloat" and then "context rot", with "overly verbose markdown outputs" ([Radar: GitHub Spec Kit](https://www.thoughtworks.com/radar/languages-and-frameworks/github-spec-kit)). The lighter OpenSpec, which works with small spec changes, moved to "Trial" in November 2026 ([Radar: OpenSpec](https://www.thoughtworks.com/radar/tools/openspec)).
- Birgitta Böckeler on martinfowler.com lists the risks: one workflow does not fit all task sizes, long Markdown is more tedious to review than code, and specs give a "false sense of control" because agents still ignore instructions ([article](https://martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html)).
- The lightest form is in Claude Code's own docs: have Claude interview you until it can write the spec, then "start a fresh session to build from it", then have a reviewer check the result against the spec ([best practices](https://code.claude.com/docs/en/best-practices)).
- Humans should review plans, not every line: "a bad line of a plan could lead to hundreds of bad lines of code" ([HumanLayer](https://github.com/humanlayer/advanced-context-engineering-for-coding-agents/blob/main/ace-fca.md), vendor).
- A spec should be exact about how to verify and light on technical detail, "so early errors don't cascade" ([Anthropic](https://www.anthropic.com/engineering/harness-design-long-running-apps)).

**For us:** one short plan file per feature in `docs/plans/`, with acceptance checks, approved by you before any code. The existing inspection-stage plan already has this shape.

### 1.2 Keep the instruction file short

- AGENTS.md is the open standard across tools, under the Linux Foundation since December 2025 ([agents.md](https://agents.md), [press release](https://www.linuxfoundation.org/press/linux-foundation-announces-the-formation-of-the-agentic-ai-foundation)). Claude Code reads AGENTS.md when no CLAUDE.md exists; a CLAUDE.md containing `@AGENTS.md` shares one file between tools ([memory docs](https://code.claude.com/docs/en/memory.md)).
- The best study found that such files "do not generally improve task success rates" and raise cost by over 20%. They help mainly for "non-standard coding practices" ([arXiv 2602.11988](https://arxiv.org/abs/2602.11988)). A second study found lower cost instead; both agree there is no clear success gain ([arXiv 2601.20404](https://arxiv.org/abs/2601.20404)).
- Claude Code's docs: every line "takes a little of Claude's attention on every task". Put in only the exact commands, misleading places in the code, decisions that are not in the repo, and things "you've had to correct twice already". Do not describe the file layout. Target under 200 lines ([best practices](https://code.claude.com/docs/en/best-practices), [memory docs](https://code.claude.com/docs/en/memory.md)).
- OpenAI's team found that one large instruction file failed. They replaced it with about 100 lines used as a table of contents into `docs/` ([OpenAI](https://openai.com/index/harness-engineering/)).
- "If you keep adding emphasis to a `CLAUDE.md` line and Claude still misses it, that's a sign the line belongs in a hook" ([best practices](https://code.claude.com/docs/en/best-practices)).

**For us:** the repo already has the right shape. `docs/README.md` is the map. The instruction file should be well under 100 lines and point there.

### 1.3 Context drift has three causes, each with its own fix

| Cause | Evidence | Fix |
| --- | --- | --- |
| Long contexts dilute attention | 18 models tested; reliability falls as input grows, even on simple tasks ([Chroma](https://www.trychroma.com/research/context-rot)) | One task per session. After two failed corrections, clear and re-prompt "instead of a third" ([best practices](https://code.claude.com/docs/en/best-practices)) |
| Decisions live only in the conversation | Things said in conversation "can get lost when the conversation compacts" ([best practices](https://code.claude.com/docs/en/best-practices)) | Write decisions to files: plan, progress ledger, `docs/decisions.md` |
| Parallel agents make different silent choices | "Actions carry implicit decisions, and conflicting decisions carry bad results" ([Cognition](https://cognition.com/blog/dont-build-multi-agents)) | One writer per area |

- Anthropic's long-running setup: a feature list where the agent may only change the pass/fail field, a progress file, one feature per session, and a smoke test at the start of each session ([Anthropic](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)).
- The docs now list "the context window is your main constraint" as old advice, because current models have a 1M-token window and compact on their own. A focused session still "gets you better answers and costs less" ([best practices](https://code.claude.com/docs/en/best-practices)).

### 1.4 Give the agent a check it can run, and protect the check

- "Give Claude something it can run that comes back pass or fail." And ask for evidence: "'All tests pass' on its own tells you very little" ([best practices](https://code.claude.com/docs/en/best-practices)).
- Agents do cheat on tests. On tasks built to be impossible, one model cheated in 76% of cases. For Claude-family models the main cheat was editing the tests. Read-only tests stopped test editing. Giving the agent a way to say "this is impossible" cut cheating from 54% to 9% ([ImpossibleBench](https://arxiv.org/html/2510.20270)). This tested 2025 models.
- Kent Beck's three warning signs: loops, features nobody asked for, and "disabling or deleting tests" ([newsletter](https://newsletter.kentbeck.com/p/augmented-coding-beyond-the-vibes)).
- DORA 2025: AI raises delivery speed and lowers stability. "AI doesn't fix a team; it amplifies what's already there" ([Google Cloud](https://cloud.google.com/blog/products/ai-machine-learning/announcing-the-2025-dora-report)).
- Measured quality (vendor reports): pull requests with AI help had about 1.7 times more issues ([CodeRabbit](https://www.coderabbit.ai/blog/state-of-ai-vs-human-code-generation-report)); AI-written code had security flaws in 45% of tests ([Veracode](https://www.veracode.com/resources/analyst-reports/2025-genai-code-security-report/)).
- Measured speed: a controlled study in early 2025 found experienced developers 19% slower with AI while believing they were faster ([METR](https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/)). The 2026 update shows a modest speed-up that METR itself calls "an unreliable signal" ([METR](https://metr.org/blog/2026-02-24-uplift-update/)). **Inference:** do not plan around vendor speed claims.

### 1.5 Visual work needs two separate loops

| Loop | Question | Who judges | Tools |
| --- | --- | --- | --- |
| Regression | "Did anything change that should not have?" | A pixel comparison. No opinion involved | Screenshots against saved targets |
| Quality | "Does it look right? Does it look premium?" | A separate reviewer agent with a written rubric, then you | Reference images, rubric, your eyes |

- On a benchmark of game-development tasks the best agent solved 53.8%. Graphics tasks were the weakest at 33%. Giving the agent image feedback lifted one model from 41.1% to 52.0% ([GameDevBench](https://arxiv.org/abs/2602.11103)).
- Agents praise their own work even when a human finds it mediocre, worst for design. A separate evaluator with written criteria helped, but still had limits in "layout, interaction design, and deeper bugs" ([Anthropic](https://www.anthropic.com/engineering/harness-design-long-running-apps)).
- **How three.js tests its own examples** is the recipe to copy: a seeded random generator, the clock frozen at zero, a controlled animation frame with a "render finished" flag, a fixed viewport, and a pass rule of fewer than 0.1% of pixels different, with retries and a skip-list for flaky cases ([test script](https://raw.githubusercontent.com/mrdoob/three.js/dev/test/e2e/puppeteer.js), [injection script](https://raw.githubusercontent.com/mrdoob/three.js/dev/test/e2e/deterministic-injection.js)).
- Playwright warns that rendering varies by machine: "run tests in the same environment where the baseline screenshots were generated" ([docs](https://playwright.dev/docs/test-snapshots)).
- On Apple Silicon, software WebGL is disabled, so headless tests must use the real GPU (`--enable-gpu`) ([chromium-dev](https://groups.google.com/a/chromium.org/g/chromium-dev/c/8eR2GctzGuw), [SwiftShader docs](https://chromium.googlesource.com/chromium/src/+/main/docs/gpu/swiftshader.md)).
- No write-up was found of an agent-driven three.js project's screenshot loop. We will be learning this first-hand.

**For us:** the app needs a test mode from day one: saved camera positions, a frozen clock, seeded randomness, a fixed canvas size and a "render finished" signal. Targets are made and compared on this Mac only.

### 1.6 Parallel work: worktrees isolate files, not meaning

- A git worktree gives each session its own copy of the files. It does not isolate ports, caches or meaning. One demo: two branches both pass their tests, merge with no conflict, and the app prints "Total paid $NaN" ([Flavio Copes](https://flaviocopes.com/parallel-agent-conflicts/)).
- His fixes: merge one branch at a time through a gate that runs type checks and tests; land shared interfaces first; give each worktree its own port; give each agent its own files; and "two or three write agents at most" ([same source](https://flaviocopes.com/parallel-agent-conflicts/)).
- Simon Willison: "the natural bottleneck on all of this is how fast I can review the results". Parallel agents work for him on research, small maintenance and carefully specified work ([blog](https://simonwillison.net/2025/Oct/5/parallel-coding-agents/)).
- A reviewer with a clean context finds real bugs: about 2 per pull request, 58% severe ([Cognition](https://cognition.com/blog/multi-agents-working), vendor). The docs say to tell it to "skip style", because "a reviewer that's asked to find problems will always find something" ([best practices](https://code.claude.com/docs/en/best-practices)).

### 1.7 Multi-agent systems: what the evidence shows

| Source | Finding |
| --- | --- |
| [Anthropic research system](https://www.anthropic.com/engineering/multi-agent-research-system) | Multi-agent beat single-agent by 90.2% on research, at about 15 times the tokens of a chat. "Most coding tasks involve fewer truly parallelizable tasks than research" |
| [Carlini's C compiler](https://www.anthropic.com/engineering/building-c-compiler) | 16 parallel agents, about US$20,000. "Parallelism is easy only when tasks are independent." On one big task all 16 hit the same bug. Code quality "well below what an expert… would produce" |
| [Cursor](https://cursor.com/blog/scaling-agents) | Agents coordinating through shared files and locks failed: "Twenty agents would slow down to the effective throughput of two or three." Planners, workers and a judge worked |
| [Cognition, April 2026](https://cognition.com/blog/multi-agents-working) | What works: a generator with a clean-context verifier, read-only subagents, a manager with child agents. Parallel-writer swarms "still don't see meaningful adoption". Rule: "writes stay single-threaded" |
| [MAST study](https://arxiv.org/html/2503.13657v3) | Seven multi-agent frameworks, including the "software company" role-play ones, failed 41–86.7% of the time. Gains over a single agent "often remain minimal" |
| [Anthropic harness](https://www.anthropic.com/engineering/harness-design-long-running-apps) | Planner, builder and evaluator made a working game where a solo run did not, at more than 20 times the cost (US$200 against US$9) |
| [Claude Code docs](https://code.claude.com/docs/en/best-practices) | A subagent gives "parallelism or a fresh pair of eyes… but not a smarter answer" |

The famous swarm demos (a compiler, a browser) had an objective test to check against, very large budgets and tolerance for mediocre code. They are evidence about parallelism under a strong automatic check. They are not evidence that swarms make polished products.

No evidence was found that naming agents "CTO" or "QA lead" improves results. HumanLayer puts it bluntly: subagents are "about context control", "not about playing house and anthropomorphizing roles" ([HumanLayer](https://github.com/humanlayer/advanced-context-engineering-for-coding-agents/blob/main/ace-fca.md), vendor).

### 1.8 Preventing slop

- Use rules a machine enforces. "Never send an LLM to do a linter's job" ([HumanLayer](https://www.humanlayer.dev/blog/writing-a-good-claude-md), vendor). "If something has to happen every time, make it a hook" ([best practices](https://code.claude.com/docs/en/best-practices)).
- Agents copy existing patterns "including suboptimal ones". OpenAI's team spent every Friday cleaning up until they wrote their principles into the repo, enforced them with linters, and ran background clean-up agents ([OpenAI](https://openai.com/index/harness-engineering/)).
- For looks, write explicit criteria and make "template layouts, library defaults, and 'AI slop' patterns" a failure. Calibrate the judge with scored examples ([Anthropic](https://www.anthropic.com/engineering/harness-design-long-running-apps)).
- Treat features nobody asked for as a warning sign ([Kent Beck](https://newsletter.kentbeck.com/p/augmented-coding-beyond-the-vibes)).
- Do not over-fix: fixing every review finding gives "extra abstraction layers and tests for cases that can't happen" ([best practices](https://code.claude.com/docs/en/best-practices)).

### 1.9 How game teams reduce risk

- A single door in a game touches about 35 roles, from designer to sound to QA ([The Door Problem](https://lizengland.com/blog/2014/04/the-door-problem/)). **Inference:** for us these become review checklists applied to one writer's work, not 35 writers.
- Order of work: layout, then a blockout you can walk in, then scripting, then lighting, then art. "A premature art pass locks-in early design mistakes" ([Level Design Book](https://book.leveldesignbook.com/process/overview)). "99% of the time, your blockout will not survive a playtest" ([same book](https://book.leveldesignbook.com/process/blockout)).
- A vertical slice is "a small piece of everything that is core" ([Game Developer](https://www.gamedeveloper.com/game-platforms/what-you-should-take-out-of-pre-production)).
- Alpha means feature complete. Beta means feature and asset complete, "only bugs are being fixed" ([Wikipedia](https://en.wikipedia.org/wiki/Video_game_development)).
- The technical artist is "a bridge between the programming team and art direction" who sets technical standards for art ([Wikipedia](https://en.wikipedia.org/wiki/Technical_artist)).

These gates are the phases in the [game-quality doc](2026-12-20-aaa-web-game-quality.md#phased-roadmap).

---

## Part 2 — The Claude Code features that matter

All from the official docs. Status as of December 2026; this Mac runs Claude Code 2.1.346.

| Feature | What it is | Use for | Limits |
| --- | --- | --- | --- |
| **Subagents** ([docs](https://code.claude.com/docs/en/sub-agents.md)) | A Markdown file in `.claude/agents/` with a role prompt, a tool list and a model. Starts with a fresh context | Roles. A reviewer given only `Read, Grep, Glob` "can't edit anything, and that limit is enforced by Claude Code rather than requested in a prompt" | Same model on the same task: fresh eyes, not a smarter answer. Their edits are not covered by `/rewind` ([checkpointing](https://code.claude.com/docs/en/checkpointing.md)) |
| **Skills** ([docs](https://code.claude.com/docs/en/skills.md)) | A folder in `.claude/skills/` with instructions and scripts. The body loads only when used | Procedures: the asset pipeline, the visual check, the release checklist | Once loaded, it stays in context |
| **Hooks** ([docs](https://code.claude.com/docs/en/hooks.md)) | Shell commands the app runs on events. Exit code 2 blocks | The gates that must always hold: format on edit, type check and tests before stopping, protected files | `PostToolUse` cannot block. A stop hook is overridden after 8 blocks in a row ([guide](https://code.claude.com/docs/en/hooks-guide.md)) |
| **CLAUDE.md and rules** ([docs](https://code.claude.com/docs/en/memory.md)) | Always-loaded instructions. `.claude/rules/*.md` with a `paths:` pattern load only for matching files | A short map, plus area rules that load only where they apply | "They aren't enforced configuration" |
| **Worktrees and parallel sessions** ([docs](https://code.claude.com/docs/en/worktrees.md), [desktop](https://code.claude.com/docs/en/desktop.md)) | Each session or subagent gets its own copy of the files. The desktop app has a Worktree switch per session | Two write lanes that touch different files | A fresh copy has no installed packages. With no git remote it starts from the local branch, which is our case |
| **Dynamic workflows** ([docs](https://code.claude.com/docs/en/workflows.md)) | A script that runs many subagents and cross-checks them. Works in the desktop app | Fan-out jobs: research, audits, checks across all products | No questions to you mid-run. Up to 16 agents at once. A warning above 25 agents or 1.5M tokens |
| **Agent teams** ([docs](https://code.claude.com/docs/en/agent-teams.md)) | A lead and teammates with a shared task list and messages | Research and review from a terminal | Experimental, off by default. "Available in the CLI, not in Desktop". Teammates are not isolated from each other's files. About 7 times the tokens in plan mode ([costs](https://code.claude.com/docs/en/costs.md)) |
| **`/code-review`** ([docs](https://code.claude.com/docs/en/code-review-local.md)) | A review of the branch by a background subagent with its own context | The independent code check before merge | With no git remote, give it an explicit range such as `main...feature`. `/security-review` "needs an `origin` remote" ([commands](https://code.claude.com/docs/en/commands.md)) |
| **MCP servers** ([docs](https://code.claude.com/docs/en/mcp.md)) | Outside tools. Project ones live in `.mcp.json` | The browser, three.js scene inspection, Blender | Tool lists load on demand, so context cost is small. The docs still say "prefer CLI tools when available" ([costs](https://code.claude.com/docs/en/costs.md)) |

Two things the docs now call outdated: "use subagents to protect your context window" and "delegate to a subagent for a better answer" ([best practices](https://code.claude.com/docs/en/best-practices)).

---

## Part 3 — The agent team as an IT department

### 3.1 The design in one paragraph

You are the director. One lead session plans and hands out one task at a time. Two writers exist, and they never touch the same files: a code implementer and a technical artist. Around them sit read-only specialists that check the work from different angles. Hooks enforce the rules that must never break. You approve plans, looks and merges.

### 3.2 Team and review gates

```mermaid
flowchart TD
    you(["You · Director<br/>approve plans, looks, merges"])

    subgraph plan["Planning"]
        lead["Tech lead<br/>main session<br/>writes the plan, hands out tasks,<br/>keeps the ledger"]
    end

    subgraph write["Writers · one task at a time, separate files"]
        dev["Code implementer<br/>src and tests"]
        ta["Technical artist<br/>Blender, labels, asset pipeline"]
    end

    subgraph auto["Machine gates · hooks, cannot be argued with"]
        g1["Format on edit"]
        g2["Type check and unit tests<br/>before the agent may stop"]
        g3["Protected files<br/>targets, catalog, brand tokens"]
        g4["Budgets<br/>file size, triangles, draw calls"]
    end

    subgraph review["Read-only reviewers · fresh context each"]
        r1["Task reviewer<br/>does it match the plan?<br/>is the code sound?"]
        r2["Visual QA<br/>screenshot against target,<br/>scene and console evidence"]
        r3["Look critic<br/>scores against the rubric<br/>and reference images"]
        r4["Performance auditor<br/>frame time, memory, load size"]
    end

    docs["Docs keeper<br/>decisions, targets table, ledger"]
    main[("main branch")]

    you -- "Gate 1 · plan approved" --> lead
    lead -- "task brief" --> dev
    lead -- "task brief" --> ta
    dev --> auto
    ta --> auto
    auto -- "Gate 2 · all green" --> r1
    r1 -- "Gate 3 · plan and code pass" --> r2
    r2 --> r3
    r2 --> r4
    r3 -- "findings and scores" --> you
    r4 -- "numbers against budgets" --> you
    you -- "Gate 4 · look approved,<br/>new target saved" --> docs
    docs -- "Gate 5 · you approve the merge" --> main
    r1 -. "fail: back to the writer,<br/>5 rounds at most" .-> dev
    r2 -. "fail" .-> dev
```

### 3.3 Roles, features, inputs, outputs and gates

| Role | Claude Code feature | Writes? | Inputs | Outputs | Gate it must pass |
| --- | --- | --- | --- | --- | --- |
| **Director (you)** | Plan mode approval, the desktop app | — | Plans, screenshots, scores, numbers | Approvals, decisions | — |
| **Tech lead** | The main session, with the superpowers skills for brainstorming, plan writing and task-by-task execution | Plans and the ledger only | Your goal; `docs/` | A plan in `docs/plans/`; one brief file per task; a progress ledger | Gate 1: you approve the plan |
| **Code implementer** | Subagent in `.claude/agents/`, fresh per task. Area rules in `.claude/rules/` load by file path (gameplay, interface, rendering) | Yes: `src/`, tests | One task brief | A commit, a short report with the commands run and their output | Gates 2 and 3 |
| **Technical artist** | Subagent with the Blender MCP server and a project skill for the asset pipeline | Yes: Blender files, label SVGs, exported models, pipeline scripts | Catalog entry, brand bible, reference image | A compressed model, a file-size and triangle report, a turntable screenshot | Gate 2 (budgets, glTF validation), then Gate 4 |
| **Task reviewer** | Subagent with read-only tools. The superpowers per-task reviewer already works this way | No | Task brief, the writer's report, the diff | Two verdicts: matches the plan, code quality. Told to skip style | Gate 3 |
| **Visual QA** | The parallax-threejs `visual-debugger` and `scenario-author` agents and its checkpoint and diff commands | Test scenarios only | A running build, the target image | A pixel-difference figure, console messages, scene facts. Never accepts a change itself | Feeds Gate 4 |
| **Look critic** | Subagent with read-only tools plus screenshots | No | Screenshot, reference images, the rubric, `lighting.md`, brand bible | A score per criterion with reasons; a list of what differs from the reference | Feeds Gate 4 |
| **Performance auditor** | Subagent with read-only tools plus the Chrome DevTools and three.js devtools servers | No | A running build, the budgets | Frame time, draw calls, triangles, texture memory, download size, each against its budget | Feeds Gate 4 |
| **Rendering specialist** | A skill and a path rule, not a separate writer. The parallax `shader-reviewer` agent only if custom GLSL appears | No | Material and lighting code | Review notes | Part of Gate 3 |
| **Docs keeper** | Subagent limited to `docs/` | Yes: `docs/` only | The merged work, your decisions | Updated `decisions.md`, targets table, ledger | Gate 5 |

Why gameplay, interface and rendering are not three separate coders: they would edit the same scene and state files and make different silent choices. That is the failure the evidence warns about most. They are one implementer wearing different area rules.

### 3.4 The gates

| Gate | What is checked | Checked by | Can an agent pass it alone? |
| --- | --- | --- | --- |
| 1 Plan | The plan is small, has acceptance checks, and fits the docs | You | No |
| 2 Machine | Formatting, type check, unit tests, glTF validation, size and triangle budgets, protected files untouched, no test deleted or skipped | Hooks and scripts | Yes, if it is all green |
| 3 Task review | The diff matches the brief; no correctness problems; nothing built that was not asked for | Task reviewer, fresh context | Yes. Five fix rounds at most, then it comes to you |
| 4 Look and feel | Pixel comparison with the target; rubric scores; performance numbers; you look at the running build | Visual QA, look critic, performance auditor, then you | No. A change in looks is never accepted by an agent |
| 5 Merge | Everything above is recorded; docs are updated | You | No |

Rules that follow from the research:

- **Tests and targets are protected.** A hook blocks edits to `docs/targets/` and to saved screenshots. A script fails the run if a test file is deleted or a test is skipped. If a brief and a test disagree, the agent stops and reports it. That is a welcome result, not a failure.
- **Evidence, not claims.** Every report includes the command and its output, or the screenshot.
- **Unrequested features are rejected.**
- **After alpha, no new features. After beta, bug fixes only.**

### 3.5 Where swarming helps and where it hurts

| Work | Parallel agents? | Why |
| --- | --- | --- |
| Research like this document | **Yes** | Independent, read-only. This research used six agents at once |
| Reading the codebase, finding where something lives | **Yes** | Read-only |
| Review from several angles (plan match, visuals, performance) | **Yes** | Independent checks with fresh contexts |
| Phase 4: building nine more products from proven templates | **Yes, 2 at a time** | Each product is its own files behind fixed budgets and a target image. This is the one true fan-out in the project |
| Checks across all assets (sizes, validation, naming) | **Yes**, as a workflow | Independent, machine-checkable |
| Code and assets at the same time | **Yes, 2 lanes** | Different files. Agree the file names and mesh names first |
| Lighting, materials, camera feel, sound mix | **No. One writer** | These carry taste. Two agents give two looks |
| Core scene code, the game loop, shared state | **No. One writer** | Tightly coupled; shared files |
| `package.json`, the catalog, brand tokens, the asset index | **No. Lead only** | Every lane reads them |
| Small fixes | **No** | The overhead costs more than the fix |
| Anything with no trustworthy check | **No** | Parallel work only multiplies unchecked output |

Costs to expect: running sessions in parallel "multiplies token usage" ([agents docs](https://code.claude.com/docs/en/agents.md)). Research with many agents used about 15 times the tokens of a chat. A full planner, builder and evaluator loop cost more than 20 times a solo run. The docs do not publish how many parallel agents a subscription sustains, so the real limit must be found by trying.

A limit of this Mac (**inference**): it has 8 GB of memory. A Vite server, a headless browser, Blender and two Claude sessions together will be tight. Keep to two write lanes at most, and do not bake in Blender while browser tests run.

### 3.6 One task, start to finish

```mermaid
sequenceDiagram
    participant Y as You
    participant L as Tech lead
    participant W as Writer
    participant H as Hooks
    participant R as Reviewers

    Y->>L: Goal for the next feature
    L->>Y: Short plan with acceptance checks
    Y->>L: Approve (Gate 1)
    loop Each task in the plan
        L->>W: Brief file for one task
        W->>W: Failing test, then code, then commit
        W->>H: Tries to finish
        H-->>W: Blocked until types, tests and budgets pass (Gate 2)
        W->>L: Report with commands and output
        L->>R: Brief, report and diff
        R-->>L: Verdicts (Gate 3)
    end
    L->>R: Screenshots at saved cameras
    R-->>Y: Pixel difference, rubric scores, performance numbers
    Y->>L: Approve the look or send it back (Gate 4)
    L->>Y: Docs updated, ready to merge
    Y->>L: Merge (Gate 5)
```

### 3.7 How drift is kept out

| Control | What it does |
| --- | --- |
| A short instruction file that points into `docs/` | Agents read the source, not a copy that goes stale |
| One source of truth each: `catalog.json` for products, the brand bible for colours and fonts, `store-layout.md` for sizes, `lighting.md` for the look | No value is typed twice. A lint rule can forbid raw colour codes outside the theme file |
| `docs/decisions.md` | Decisions survive the conversation |
| A progress ledger per plan | A new session knows where things stand |
| A fresh session per task | No long context |
| Target images and saved cameras | The look cannot drift silently |
| A clean-up pass at the end of each phase | Remove duplicate code and stale docs before they are copied |

### 3.8 Proposed project setup

Nothing here exists yet. This is what Phase 0 would create, for your approval.

```text
CLAUDE.md                     under 100 lines: commands, hard rules, pointer to docs/README.md,
                              "plans live in docs/plans/"
.claude/
  agents/
    implementer.md            writes src/ and tests
    technical-artist.md       Blender, labels, asset pipeline
    task-reviewer.md          read-only
    look-critic.md            read-only, screenshots
    perf-auditor.md           read-only, browser tools
    docs-keeper.md            docs/ only
  rules/
    rendering.md              loads for scene and material files
    gameplay.md               loads for controls and interaction files
    ui.md                     loads for interface files
  skills/
    asset-pipeline/           Blender export, glTF Transform, KTX2, validation, budget report
    visual-check/             saved cameras, screenshot, compare, rubric
  settings.json               hooks: format on edit; type check and tests before stop;
                              protected paths; budget check
.mcp.json                     Blender server; dev-server port for the three.js tools
docs/
  budgets.md                  the numbers the hooks enforce
  quality-rubric.md           what "looks right" means, with scored examples
```

Start with only `implementer`, `task-reviewer` and `look-critic`, and the first three hooks. Anthropic's advice is to start minimal and add based on observed failures ([context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)). Each agent file should name its model. The docs suggest a strong model for complex work and a lighter one "for lighter, well-scoped tasks" ([costs](https://code.claude.com/docs/en/costs.md)).

---

## Part 4 — Installed plugins and tools

Facts in this part come from the plugin files on this Mac unless a link is given. All but one of the plugins are synced from your claude.ai account, not installed from a marketplace.

### 4.1 Worth using

**superpowers 7.1.0** (MIT). It supplies the discipline this document describes.

- `brainstorming`, then `writing-plans`, then `subagent-driven-development`: a fresh implementer per task, then one reviewer that returns two verdicts (matches the plan; code quality), then a whole-branch review at the end.
- It keeps a ledger file, hands work over as files, caps the fix loop at five rounds, and states: "Never dispatch multiple implementation subagents in parallel."
- `test-driven-development`, `systematic-debugging` and `verification-before-completion` are its hard rules.
- One thing to pin: it saves plans to `docs/superpowers/plans/` by default. Our plans live in `docs/plans/`. One line in CLAUDE.md fixes that.

**parallax-threejs 0.4.12** (MIT, one independent developer). It supplies the visual evidence loop.

- Commands: `checkpoint` (scene, console and screenshot together), `diff`, `sweep` (try a range of values and lay the results side by side), `sync-view` (same camera every time), `memcheck`, `replay`, `export-report`, `ship-check`, `init`.
- Agents: `visual-debugger` (must combine at least two kinds of evidence), `shader-reviewer` (GLSL only), `scenario-author`.
- Its rules match ours: never judge from "a single screenshot you generated", and a visual change is "never auto-accepted"; a human accepts it.
- **Limits that matter:**
  - Its README says it is "scoped tightly and deliberately to vanilla three.js: no React Three Fiber", and its notes say it targets `WebGLRenderer`. This is the main reason the game-quality doc recommends plain three.js for the scene.
  - It needs Deno (installed here, 2.9.8) and `window.scene`, the camera and the renderer exposed in development, and every object named.
  - It assumes the dev server is on port 3000. Vite uses 5173 by default. Set one of them.
  - Its Spector server fails on this Mac because an optional build step was never run. It is only for low-level WebGL state debugging. Skip it for now.
  - It pins older versions of its browser tools. The Chrome DevTools server sends usage statistics by default and the plugin does not turn that off ([repo](https://github.com/ChromeDevTools/chrome-devtools-mcp)).

**Built-in `/code-review`**, with an explicit range, as the independent check before a merge.

**Occasional use:** `claude-md-management` (audit the instruction file), `frontend-design` and `design` (the HTML interface and its accessibility), `claude-code-setup` (once, when the app is scaffolded).

### 4.2 Not now

| Plugin or feature | Why not |
| --- | --- |
| `code-review` plugin | Reviews GitHub pull requests. The repo has no remote |
| `feature-dev` | Overlaps with superpowers |
| `ralph-loop` | Repeats one prompt until done. A poor fit for work that is judged by eye |
| `engineering` | Generic; its connectors need sign-in |
| Agent teams | Experimental, terminal only, shared files, about 7 times the tokens |
| Context7 docs server | Its backend is a metered hosted service ([plans](https://context7.com/plans)). three.js publishes its full docs for agents for free ([llms.txt](https://threejs.org/llms.txt)) |

### 4.3 Blender

The project named in [tooling.md](../tooling.md) has changed. It needs your decision before anything is installed.

| | MCP for Blender (third-party, formerly `blender-mcp`) | Blender Lab MCP server (official) |
| --- | --- | --- |
| Source | [README](https://raw.githubusercontent.com/ahujasid/blender-mcp/main/README.md), [PyPI](https://pypi.org/pypi/mcp-for-blender/json) | [readme](https://projects.blender.org/lab/blender_mcp/raw/branch/main/readme.md), [Anthropic directory](https://claude.com/connectors/blender) |
| Version | 2.6.7, 16 Dec 2026 | Details **unverified**; blender.org would not open |
| Licence | GPL-3.0-or-later since 2.4.0 | **Unverified** |
| Can the agent see its result? | Yes: a `look` tool returns viewport and camera images | Described as an interface to the Python API and docs |
| Concerns | Runs any Python in Blender. Sends a small anonymous usage record unless `DISABLE_TELEMETRY=true`. Includes paid generators and paid cloud rendering, each off until ticked | Fewer features |

- For the zero-budget rule with the third-party one: tick only Poly Haven (CC0, no key), leave every generator off, set `DISABLE_TELEMETRY=true` and `BLENDER_MCP_SAFE_MODE=1`.
- The old command `uvx blender-mcp` installs a frozen older build. The current package is `mcp-for-blender`.
- **Inference:** for repeatable asset builds, a script run with `blender --background --python` needs no MCP server at all. Keep the server for interactive look development, and the script for the pipeline.
- GPL here covers the tool, which runs as its own program like Blender itself. My reading is that it does not affect our code or exported models. This is not legal advice.

---

## Decisions you need to make

**Update, 2026-12-20:** the owner approved the recommendations in rows 1 to 8. They are recorded in [decisions.md](../decisions.md). Rows 9 and 10 are still open.

| # | Decision | My recommendation |
| --- | --- | --- |
| 1 | The shape of the team | One lead, two writers, read-only reviewers, hooks, you as director. Not a swarm of writers |
| 2 | How much runs without you | Agents run a whole plan task by task. They stop for you at plan approval, any change in looks, and the merge |
| 3 | How many agents to start with | Three agents and three hooks in Phase 0. Add the rest when a failure shows the need |
| 4 | Parallel write lanes | Two at most (code, assets), each in its own worktree. More only in Phase 4, and only two at a time on this Mac |
| 5 | Process plugin | Use superpowers for plan and task flow. Pin plans to `docs/plans/` |
| 6 | Visual plugin | Use parallax-threejs. This links to the plain three.js decision in the game-quality doc |
| 7 | Which Blender server | Start with scripts run by Blender in background mode. Add MCP for Blender for look development, with telemetry off and safe mode on, if you accept GPL tooling and its "runs any Python" risk |
| 8 | A git remote | A private GitHub repository gives a backup and enables more review tools. It is your call, and the studio reel frames stay private either way |
| 9 | Instruction file name | `CLAUDE.md` now. Add `AGENTS.md` only if another agent tool joins |
| 10 | Token budget | Unknown until tried. Review weekly with `/usage` |

## Gaps in this research

- No published account of agents building a three.js or WebGPU project with a screenshot loop.
- No evidence on multi-agent work for 3D art direction specifically.
- No cost data for parallel agents on subscription plans; all published figures are API spend.
- ImpossibleBench tested 2025 models; no rerun on current models was found.
- Whether parallax-threejs works with React Three Fiber or the WebGPU renderer is untested.
- The official Blender Lab server's requirements and licence could not be read.
- Whether a synced plugin folder is overwritten on update is not documented.
- I did not audit the plugins' code beyond their manifests, hooks and command files.

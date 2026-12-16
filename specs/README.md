# žmi_radionica — 4-Stage Spec Kit

A lightweight, team-friendly spec workflow for **`zhmy_workshop`** (`žmi_radionica`) so developers, 3D print / CNC operators, woodworkers, and AI assistants can collaborate with zero bloat.

```mermaid
flowchart LR
    S["1. SIGNAL\nReport ideas, buyer needs\n& workshop problems"] --> E["2. EXPLORE\nBreak down into\nEpics, Stories & Tasks"]
    E --> G["3. GOVERN\nImplement work items\n& verify acceptance"]
    G --> V["4. EVOLVE\nTrack real outcomes,\nprints, sales & feedback"]
    V -. "New insights" .-> S
```

## The 4 Stages

| Stage | Folder | ID Prefix | Purpose | Who Contributes |
|---|---|---|---|---|
| **1. Signal** | [`01-signal/`](./01-signal/) | `SIG-NNN` | Capture raw ideas, customer requests, bugs, 3D print/CNC issues, or store opportunities. | Anyone (founder, buyer feedback, workshop, devs) |
| **2. Explore** | [`02-explore/`](./02-explore/) | `EPIC-NNN`, `STORY-NNN`, `TASK-NNN` | Turn validated Signals into clear, assignable work items with scope and acceptance criteria. | Product owner + tech/workshop lead |
| **3. Govern** | [`03-govern/`](./03-govern/) | `GOV-NNN` | Execute Stories/Tasks via branches & PRs, record technical decisions, and verify Definition of Done. | Developers, designers, makers, AI agents |
| **4. Evolve** | [`04-evolve/`](./04-evolve/) | `EVO-NNN` | Track outcomes after release (real test prints, CNC carves, wood frame fitment, conversion, buyer feedback) and spawn next Signals. | Whole team |

## How Collaborators Pick Up Work

1. **Have an idea or spotted a problem?**
   - Copy [`01-signal/_TEMPLATE.md`](./01-signal/_TEMPLATE.md) → `01-signal/SIG-NNN-short-title.md` (or open a **Signal** GitHub Issue).
2. **Ready to scope work for the team?**
   - Create an Epic or Story in [`02-explore/`](./02-explore/) linking back to `SIG-NNN`, with checkboxes for `TASK-NNN` items.
3. **Picking up a task to build?**
   - Create a branch `feat/TASK-NNN-short-name` (or `fix/...`), create or update a [`03-govern/GOV-NNN-*.md`](./03-govern/) implementation note, and open a Pull Request using the PR template.
4. **Shipped & tested in the real world?**
   - Record real-world results in [`04-evolve/EVO-NNN-*.md`](./04-evolve/) (e.g. actual PLA print time, CNC finish quality, buyer reactions). Any friction becomes a new `SIG-NNN`.

## Status Labels

- `Signal`: `new` · `triaged` · `promoted` · `parked`
- `Explore`: `draft` · `ready` · `in-progress` · `done`
- `Govern`: `implementing` · `in-review` · `verified`
- `Evolve`: `observing` · `validated` · `iterating`

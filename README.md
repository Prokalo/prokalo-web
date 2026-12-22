# Prokalo Web

Next.js App Router website for Prokalo and its Navora software factory.

## Development

Node 20.9+ and npm are required.

```sh
npm ci
npm run dev
npm run build
npm test
```

Logo geometry is from Prokalo's branding-assets repository. The locked Obsidian Emerald palette replaces the legacy blue-violet colors: Obsidian #080C0B, Teal #00BFA5, Emerald #36F5A2, Lime #C4FF70, and Ivory #F3F5F2. Amber is reserved for stall/approval warnings.

## Routes

- `/` — Prokalo
- `/navora` — Navora product overview
- `/navora/demo` — Grand Prix simulation
- `/navora/replay` — replay of a real offline Navora run, from `lib/navora-run.json`

The demo requires no API keys, backend or live repository connection. All run data is illustrative. The Grand Prix reference is the specification-team view: teams of 7, 11, 9 and 14 cars that scale with spec complexity (a planner, one or two researchers, three to seven builders, a tester and one to three reviewers), an independent horizontal start-to-finish lane for each agent, individual and aggregate progress, and a simulated human merge gate. Four illustrative teams run concurrently; select a team to inspect its lanes and select an agent for telemetry. Start/pause, advance, reset and speed controls never perform a real merge. The Obsidian Emerald palette remains the visual identity.

## Real run replay

`lib/navora-run.json` holds milestones from one offline run of Navora's graph demo (`navora.graph.demo`): models, repository, delivery and Telegram are mocked, while orchestration, the event ledger, gates, diagnosis and recovery are the real engine. To record a new run, from a Navora checkout with `uv sync --locked` done:

```sh
uv run python /path/to/prokalo-web/scripts/export_navora_run.py /path/to/prokalo-web/lib/navora-run.json
```

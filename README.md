# Prokalo Web

Next.js App Router website for Prokalo and its Navora agentic factory.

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
- `/navora/demo` — synthetic factory telemetry

The demo requires no API keys, backend or live repository connection. All run data is illustrative. Run, pause, adjust speed, reset, inspect individual specifications, and approve lanes after their simulated quality gate.

"""Record one offline Navora run and export its ledger milestones for /navora/replay.

Run from a Navora checkout with its environment synced (`uv sync --locked`):

    uv run python /path/to/prokalo-web/scripts/export_navora_run.py /path/to/prokalo-web/lib/navora-run.json

The run is Navora's own graph demo (`navora.graph.demo`): models, repository,
delivery and Telegram are mocked; orchestration, the ledger, gates, diagnosis
and recovery are the real engine.
"""

import json
import sqlite3
import subprocess
import sys
from datetime import datetime
from pathlib import Path
from tempfile import TemporaryDirectory

from navora.graph.demo import run_demo

KEEP = {
    "intake.accepted", "intake.classified", "plan.accepted", "spec.initialized",
    "agent.started", "attempt.finished", "integration.started", "integration.failed",
    "diagnosis.started", "diagnosis.concluded", "retry.reserved", "integration.invalidated",
    "delivery.updated", "human.requested", "human.decided", "run.transitioned",
}


def when(stamp: str) -> datetime:
    return datetime.fromisoformat(stamp.replace("Z", "+00:00"))


def main(target: Path) -> None:
    with TemporaryDirectory(prefix="navora-replay-") as directory:
        lines = run_demo(Path(directory))
        db = sqlite3.connect(Path(directory) / "navora.db")
        events = [json.loads(row[0]) for row in db.execute("select event from event_log order by sequence")]

    chain_ok = all(events[i]["previous_hash"] == events[i - 1]["hash"] for i in range(1, len(events)))
    start = when(events[0]["timestamp"])
    names: dict[str, str] = {}
    root = events[0]["payload"]["intake"]["spec_name"]
    milestones = []
    reserved = settled = 0
    counts = {"model": 0, "tool": 0}
    for event in events:
        kind, payload = event["event_type"], event["payload"]
        if kind == "intake.accepted":
            names[event["spec_id"]] = payload["intake"]["spec_name"]
        if kind == "spec.initialized":
            names[payload["spec"]["spec_id"]] = payload["spec"]["spec_name"]
        if kind == "model.reserved":
            r = payload["reservation"]
            reserved += r["input_tokens"] + r["output_tokens"]
            counts["model"] += 1
        if kind == "model.settled":
            u = payload["settlement"]["usage"]
            settled += u["input_tokens"] + u["output_tokens"]
        if kind == "tool.completed":
            counts["tool"] += 1
        if kind not in KEEP:
            continue
        spec = names.get(event["spec_id"] or "", "") or root
        label = kind
        if kind == "intake.accepted":
            label = "Specification accepted: " + payload["intake"]["objective"]
        elif kind == "intake.classified":
            a = payload["assessment"]
            label = f"Complexity scored {a['complexity_score']:.0f}, routed as {a['complexity_level']}"
        elif kind == "plan.accepted":
            label = "Plan accepted: " + ", ".join(c["spec_name"] for c in payload["plan"]["children"])
        elif kind == "spec.initialized":
            label = f"Child spec created ({payload['spec']['complexity']})"
        elif kind == "agent.started":
            label = payload["binding"]["role"].capitalize() + " started"
        elif kind == "attempt.finished":
            label = f"Build attempt {payload['status'].lower()}, commit {payload['commit_sha']}"
        elif kind == "integration.started":
            label = "Integration: merging " + names.get(payload["child"], "child")
        elif kind == "integration.failed":
            label = "Integration tests failed"
        elif kind == "diagnosis.started":
            label = "Diagnosis started"
        elif kind == "diagnosis.concluded":
            r = payload["report"]
            label = "Diagnosis: defect in " + ", ".join(names.get(s, "?") for s in r["affected_spec_ids"])
        elif kind == "retry.reserved":
            label = "Retry reserved in the ledger before it runs"
        elif kind == "integration.invalidated":
            label = "Stale integration discarded; rebuilding " + ", ".join(names.get(s, "?") for s in payload["affected_spec_ids"])
        elif kind == "delivery.updated":
            change = payload["change"]
            if change.get("commit_sha"):
                label = "Change ready for delivery, commit " + change["commit_sha"]
            elif change.get("checks_passed") is not None:
                label = "Delivery checks " + ("passed" if change["checks_passed"] else "failed")
            elif change.get("merged_sha"):
                label = "Merged after approval, commit " + change["merged_sha"]
            elif change.get("deployed"):
                label = "Deployed (mocked)"
            else:
                label = "Delivery updated"
        elif kind == "human.requested":
            label = "Paused: " + payload["decision"]["reason"]
        elif kind == "human.decided":
            label = "Human decision: " + payload["decision"]["selected_action"]
        elif kind == "run.transitioned":
            label = "Run " + payload["transition"]["next_status"].lower()
        milestones.append({
            "seq": event["sequence_number"],
            "t": round((when(event["timestamp"]) - start).total_seconds(), 2),
            "type": kind,
            "spec": spec,
            "label": label,
            "hash": event["hash"][:12],
        })

    commit = subprocess.run(["git", "rev-parse", "--short=12", "HEAD"], capture_output=True, text=True).stdout.strip()
    data = {
        "recorded_at": events[0]["timestamp"][:10],
        "navora_commit": commit,
        "command": "uv run python -m navora.graph.demo",
        "outcome": next(line for line in lines if line.startswith("Run ")),
        "events": len(events),
        "hash_chain_verified": chain_ok,
        "duration_seconds": round((when(events[-1]["timestamp"]) - start).total_seconds(), 1),
        "model_calls": counts["model"],
        "tool_calls": counts["tool"],
        "tokens_reserved": reserved,
        "tokens_settled": settled,
        "first_hash": events[0]["hash"][:12],
        "last_hash": events[-1]["hash"][:12],
        "milestones": milestones,
    }
    target.write_text(json.dumps(data, indent=1) + "\n")
    print(f"{len(milestones)} milestones from {len(events)} events -> {target}")


if __name__ == "__main__":
    main(Path(sys.argv[1]))

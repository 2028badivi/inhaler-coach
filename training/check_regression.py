#!/usr/bin/env python3
"""Check that a detector update did not silently regress held-out metrics.

Earlier retrains in this project raised validation scores while lowering
held-out canister and Commons scores. This script freezes the current measured
numbers in ``training/artifacts/regression_baseline.json`` and compares a later
model + artifacts against that baseline. It also checks that the manifest,
model file, and evaluation artifacts still agree with each other.

Run after every retrain and export (before shipping):

  python training/check_regression.py

Update the baseline only when a change is intentional and reviewed:

  python training/check_regression.py --update-baseline

Exit code 0 means all checks pass. Exit code 1 lists every failed check.
No dataset or Python packages are needed: it reads the committed artifacts.
"""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
DEFAULT_MANIFEST = REPO / "public" / "models" / "manifest.json"
DEFAULT_MODEL = REPO / "public" / "models" / "inhaler-detector.onnx"
DEFAULT_ARTIFACTS = REPO / "training" / "artifacts"
DEFAULT_BASELINE = DEFAULT_ARTIFACTS / "regression_baseline.json"
METRIC_KEYS = ("precision", "recall", "map50", "map50_95")
OPERATING_KEYS = ("precision", "recall", "f1")


def load(path: Path) -> dict:
    return json.loads(path.read_text())


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1 << 20), b""):
            digest.update(chunk)
    return digest.hexdigest()


def append_issue(rows: list[dict], level: str, name: str, detail: str) -> None:
    rows.append({"level": level, "name": name, "detail": detail})


def sweep_row(sweep: dict, class_name: str, threshold: float) -> dict | None:
    for entry in sweep.get("sweep", []):
        if entry.get("class") != class_name:
            continue
        for row in entry.get("rows", []):
            if abs(float(row.get("threshold", -1)) - threshold) < 1e-9:
                return row
    return None


def chosen_row(sweep: dict, class_name: str) -> dict | None:
    for entry in sweep.get("sweep", []):
        if entry.get("class") == class_name:
            return entry.get("chosen")
    return None


def check_manifest_and_artifacts(
    manifest: dict,
    model_path: Path,
    artifacts: Path,
    rows: list[dict],
) -> None:
    """Consistency checks that must pass for any model version."""
    if manifest.get("classes") != ["inhaler_body", "canister_top"]:
        append_issue(rows, "FAIL", "manifest.classes", f"unexpected classes: {manifest.get('classes')}")

    thresholds = manifest.get("classThresholds") or {}
    for name in ("inhaler_body", "canister_top"):
        value = thresholds.get(name)
        if not isinstance(value, (int, float)) or not 0 < value < 1:
            append_issue(rows, "FAIL", f"manifest.classThresholds.{name}", f"missing or invalid: {value!r}")

    if not model_path.is_file():
        append_issue(rows, "FAIL", "model.file", f"missing {model_path}")
    else:
        size = model_path.stat().st_size
        if manifest.get("modelSizeBytes") != size:
            append_issue(
                rows,
                "FAIL",
                "model.size",
                f"manifest {manifest.get('modelSizeBytes')} != file {size} bytes",
            )
        else:
            append_issue(rows, "PASS", "model.size", f"{size} bytes")
        digest = sha256(model_path)
        if manifest.get("modelSha256") != digest:
            append_issue(rows, "FAIL", "model.sha256", f"manifest {manifest.get('modelSha256')} != file {digest}")
        else:
            append_issue(rows, "PASS", "model.sha256", digest[:16] + "...")

    domains = (manifest.get("metrics") or {}).get("perDomain")
    domain_art = artifacts / "domain_metrics.json"
    if not isinstance(domains, dict) or not domains:
        append_issue(rows, "FAIL", "manifest.perDomain", "missing per-domain metrics")
    elif not domain_art.is_file():
        append_issue(rows, "FAIL", "artifact.domain_metrics", f"missing {domain_art}")
    else:
        artifact_domains = load(domain_art).get("domains", {})
        mismatches = []
        for domain, entry in artifact_domains.items():
            stored = domains.get(domain)
            if stored is None:
                mismatches.append(f"{domain} missing from manifest")
                continue
            for key in ("images", "bodyBoxes", "canisterBoxes"):
                if stored.get(key) != entry.get(key):
                    mismatches.append(f"{domain}.{key}: manifest {stored.get(key)} != artifact {entry.get(key)}")
            for cls_key in ("body", "canister"):
                expected = entry.get(cls_key)
                actual = stored.get(cls_key)
                if expected is None and actual is None:
                    continue
                if expected is None or actual is None:
                    mismatches.append(f"{domain}.{cls_key}: missing in one file")
                    continue
                for key in METRIC_KEYS:
                    if abs(float(actual.get(key, -1)) - float(expected.get(key, -1))) > 1e-6:
                        mismatches.append(f"{domain}.{cls_key}.{key}: manifest {actual.get(key)} != artifact {expected.get(key)}")
        if mismatches:
            for item in mismatches:
                append_issue(rows, "FAIL", "manifest.perDomain", item)
        else:
            append_issue(rows, "PASS", "manifest.perDomain", f"matches domain_metrics.json across {len(artifact_domains)} domains")

    val_path = artifacts / "threshold_sweep.json"
    if not val_path.is_file():
        append_issue(rows, "FAIL", "artifact.threshold_sweep", f"missing {val_path}")
    else:
        val = load(val_path)
        if val.get("split") != "val":
            append_issue(rows, "FAIL", "threshold_sweep.split", f"expected val, got {val.get('split')!r}")
        if val.get("appliedToManifest") is not True:
            append_issue(rows, "FAIL", "threshold_sweep.applied", "validation sweep was not applied to the manifest")
        chosen = val.get("chosenThresholds") or {}
        for name, value in thresholds.items():
            if chosen.get(name) is None or abs(float(chosen[name]) - float(value)) > 1e-9:
                append_issue(
                    rows,
                    "FAIL",
                    "threshold_sweep.thresholds",
                    f"{name}: manifest {value} != validation chosen {chosen.get(name)}",
                )
        if all(chosen.get(n) is not None and abs(float(chosen[n]) - float(v)) < 1e-9 for n, v in thresholds.items()):
            append_issue(rows, "PASS", "threshold_sweep.thresholds", f"validation-chosen {thresholds}")

    test_path = artifacts / "threshold_sweep_test.json"
    if not test_path.is_file():
        append_issue(rows, "FAIL", "artifact.threshold_sweep_test", f"missing {test_path}")
    else:
        test_sweep = load(test_path)
        if test_sweep.get("split") != "test":
            append_issue(rows, "FAIL", "threshold_sweep_test.split", f"expected test, got {test_sweep.get('split')!r}")
        if test_sweep.get("appliedToManifest") is not False:
            append_issue(rows, "FAIL", "threshold_sweep_test.applied", "test sweep must not be applied to the manifest")
        missing_rows = [n for n, v in thresholds.items() if sweep_row(test_sweep, n, float(v)) is None]
        if missing_rows:
            append_issue(rows, "FAIL", "threshold_sweep_test.rows", f"no test rows at deployed thresholds for {missing_rows}")
        else:
            append_issue(rows, "PASS", "threshold_sweep_test.rows", "has test rows at deployed thresholds")

    press_path = artifacts / "press_timing.json"
    if not press_path.is_file():
        append_issue(rows, "FAIL", "artifact.press_timing", f"missing {press_path}")
    else:
        press = load(press_path)
        replay = press.get("trackerReplay", {})
        if replay.get("modelVersion") != manifest.get("modelVersion"):
            append_issue(
                rows,
                "FAIL",
                "press_timing.modelVersion",
                f"artifact {replay.get('modelVersion')} != manifest {manifest.get('modelVersion')} (rerun press timing)",
            )
        else:
            append_issue(rows, "PASS", "press_timing.modelVersion", str(replay.get("modelVersion")))
        if replay.get("thresholds") != thresholds:
            append_issue(rows, "FAIL", "press_timing.thresholds", f"{replay.get('thresholds')} != manifest {thresholds}")
        else:
            append_issue(rows, "PASS", "press_timing.thresholds", str(thresholds))
        outcome = (replay.get("outcome") or {}).get("state")
        if outcome == "detected":
            append_issue(rows, "FAIL", "press_timing.outcome", "false press detected on the CDC boy demo clip")
        elif outcome in {"none", "unsure"}:
            append_issue(rows, "PASS", "press_timing.outcome", str(outcome))
        else:
            append_issue(rows, "FAIL", "press_timing.outcome", f"unexpected outcome {outcome!r}")

    onnx_path = artifacts / "onnx_metrics.json"
    latency = manifest.get("onnxLatency") or {}
    if onnx_path.is_file():
        onnx_art = load(onnx_path)
        for key in ("latencyMeanMs", "latencyMedianMs", "latencyP95Ms", "fpsSingleStream"):
            if key in latency and abs(float(latency[key]) - float(onnx_art.get(key, -1))) > 1e-6:
                append_issue(rows, "FAIL", "manifest.onnxLatency", f"{key}: manifest {latency[key]} != artifact {onnx_art.get(key)}")
        if not any(row["name"] == "manifest.onnxLatency" for row in rows):
            append_issue(rows, "PASS", "manifest.onnxLatency", "matches onnx_metrics.json")
    else:
        append_issue(rows, "WARN", "artifact.onnx_metrics", f"missing {onnx_path}")


def build_baseline(manifest: dict, model_path: Path, artifacts: Path) -> dict:
    domains = (manifest.get("metrics") or {}).get("perDomain") or {}
    val_sweep = load(artifacts / "threshold_sweep.json")
    test_sweep = load(artifacts / "threshold_sweep_test.json")
    gating = load(artifacts / "cdc_canister_gating.json")
    press = load(artifacts / "press_timing.json")
    thresholds = manifest.get("classThresholds") or {}

    val_points = {}
    test_points = {}
    for name, threshold in thresholds.items():
        chosen = chosen_row(val_sweep, name)
        val_points[name] = {key: chosen[key] for key in ("threshold", "tp", "fp", "fn", *OPERATING_KEYS)} if chosen else None
        row = sweep_row(test_sweep, name, float(threshold))
        test_points[name] = {key: row[key] for key in ("threshold", "tp", "fp", "fn", *OPERATING_KEYS)} if row else None

    canister_threshold = thresholds.get("canister_top")
    gating_point = None
    if canister_threshold is not None:
        point = (gating.get("operatingPoints") or {}).get(str(canister_threshold))
        if point:
            gating_point = {"threshold": canister_threshold, **point.get("gated", {})}

    replay = press.get("trackerReplay", {})
    return {
        "schema": 1,
        "modelVersion": manifest.get("modelVersion"),
        "modelSha256": manifest.get("modelSha256"),
        "modelSizeBytes": manifest.get("modelSizeBytes"),
        "thresholds": thresholds,
        "domains": {
            domain: {
                cls: ({key: entry[cls][key] for key in METRIC_KEYS} if entry.get(cls) else None)
                for cls in ("body", "canister")
            }
            for domain, entry in domains.items()
        },
        "validationOperatingPoints": val_points,
        "testOperatingPoints": test_points,
        "cdcCanisterGating": gating_point,
        "pressTiming": {
            "outcome": (replay.get("outcome") or {}).get("state"),
            "frames": replay.get("frames"),
            "framesWithBody": replay.get("framesWithBody"),
            "framesWithCanister": replay.get("framesWithCanister"),
            "maxTravelRatio": replay.get("maxTravelRatio"),
            "maxTravelAtS": replay.get("maxTravelAtS"),
        },
    }


def compare_metrics(rows: list[dict], label: str, current: dict | None, baseline: dict | None, keys: tuple[str, ...], tol: float) -> None:
    if not baseline:
        return
    if not current:
        append_issue(rows, "FAIL", label, "missing in current artifacts")
        return
    for key in keys:
        if key not in baseline:
            continue
        now = current.get(key)
        was = baseline.get(key)
        if now is None or abs(float(now) - float(was)) > tol + 1e-9:
            append_issue(rows, "FAIL", f"{label}.{key}", f"now {now} vs baseline {was} (tolerance {tol})")
    if not any(row["name"].startswith(label + ".") and row["level"] == "FAIL" for row in rows):
        append_issue(rows, "PASS", label, f"within {tol} of baseline")


def check_baseline(manifest: dict, artifacts: Path, baseline: dict, tol: float, rows: list[dict]) -> None:
    domains = (manifest.get("metrics") or {}).get("perDomain") or {}
    for domain, classes in (baseline.get("domains") or {}).items():
        for cls, was in classes.items():
            if not was:
                continue
            label = f"baseline.{domain}.{cls}"
            entry = domains.get(domain) or {}
            now = entry.get(cls)
            if not now:
                append_issue(rows, "FAIL", label, "domain/class missing from current manifest")
                continue
            dropped = []
            for key in METRIC_KEYS:
                if key not in was:
                    continue
                if float(now.get(key, -1)) < float(was[key]) - tol - 1e-9:
                    dropped.append(f"{key} {now.get(key)} < {was[key]}")
            if dropped:
                append_issue(rows, "FAIL", label, "; ".join(dropped))
            else:
                append_issue(rows, "PASS", label, f"body/canister held-out metrics within {tol}")

    thresholds = manifest.get("classThresholds") or {}
    val_sweep = load(artifacts / "threshold_sweep.json")
    test_sweep = load(artifacts / "threshold_sweep_test.json")
    for cls, was in (baseline.get("validationOperatingPoints") or {}).items():
        if not was:
            continue
        compare_metrics(rows, f"baseline.val.{cls}", chosen_row(val_sweep, cls), was, OPERATING_KEYS, tol)
    for cls, was in (baseline.get("testOperatingPoints") or {}).items():
        if not was or cls not in thresholds:
            continue
        row = sweep_row(test_sweep, cls, float(thresholds[cls]))
        compare_metrics(rows, f"baseline.test.{cls}", row, was, OPERATING_KEYS, tol)

    gating = load(artifacts / "cdc_canister_gating.json")
    canister_thr = thresholds.get("canister_top")
    was = baseline.get("cdcCanisterGating")
    if was and canister_thr is not None:
        point = (gating.get("operatingPoints") or {}).get(str(canister_thr), {}).get("gated")
        compare_metrics(rows, "baseline.cdcCanisterGating", point, was, OPERATING_KEYS, tol)

    press_was = baseline.get("pressTiming") or {}
    press = load(artifacts / "press_timing.json").get("trackerReplay", {})
    outcome = (press.get("outcome") or {}).get("state")
    if press_was.get("outcome") is not None and outcome != press_was.get("outcome"):
        append_issue(
            rows,
            "FAIL",
            "baseline.pressTiming.outcome",
            f"outcome changed from {press_was.get('outcome')} to {outcome}",
        )
    elif press_was.get("framesWithBody") is not None and press.get("framesWithBody") is not None and int(press["framesWithBody"]) < int(press_was["framesWithBody"]):
        append_issue(
            rows,
            "FAIL",
            "baseline.pressTiming.framesWithBody",
            f"body boxes {press['framesWithBody']} < baseline {press_was['framesWithBody']}",
        )
    elif press_was.get("framesWithCanister") is not None and press.get("framesWithCanister") is not None:
        if int(press["framesWithCanister"]) < int(press_was["framesWithCanister"]):
            append_issue(
                rows,
                "FAIL",
                "baseline.pressTiming.framesWithCanister",
                f"canister boxes {press['framesWithCanister']} < baseline {press_was['framesWithCanister']}",
            )
        elif press_was.get("maxTravelRatio") is not None and float(press.get("maxTravelRatio", 0)) > float(press_was["maxTravelRatio"]) + tol:
            append_issue(
                rows,
                "FAIL",
                "baseline.pressTiming.maxTravelRatio",
                f"travel {press.get('maxTravelRatio')} > baseline {press_was.get('maxTravelRatio')} + {tol}",
            )
        else:
            append_issue(rows, "PASS", "baseline.pressTiming", f"outcome {outcome}, canister frames {press.get('framesWithCanister')}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--manifest", default=str(DEFAULT_MANIFEST))
    parser.add_argument("--model", default=str(DEFAULT_MODEL))
    parser.add_argument("--artifacts", default=str(DEFAULT_ARTIFACTS))
    parser.add_argument("--baseline", default=str(DEFAULT_BASELINE))
    parser.add_argument("--tolerance", type=float, default=0.02, help="Largest allowed absolute metric drop")
    parser.add_argument("--update-baseline", action="store_true", help="Overwrite the baseline from current artifacts")
    args = parser.parse_args()

    manifest_path = Path(args.manifest)
    artifacts = Path(args.artifacts)
    baseline_path = Path(args.baseline)
    manifest = load(manifest_path)

    rows: list[dict] = []
    check_manifest_and_artifacts(manifest, Path(args.model), artifacts, rows)

    if args.update_baseline:
        baseline_path.parent.mkdir(parents=True, exist_ok=True)
        baseline = build_baseline(manifest, Path(args.model), artifacts)
        baseline_path.write_text(json.dumps(baseline, indent=2) + "\n")
        append_issue(rows, "PASS", "baseline.write", f"wrote {baseline_path} for {baseline['modelVersion']}")
    elif not baseline_path.is_file():
        append_issue(rows, "FAIL", "baseline.file", f"missing {baseline_path}; run with --update-baseline once")
    else:
        baseline = load(baseline_path)
        if baseline.get("modelVersion") != manifest.get("modelVersion"):
            append_issue(
                rows,
                "WARN",
                "baseline.modelVersion",
                f"baseline {baseline.get('modelVersion')} vs current {manifest.get('modelVersion')} (compare is intentional across versions)",
            )
        check_baseline(manifest, artifacts, baseline, args.tolerance, rows)

    failures = [row for row in rows if row["level"] == "FAIL"]
    for row in rows:
        print(f"[{row['level']}] {row['name']}: {row['detail']}")
    print(f"\n{len(rows) - len(failures)} checks passed, {len(failures)} failed")
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())

#!/usr/bin/env python
"""Download only the ACE-Step core components required for CPU DiT-only inference.

This is an explicit, user-invoked operation. It never runs during startup and
uses a pinned public Hugging Face revision with an allow-list that excludes
the optional 5Hz language models.
"""
from __future__ import annotations

import argparse
import os
import shutil
from pathlib import Path
from typing import Sequence

MODEL_REPO = "ACE-Step/Ace-Step1.5"
MODEL_REVISION = "571cee88618ae5ef3d3fcdf79c46068ce4e2d727"
ALLOW_PATTERNS = (
    "acestep-v15-turbo/*",
    "vae/*",
    "Qwen3-Embedding-0.6B/*",
)
MIN_FREE_BYTES = 8 * 1024**3
REQUIRED_CHECKPOINT_FILES = (
    "acestep-v15-turbo/config.json",
    "acestep-v15-turbo/configuration_acestep_v15.py",
    "acestep-v15-turbo/model.safetensors",
    "acestep-v15-turbo/modeling_acestep_v15_turbo.py",
    "acestep-v15-turbo/silence_latent.pt",
    "vae/config.json",
    "vae/diffusion_pytorch_model.safetensors",
    "Qwen3-Embedding-0.6B/added_tokens.json",
    "Qwen3-Embedding-0.6B/chat_template.jinja",
    "Qwen3-Embedding-0.6B/config.json",
    "Qwen3-Embedding-0.6B/merges.txt",
    "Qwen3-Embedding-0.6B/model.safetensors",
    "Qwen3-Embedding-0.6B/special_tokens_map.json",
    "Qwen3-Embedding-0.6B/tokenizer.json",
    "Qwen3-Embedding-0.6B/tokenizer_config.json",
    "Qwen3-Embedding-0.6B/vocab.json",
)


def _configured_env_value(ace_home: Path, name: str) -> str:
    value = os.environ.get(name, "").strip()
    if value:
        return value
    try:
        from dotenv import dotenv_values

        configured = dotenv_values(ace_home / ".env").get(name)
        return str(configured or "").strip()
    except Exception:
        return ""


def _resolve_from_ace_home(ace_home: Path, value: str) -> Path:
    resolved = Path(value).expanduser()
    if not resolved.is_absolute():
        resolved = ace_home / resolved
    return resolved.resolve()


def resolve_checkpoint_directory(ace_home: Path, explicit: str = "") -> Path:
    """Match ACE-Step's ACESTEP_CHECKPOINTS_DIR / ACESTEP_PROJECT_ROOT resolution."""
    raw_checkpoint = explicit or _configured_env_value(ace_home, "ACESTEP_CHECKPOINTS_DIR")
    if raw_checkpoint:
        return _resolve_from_ace_home(ace_home, raw_checkpoint)

    project_root = _configured_env_value(ace_home, "ACESTEP_PROJECT_ROOT")
    root = _resolve_from_ace_home(ace_home, project_root) if project_root else ace_home.resolve()
    return (root / "checkpoints").resolve()


def resolve_dit_model(ace_home: Path) -> str:
    """Read the selected DiT model without printing or exposing other .env values."""
    model_name = os.environ.get("ACESTEP_CONFIG_PATH", "").strip()
    if not model_name:
        try:
            from dotenv import dotenv_values

            configured = dotenv_values(ace_home / ".env").get("ACESTEP_CONFIG_PATH")
            model_name = str(configured or "").strip()
        except Exception:
            model_name = ""
    return model_name or "acestep-v15-turbo"


def parse_args(argv: Sequence[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Download the pinned ACE-Step DiT-only core files; skip 5Hz LM weights."
    )
    parser.add_argument(
        "--ace-home",
        default=os.environ.get("ACE_STEP_HOME", str(Path.cwd())),
        help="ACE-Step source/install folder (default: ACE_STEP_HOME or current folder).",
    )
    parser.add_argument(
        "--checkpoint-dir",
        default=os.environ.get("ACESTEP_CHECKPOINTS_DIR", ""),
        help="Checkpoint folder (default: <ace-home>/checkpoints).",
    )
    return parser.parse_args(argv)


def main(argv: Sequence[str] | None = None) -> int:
    args = parse_args(argv)
    ace_home = Path(args.ace_home).expanduser().resolve()
    if not (ace_home / "acestep" / "api_server.py").is_file():
        print(f"ACE-Step source folder not found: {ace_home}")
        return 2

    dit_model = resolve_dit_model(ace_home)
    if dit_model != "acestep-v15-turbo":
        print(
            "Download blocked: this pinned CPU/DiT-only package currently supports "
            "ACESTEP_CONFIG_PATH=acestep-v15-turbo only; configured model is "
            f"{dit_model!r}. No files were downloaded."
        )
        return 7

    checkpoint_dir = resolve_checkpoint_directory(ace_home, args.checkpoint_dir)
    checkpoint_dir.mkdir(parents=True, exist_ok=True)
    free_bytes = shutil.disk_usage(checkpoint_dir).free
    if free_bytes < MIN_FREE_BYTES:
        print(
            "Download blocked: at least 8 GiB of free disk space is required "
            f"for the selected core files; available: {free_bytes / (1024**3):.2f} GiB."
        )
        return 3

    print(f"Repository: {MODEL_REPO}")
    print(f"Pinned revision: {MODEL_REVISION}")
    print(f"Destination: {checkpoint_dir}")
    print("Allow-listed folders: DiT turbo, VAE, Qwen3 text encoder")
    print("Excluded: optional 5Hz language-model folders (including the 1.7B model)")
    print("Expected download: approximately 6.34 GB, depending on cache/resume state.")
    print("No paid service, hosted GPU, or model-inference endpoint is used.")

    try:
        from huggingface_hub import snapshot_download
    except Exception as exc:
        print(f"Download blocked: huggingface_hub is unavailable in this Python environment: {exc}")
        return 4

    try:
        snapshot_download(
            repo_id=MODEL_REPO,
            revision=MODEL_REVISION,
            local_dir=str(checkpoint_dir),
            allow_patterns=list(ALLOW_PATTERNS),
        )
    except Exception as exc:
        print(f"ACE-Step core model download failed: {exc}")
        return 5

    missing = [
        name for name in REQUIRED_CHECKPOINT_FILES
        if not (checkpoint_dir / name).is_file() or (checkpoint_dir / name).stat().st_size <= 0
    ]
    if missing:
        print("Download completed but required files are missing or empty:")
        for name in missing:
            print(f"  - {name}")
        return 6

    print(f"Verified {len(REQUIRED_CHECKPOINT_FILES)} required files across DiT, VAE and Qwen3 folders.")
    print("ACE-Step DiT-only core files downloaded/resumed.")
    print("The 5Hz language model was not included.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

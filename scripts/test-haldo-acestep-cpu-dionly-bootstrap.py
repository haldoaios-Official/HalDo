#!/usr/bin/env python
"""Offline contract tests for HalDo's CPU/DiT-only ACE-Step bootstrap."""
from __future__ import annotations

import importlib.util
import os
import sys
import tempfile
import types
from unittest.mock import patch
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BOOTSTRAP_PATH = ROOT / "tools" / "haldo-music-ai-bridge" / "haldo-acestep-cpu-dionly-api.py"
DOWNLOADER_PATH = ROOT / "scripts" / "download-haldo-acestep-cpu-core-models.py"


def load_module(name: str, file_path: Path):
    spec = importlib.util.spec_from_file_location(name, file_path)
    if spec is None or spec.loader is None:
        raise AssertionError(f"Could not load {file_path}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def touch_files(root: Path, folder: str, filenames: tuple[str, ...]) -> None:
    for filename in filenames:
        target = root / folder / filename
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(b"fixture-file")


def main() -> None:
    bootstrap = load_module("haldo_cpu_bootstrap", BOOTSTRAP_PATH)
    downloader = load_module("haldo_cpu_downloader", DOWNLOADER_PATH)

    dit_files = bootstrap.REQUIRED_FILES["dit"]
    vae_files = bootstrap.REQUIRED_FILES["vae"]
    text_files = bootstrap.REQUIRED_FILES["text"]

    # A complete DiT-only set is valid even when the optional 5Hz LM is absent.
    with tempfile.TemporaryDirectory(prefix="haldo-ace-cpu-core-") as temp:
        checkpoints = Path(temp) / "checkpoints"
        touch_files(checkpoints, "acestep-v15-turbo", dit_files)
        touch_files(checkpoints, "vae", vae_files)
        touch_files(checkpoints, "Qwen3-Embedding-0.6B", text_files)
        assert bootstrap.validate_core_checkpoints(checkpoints, "acestep-v15-turbo") == []
        assert not (checkpoints / "acestep-5Hz-lm-1.7B").exists()
        assert bootstrap.resolve_core_component(
            checkpoints, "acestep-v15-turbo", "acestep-v15-turbo"
        ) == str((checkpoints / "acestep-v15-turbo").resolve())
        assert bootstrap.resolve_core_component(
            checkpoints, "acestep-v15-turbo", "vae"
        ) == str((checkpoints / "vae").resolve())
        try:
            bootstrap.resolve_core_component(
                checkpoints, "acestep-v15-turbo", "acestep-5Hz-lm-1.7B"
            )
        except RuntimeError as exc:
            assert str(exc) == "cpu_dit_only_component_not_allowlisted"
        else:
            raise AssertionError("Optional 5Hz LM must never be accepted as a CPU core component.")

        # Every required file matters; missing tokenizer/custom-code files fail closed too.
        (checkpoints / "Qwen3-Embedding-0.6B" / "tokenizer.json").unlink()
        assert bootstrap.validate_core_checkpoints(checkpoints, "acestep-v15-turbo") == ["Qwen3-Embedding-0.6B"]
        touch_files(checkpoints, "Qwen3-Embedding-0.6B", ("tokenizer.json",))

        # Empty weight/config files must never count as model readiness.
        (checkpoints / "vae" / "diffusion_pytorch_model.safetensors").write_bytes(b"")
        assert bootstrap.validate_core_checkpoints(checkpoints, "acestep-v15-turbo") == ["vae"]
        try:
            bootstrap.resolve_core_component(checkpoints, "acestep-v15-turbo", "vae")
        except RuntimeError as exc:
            assert str(exc) == "cpu_dit_only_required_component_missing"
        else:
            raise AssertionError("Missing or empty VAE files must block API component resolution.")
        # Restore the VAE fixture so the following symlink assertion isolates the DiT path.
        touch_files(checkpoints, "vae", vae_files)

        # A model folder symlink that escapes the checkpoint root must be rejected.
        outside = Path(temp) / "outside"
        touch_files(outside, "acestep-v15-turbo", dit_files)
        escaped = checkpoints / "external-dit"
        try:
            escaped.symlink_to(outside / "acestep-v15-turbo", target_is_directory=True)
        except (OSError, NotImplementedError):
            pass  # Windows runners without symlink privileges may skip this case.
        else:
            assert bootstrap.validate_core_checkpoints(checkpoints, "external-dit") == ["external-dit"]

    bootstrap_source = BOOTSTRAP_PATH.read_text(encoding="utf-8")
    assert 'os.environ["ACESTEP_DEVICE"] = "cpu"' in bootstrap_source
    assert 'os.environ["ACESTEP_LM_BACKEND"] = "pt"' in bootstrap_source
    assert 'os.environ["ACESTEP_INIT_LLM"] = "false"' in bootstrap_source
    assert 'os.environ["ACESTEP_COMPILE_MODEL"] = "false"' in bootstrap_source
    assert 'os.environ["ACESTEP_NO_INIT"] = "false"' in bootstrap_source
    assert 'os.environ["HF_HUB_OFFLINE"] = "1"' in bootstrap_source
    assert 'os.environ["TRANSFORMERS_OFFLINE"] = "1"' in bootstrap_source
    assert 'os.environ["HF_HUB_DISABLE_TELEMETRY"] = "1"' in bootstrap_source
    assert "import acestep.api.model_download as api_model_download" in bootstrap_source
    assert "api_model_download.ensure_model_downloaded = ensure_verified_api_component" in bootstrap_source
    assert "api_model_download.download_from_huggingface = cpu_dit_only_download_blocked" in bootstrap_source
    assert "api_model_download.download_from_modelscope = cpu_dit_only_download_blocked" in bootstrap_source
    assert "api_model_download.can_access_google = cpu_dit_only_download_blocked" in bootstrap_source
    assert "model_downloader._download_from_huggingface_internal = cpu_dit_only_download_blocked" in bootstrap_source
    assert "model_downloader._download_from_modelscope_internal = cpu_dit_only_download_blocked" in bootstrap_source
    assert "model_downloader.ensure_main_model = lambda" in bootstrap_source
    assert "model_downloader.ensure_dit_model = lambda" in bootstrap_source
    assert "model_downloader.ensure_vae_model = lambda" in bootstrap_source
    assert "model_downloader.download_main_model = cpu_dit_only_download_blocked" in bootstrap_source
    assert "model_downloader.download_submodel = cpu_dit_only_download_blocked" in bootstrap_source
    assert "model_downloader.download_vae = cpu_dit_only_download_blocked" in bootstrap_source
    try:
        bootstrap.cpu_dit_only_download_blocked("acestep-v15-turbo")
    except RuntimeError as exc:
        assert str(exc) == "cpu_dit_only_automatic_download_disabled"
    else:
        raise AssertionError("The CPU-only download fallback must always fail closed.")
    assert "import acestep.api.http.model_init_service as model_init_service" in bootstrap_source
    assert 'raise RuntimeError("cpu_dit_only_language_model_disabled")' in bootstrap_source
    assert "model_init_service.initialize_models_for_request = initialize_cpu_dit_only" in bootstrap_source

    assert downloader.MODEL_REPO == "ACE-Step/Ace-Step1.5"
    assert downloader.MODEL_REVISION == "571cee88618ae5ef3d3fcdf79c46068ce4e2d727"
    assert downloader.ALLOW_PATTERNS == (
        "acestep-v15-turbo/*",
        "vae/*",
        "Qwen3-Embedding-0.6B/*",
    )
    assert all("5Hz" not in pattern for pattern in downloader.ALLOW_PATTERNS)
    assert downloader.MIN_FREE_BYTES == 8 * 1024**3

    # The downloader and API wrapper must resolve the same custom checkpoint root.
    with tempfile.TemporaryDirectory(prefix="haldo-ace-cpu-config-") as temp:
        ace_home = Path(temp)
        fake_dotenv = types.ModuleType("dotenv")
        fake_dotenv.dotenv_values = lambda _path: {
            "ACESTEP_CHECKPOINTS_DIR": "shared-models/checkpoints",
            "ACESTEP_CONFIG_PATH": "acestep-v15-sft",
        }
        with patch.dict(sys.modules, {"dotenv": fake_dotenv}), patch.dict(
            os.environ, {"ACESTEP_CHECKPOINTS_DIR": "", "ACESTEP_CONFIG_PATH": ""}
        ):
            assert downloader.resolve_checkpoint_directory(ace_home) == (
                ace_home / "shared-models" / "checkpoints"
            ).resolve()
            assert downloader.resolve_checkpoint_directory(ace_home, "custom/checkpoints") == (
                ace_home / "custom" / "checkpoints"
            ).resolve()
            assert downloader.resolve_dit_model(ace_home) == "acestep-v15-sft"

        fake_dotenv.dotenv_values = lambda _path: {"ACESTEP_PROJECT_ROOT": "shared-project"}
        with patch.dict(sys.modules, {"dotenv": fake_dotenv}), patch.dict(
            os.environ, {"ACESTEP_CHECKPOINTS_DIR": "", "ACESTEP_PROJECT_ROOT": ""}
        ):
            assert downloader.resolve_checkpoint_directory(ace_home) == (
                ace_home / "shared-project" / "checkpoints"
            ).resolve()

    bootstrap_source = BOOTSTRAP_PATH.read_text(encoding="utf-8")
    assert 'os.environ.get("ACESTEP_PROJECT_ROOT"' in bootstrap_source
    assert "checkpoint_root = project_root / \"checkpoints\"" in bootstrap_source

    expected_download_files = tuple(
        f"{folder}/{filename}"
        for folder, filenames in (
            ("acestep-v15-turbo", dit_files),
            ("vae", vae_files),
            ("Qwen3-Embedding-0.6B", text_files),
        )
        for filename in filenames
    )
    assert downloader.REQUIRED_CHECKPOINT_FILES == expected_download_files

    print("PASS CPU bootstrap requires the full DiT, VAE and Qwen tokenizer/config/weight file set.")
    print("PASS CPU bootstrap accepts core files without optional 5Hz LM and blocks missing/empty files.")
    print("PASS CPU bootstrap rejects model folders that escape the checkpoint root (when symlink creation is permitted).")
    print("PASS downloader uses the pinned official revision and only the three DiT-only core folders.")
    print("RESULT: HalDo ACE-Step CPU DiT-only bootstrap tests passed.")


if __name__ == "__main__":
    main()

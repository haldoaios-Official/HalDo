#!/usr/bin/env python
"""HalDo CPU/DiT-only API entry point for a separate ACE-Step installation.

The upstream ACE-Step main-model completeness check includes its optional
1.7B 5Hz language model. This launcher narrows that in-memory check to the
selected DiT, VAE and Qwen3 text encoder. It does not modify ACE-Step files,
download models, or initialize the optional language model.
"""
from __future__ import annotations

import os
import runpy
import sys
from pathlib import Path
from typing import Iterable


REQUIRED_FILES = {
    "dit": (
        "config.json",
        "configuration_acestep_v15.py",
        "model.safetensors",
        "modeling_acestep_v15_turbo.py",
        "silence_latent.pt",
    ),
    "vae": (
        "config.json",
        "diffusion_pytorch_model.safetensors",
    ),
    "text": (
        "added_tokens.json",
        "chat_template.jinja",
        "config.json",
        "merges.txt",
        "model.safetensors",
        "special_tokens_map.json",
        "tokenizer.json",
        "tokenizer_config.json",
        "vocab.json",
    ),
}


def _has_required_files(checkpoint_root: Path, folder_name: str, filenames: Iterable[str]) -> bool:
    root = checkpoint_root.resolve()
    folder = checkpoint_root / folder_name
    try:
        folder_real = folder.resolve(strict=True)
    except OSError:
        return False
    if not folder_real.is_dir() or not folder_real.is_relative_to(root):
        return False

    for filename in filenames:
        candidate = folder_real / filename
        try:
            resolved = candidate.resolve(strict=True)
            if not resolved.is_relative_to(folder_real):
                return False
            if not resolved.is_file() or resolved.stat().st_size <= 0:
                return False
        except OSError:
            return False
    return True


def validate_core_checkpoints(checkpoint_root: Path, dit_model: str) -> list[str]:
    requirements = (
        (dit_model, REQUIRED_FILES["dit"]),
        ("vae", REQUIRED_FILES["vae"]),
        ("Qwen3-Embedding-0.6B", REQUIRED_FILES["text"]),
    )
    missing = []
    for folder_name, required_files in requirements:
        if not _has_required_files(checkpoint_root, folder_name, required_files):
            missing.append(folder_name)
    return missing


def resolve_core_component(checkpoint_root: Path, dit_model: str, component_name: str) -> str:
    """Return a path only for a complete, explicitly allow-listed CPU core component."""
    requirements = {
        dit_model: REQUIRED_FILES["dit"],
        "vae": REQUIRED_FILES["vae"],
        "Qwen3-Embedding-0.6B": REQUIRED_FILES["text"],
    }
    filenames = requirements.get(component_name)
    if filenames is None:
        raise RuntimeError("cpu_dit_only_component_not_allowlisted")
    if not _has_required_files(checkpoint_root, component_name, filenames):
        raise RuntimeError("cpu_dit_only_required_component_missing")
    return str((checkpoint_root / component_name).resolve())


def ensure_cpu_core_component(
    checkpoint_root: Path, dit_model: str, component_name: str, *_args, **_kwargs
) -> str:
    """ACE-Step callback replacement: verify local files and never download anything."""
    return resolve_core_component(checkpoint_root, dit_model, component_name)


def cpu_dit_only_download_blocked(*_args, **_kwargs):
    raise RuntimeError("cpu_dit_only_automatic_download_disabled")


def main() -> None:
    ace_home = Path(os.environ.get("ACE_STEP_HOME", str(Path.cwd()))).expanduser().resolve()
    api_file = ace_home / "acestep" / "api_server.py"
    if not api_file.is_file():
        raise SystemExit(f"[HalDo] ACE-Step API file not found: {api_file}")

    os.chdir(ace_home)
    try:
        from dotenv import load_dotenv

        load_dotenv(ace_home / ".env", override=False)
    except Exception:
        pass

    dit_model = os.environ.get("ACESTEP_CONFIG_PATH", "acestep-v15-turbo").strip()
    if not dit_model or Path(dit_model).name != dit_model or dit_model in {".", ".."}:
        raise SystemExit("[HalDo] Invalid ACESTEP_CONFIG_PATH for the CPU-only starter.")

    configured_checkpoints = os.environ.get("ACESTEP_CHECKPOINTS_DIR", "").strip()
    if configured_checkpoints:
        checkpoint_root = Path(configured_checkpoints).expanduser()
        if not checkpoint_root.is_absolute():
            checkpoint_root = ace_home / checkpoint_root
    else:
        configured_project_root = os.environ.get("ACESTEP_PROJECT_ROOT", "").strip()
        project_root = Path(configured_project_root).expanduser() if configured_project_root else ace_home
        if not project_root.is_absolute():
            project_root = ace_home / project_root
        checkpoint_root = project_root / "checkpoints"
    checkpoint_root = checkpoint_root.resolve()
    missing = validate_core_checkpoints(checkpoint_root, dit_model)
    if missing:
        print("[HalDo] CPU-only API startup blocked; required core weights are missing:")
        for name in missing:
            print(f"  - {name}")
        print(
            "[HalDo] No automatic download was attempted. Run "
            "scripts/download-haldo-acestep-cpu-core-models.py explicitly."
        )
        raise SystemExit(10)

    # Enforce the documented CPU DiT-only mode for this process.
    os.environ["ACESTEP_DEVICE"] = "cpu"
    os.environ["ACESTEP_LM_BACKEND"] = "pt"
    os.environ["ACESTEP_INIT_LLM"] = "false"
    os.environ["ACESTEP_COMPILE_MODEL"] = "false"
    # Load the already-verified DiT/VAE/text-encoder at API startup so the
    # Bridge healthcheck can confirm audio readiness before enabling the UI.
    # Missing files were rejected above; this path never triggers auto-download.
    os.environ["ACESTEP_NO_INIT"] = "false"
    # No model/runtime dependency may silently fetch extra files during API
    # startup. The explicit allow-listed downloader is the only networked step.
    os.environ["HF_HUB_OFFLINE"] = "1"
    os.environ["TRANSFORMERS_OFFLINE"] = "1"
    os.environ["HF_HUB_DISABLE_TELEMETRY"] = "1"

    sys.path.insert(0, str(ace_home))
    try:
        import acestep.model_downloader as model_downloader
    except Exception as exc:
        raise SystemExit(f"[HalDo] Could not import ACE-Step model registry: {exc}") from exc

    # check_main_model_exists() reads this module-level list at call time.
    # Excluding the optional 5Hz LM prevents an unnecessary full-repository
    # download when all three DiT-only runtime components are already present.
    model_downloader.MAIN_MODEL_COMPONENTS = [
        dit_model,
        "vae",
        "Qwen3-Embedding-0.6B",
    ]

    # Disable every upstream auto-download path in this CPU process. The API
    # startup callback and handler-level fallback must resolve only the already
    # verified component files; they may never fall back to a full snapshot.
    try:
        import acestep.api.model_download as api_model_download
    except Exception as exc:
        raise SystemExit(f"[HalDo] Could not install API download guard: {exc}") from exc

    def ensure_verified_api_component(model_name, _requested_checkpoint_dir, *_args, **_kwargs):
        return ensure_cpu_core_component(checkpoint_root, dit_model, str(model_name))

    api_model_download.ensure_model_downloaded = ensure_verified_api_component
    api_model_download.download_from_huggingface = cpu_dit_only_download_blocked
    api_model_download.download_from_modelscope = cpu_dit_only_download_blocked
    api_model_download.can_access_google = cpu_dit_only_download_blocked
    model_downloader._download_from_huggingface_internal = cpu_dit_only_download_blocked
    model_downloader._download_from_modelscope_internal = cpu_dit_only_download_blocked
    model_downloader.ensure_main_model = lambda *_args, **_kwargs: (
        (not validate_core_checkpoints(checkpoint_root, dit_model)),
        "CPU DiT-only core checkpoints verified; no download attempted.",
    )
    model_downloader.ensure_dit_model = lambda model_name, *_args, **_kwargs: (
        (str(model_name) == dit_model and _has_required_files(
            checkpoint_root, dit_model, REQUIRED_FILES["dit"]
        )),
        "Configured CPU DiT-only checkpoint verified; no download attempted.",
    )
    model_downloader.ensure_vae_model = lambda vae_variant=None, *_args, **_kwargs: (
        ((vae_variant in (None, "official")) and _has_required_files(
            checkpoint_root, "vae", REQUIRED_FILES["vae"]
        )),
        "Official CPU DiT-only VAE verified; no download attempted.",
    )
    model_downloader.download_main_model = cpu_dit_only_download_blocked
    model_downloader.download_submodel = cpu_dit_only_download_blocked
    model_downloader.download_vae = cpu_dit_only_download_blocked

    # Defense in depth: the ACE-Step API exposes /v1/init separately from the
    # HalDo Bridge. Reject direct LM init requests in this CPU process too,
    # before the upstream route can download any 5Hz checkpoint.
    try:
        import acestep.api.http.model_init_service as model_init_service
    except Exception as exc:
        raise SystemExit(f"[HalDo] Could not install CPU-only API guard: {exc}") from exc

    upstream_initialize = model_init_service.initialize_models_for_request

    def initialize_cpu_dit_only(*args, **kwargs):
        requested_init_llm = kwargs.get(
            "init_llm", args[2] if len(args) > 2 else False
        )
        if requested_init_llm:
            raise RuntimeError("cpu_dit_only_language_model_disabled")
        kwargs["init_llm"] = False
        return upstream_initialize(*args, **kwargs)

    model_init_service.initialize_models_for_request = initialize_cpu_dit_only

    print("[HalDo] Starting ACE-Step API in CPU / DiT-only mode.")
    print("[HalDo] Required DiT, VAE and text-encoder files are present.")
    print("[HalDo] Optional 5Hz language model remains disabled; no model download is performed here.")
    runpy.run_module("acestep.api_server", run_name="__main__")


if __name__ == "__main__":
    main()

import io
import json
import logging
import shutil
import subprocess
import sys
import urllib.error
import urllib.request
import zipfile
from pathlib import Path
from typing import Any, Dict, List, Optional

logger = logging.getLogger("scada_updater")

PROJECT_ROOT = Path(__file__).resolve().parent.parent
BACKEND_DIR = PROJECT_ROOT / "backend"
FRONTEND_DIR = PROJECT_ROOT / "frontend"
CONFIG_FILE = BACKEND_DIR / "config.json"
VERSION_FILE = BACKEND_DIR / ".app_version.json"

DEFAULT_OWNER = "n00bcooD3R"
DEFAULT_REPO = "grindwell_temp"
DEFAULT_BRANCH = "main"


def _run_git(args: List[str], timeout: int = 30) -> subprocess.CompletedProcess:
    return subprocess.run(
        ["git", *args],
        cwd=str(PROJECT_ROOT),
        capture_output=True,
        text=True,
        timeout=timeout,
        check=False,
    )


def _has_git_repo() -> bool:
    return (PROJECT_ROOT / ".git").is_dir() and shutil.which("git") is not None


def _github_api_json(path: str, timeout: int = 15) -> Any:
    url = f"https://api.github.com/repos/{DEFAULT_OWNER}/{DEFAULT_REPO}{path}"
    req = urllib.request.Request(
        url,
        headers={
            "Accept": "application/vnd.github+json",
            "User-Agent": "Industrial-SCADA-Dashboard-Updater",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _read_local_config() -> Optional[dict]:
    if not CONFIG_FILE.is_file():
        return None
    try:
        return json.loads(CONFIG_FILE.read_text(encoding="utf-8"))
    except Exception:
        return None


def _merge_preserved_config(previous_cfg: Optional[dict]) -> None:
    """Keep local user settings (PLC IP, password, etc.) while retaining any new keys."""
    if previous_cfg is None:
        return
    try:
        if CONFIG_FILE.is_file():
            incoming = json.loads(CONFIG_FILE.read_text(encoding="utf-8"))
            if isinstance(incoming, dict):
                merged = {**incoming, **previous_cfg}
                CONFIG_FILE.write_text(json.dumps(merged, indent=2), encoding="utf-8")
                return
        CONFIG_FILE.write_text(json.dumps(previous_cfg, indent=2), encoding="utf-8")
    except Exception as exc:
        logger.warning(f"Failed to merge preserved config.json: {exc}")


def check_for_updates() -> Dict[str, Any]:
    """Compare local files/commit against GitHub origin/main."""
    repo_url = f"https://github.com/{DEFAULT_OWNER}/{DEFAULT_REPO}"

    if _has_git_repo():
        fetch_res = _run_git(["fetch", "origin", DEFAULT_BRANCH], timeout=25)
        if fetch_res.returncode != 0:
            err_text = (fetch_res.stderr or fetch_res.stdout or "git fetch failed").strip()
            raise RuntimeError(f"Unable to reach GitHub: {err_text}")

        local_sha = _run_git(["rev-parse", "HEAD"]).stdout.strip()
        local_short = _run_git(["rev-parse", "--short", "HEAD"]).stdout.strip()
        local_msg = _run_git(["log", "-1", "--pretty=%s", "HEAD"]).stdout.strip()
        local_date = _run_git(["log", "-1", "--pretty=%ci", "HEAD"]).stdout.strip()

        remote_ref = f"origin/{DEFAULT_BRANCH}"
        remote_sha = _run_git(["rev-parse", remote_ref]).stdout.strip()
        remote_short = _run_git(["rev-parse", "--short", remote_ref]).stdout.strip()
        remote_msg = _run_git(["log", "-1", "--pretty=%s", remote_ref]).stdout.strip()
        remote_date = _run_git(["log", "-1", "--pretty=%ci", remote_ref]).stdout.strip()

        behind_raw = _run_git(["rev-list", "--count", f"HEAD..{remote_ref}"]).stdout.strip()
        commits_behind = int(behind_raw) if behind_raw.isdigit() else 0

        commits: List[Dict[str, str]] = []
        changed_files: List[Dict[str, str]] = []

        if commits_behind > 0:
            log_res = _run_git(["log", "--pretty=format:%h|%s", "-n", "15", f"HEAD..{remote_ref}"])
            for line in log_res.stdout.splitlines():
                if "|" in line:
                    sha, msg = line.split("|", 1)
                    commits.append({"sha": sha.strip(), "message": msg.strip()})

            diff_res = _run_git(["diff", "--name-status", f"HEAD..{remote_ref}"])
            for line in diff_res.stdout.splitlines():
                parts = line.split("\t", 1)
                if len(parts) == 2:
                    changed_files.append({"status": parts[0].strip(), "path": parts[1].strip()})

        return {
            "success": True,
            "method": "git",
            "repo_url": repo_url,
            "branch": DEFAULT_BRANCH,
            "update_available": commits_behind > 0,
            "commits_behind": commits_behind,
            "current_commit": {
                "sha": local_sha,
                "short": local_short,
                "message": local_msg,
                "date": local_date,
            },
            "remote_commit": {
                "sha": remote_sha,
                "short": remote_short,
                "message": remote_msg,
                "date": remote_date,
            },
            "commits": commits,
            "changed_files": changed_files,
        }

    # Fallback when .git or git CLI is not present (e.g. copied folder)
    local_sha = None
    if VERSION_FILE.is_file():
        try:
            local_sha = json.loads(VERSION_FILE.read_text(encoding="utf-8")).get("sha")
        except Exception:
            local_sha = None

    try:
        remote_data = _github_api_json(f"/commits/{DEFAULT_BRANCH}")
    except urllib.error.URLError as exc:
        raise RuntimeError(f"Unable to reach GitHub API: {exc.reason}") from exc

    remote_sha = remote_data.get("sha", "")
    remote_commit_info = remote_data.get("commit", {})
    remote_msg = (remote_commit_info.get("message") or "").splitlines()[0]
    remote_date = (remote_commit_info.get("committer") or {}).get("date", "")

    commits: List[Dict[str, str]] = []
    changed_files: List[Dict[str, str]] = []
    commits_behind = 0
    update_available = local_sha != remote_sha

    if local_sha and remote_sha and local_sha != remote_sha:
        try:
            cmp_data = _github_api_json(f"/compare/{local_sha}...{remote_sha}")
            commits_behind = int(cmp_data.get("ahead_by", 0))
            update_available = commits_behind > 0
            for c in cmp_data.get("commits", [])[-15:]:
                msg = ((c.get("commit") or {}).get("message") or "").splitlines()[0]
                commits.append({"sha": (c.get("sha") or "")[:7], "message": msg})
            for f in cmp_data.get("files", []):
                changed_files.append({
                    "status": (f.get("status") or "M")[:1].upper(),
                    "path": f.get("filename", ""),
                })
        except Exception:
            commits_behind = 1
    elif not local_sha:
        commits_behind = 1

    return {
        "success": True,
        "method": "github_api",
        "repo_url": repo_url,
        "branch": DEFAULT_BRANCH,
        "update_available": update_available,
        "commits_behind": commits_behind,
        "unknown_local_version": local_sha is None,
        "current_commit": {
            "sha": local_sha or "",
            "short": local_sha[:7] if local_sha else "unknown",
            "message": "Local version" if local_sha else "Copied folder (no .git history)",
            "date": "",
        },
        "remote_commit": {
            "sha": remote_sha,
            "short": remote_sha[:7],
            "message": remote_msg,
            "date": remote_date,
        },
        "commits": commits,
        "changed_files": changed_files,
    }


def _post_update_tasks(changed_paths: List[str]) -> Dict[str, bool]:
    installed_requirements = False
    rebuilt_frontend = False

    if any(p.replace("\\", "/") == "backend/requirements.txt" for p in changed_paths):
        req_file = BACKEND_DIR / "requirements.txt"
        if req_file.is_file():
            res = subprocess.run(
                [sys.executable, "-m", "pip", "install", "-r", str(req_file)],
                cwd=str(BACKEND_DIR),
                capture_output=True,
                text=True,
                timeout=180,
                check=False,
            )
            installed_requirements = res.returncode == 0

    frontend_changed = any(p.replace("\\", "/").startswith("frontend/") for p in changed_paths)
    if frontend_changed and shutil.which("npm") is not None and (FRONTEND_DIR / "package.json").is_file():
        if not (FRONTEND_DIR / "node_modules").is_dir():
            subprocess.run(
                ["npm", "install"],
                cwd=str(FRONTEND_DIR),
                capture_output=True,
                text=True,
                timeout=240,
                shell=True,
                check=False,
            )
        build_res = subprocess.run(
            ["npm", "run", "build"],
            cwd=str(FRONTEND_DIR),
            capture_output=True,
            text=True,
            timeout=180,
            shell=True,
            check=False,
        )
        rebuilt_frontend = build_res.returncode == 0

    return {
        "installed_requirements": installed_requirements,
        "rebuilt_frontend": rebuilt_frontend,
    }


def apply_updates() -> Dict[str, Any]:
    """Pull or download the latest changes from GitHub while preserving local config/data."""
    status = check_for_updates()
    if not status.get("update_available"):
        return {
            "success": True,
            "updated": False,
            "message": "Already up to date with GitHub.",
            "current_commit": status.get("current_commit"),
        }

    previous_cfg = _read_local_config()
    changed_paths = [f["path"] for f in status.get("changed_files", [])]

    if _has_git_repo():
        # Preserve local config/uncommitted state cleanly so git pull doesn't abort
        dirty_res = _run_git(["status", "--porcelain"])
        stashed = False
        if dirty_res.stdout.strip():
            stash_res = _run_git(["stash", "push", "--include-untracked", "-m", "scada-auto-updater"])
            stashed = stash_res.returncode == 0 and "No local changes" not in stash_res.stdout

        pull_res = _run_git(["pull", "--ff-only", "origin", DEFAULT_BRANCH], timeout=60)
        if pull_res.returncode != 0:
            if stashed:
                _run_git(["stash", "pop"])
            err_msg = (pull_res.stderr or pull_res.stdout or "git pull failed").strip()
            raise RuntimeError(f"Update failed during git pull: {err_msg}")

        if stashed:
            _run_git(["stash", "drop"])

        _merge_preserved_config(previous_cfg)
        post = _post_update_tasks(changed_paths)
        new_short = _run_git(["rev-parse", "--short", "HEAD"]).stdout.strip()

        return {
            "success": True,
            "updated": True,
            "method": "git",
            "new_commit": new_short,
            "changed_files": status.get("changed_files", []),
            "installed_requirements": post["installed_requirements"],
            "rebuilt_frontend": post["rebuilt_frontend"],
            "message": f"Updated to {new_short} from GitHub. Refreshing application...",
        }

    # Zipball fallback for non-git deployments
    zip_url = f"https://github.com/{DEFAULT_OWNER}/{DEFAULT_REPO}/archive/refs/heads/{DEFAULT_BRANCH}.zip"
    req = urllib.request.Request(zip_url, headers={"User-Agent": "Industrial-SCADA-Dashboard-Updater"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        zip_bytes = resp.read()

    skip_prefixes = (".git/", "backend/.venv/", "frontend/node_modules/", "graphify-out/")
    skip_exact = {"backend/scada_logs.db", "backend/config.json"}
    updated_files: List[str] = []

    with zipfile.ZipFile(io.BytesIO(zip_bytes)) as zf:
        for info in zf.infolist():
            if info.is_dir():
                continue
            parts = info.filename.split("/", 1)
            if len(parts) < 2 or not parts[1]:
                continue
            rel_path = parts[1]
            if any(rel_path.startswith(p) for p in skip_prefixes) or rel_path in skip_exact:
                continue
            dest = PROJECT_ROOT / rel_path
            dest.parent.mkdir(parents=True, exist_ok=True)
            with zf.open(info, "r") as src, open(dest, "wb") as dst:
                shutil.copyfileobj(src, dst)
            updated_files.append(rel_path)

    _merge_preserved_config(previous_cfg)
    remote_commit = status.get("remote_commit", {})
    VERSION_FILE.write_text(json.dumps({"sha": remote_commit.get("sha", "")}, indent=2), encoding="utf-8")
    post = _post_update_tasks(updated_files)

    return {
        "success": True,
        "updated": True,
        "method": "github_zip",
        "new_commit": remote_commit.get("short", ""),
        "changed_files": [{"status": "M", "path": p} for p in updated_files[:30]],
        "installed_requirements": post["installed_requirements"],
        "rebuilt_frontend": post["rebuilt_frontend"],
        "message": f"Updated to {remote_commit.get('short', 'latest')} from GitHub.",
    }

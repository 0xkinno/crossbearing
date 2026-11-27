"""Fails if any commit in the range carries AI assistant authorship or trailers."""
import os
import re
import subprocess
import sys

TRAILER = re.compile(
    r"(?im)^\s*(co-authored-by:.*(claude|anthropic)|claude-session:|.*generated with.*claude code)"
)
IDENTITY = re.compile(r"claude|anthropic", re.I)


def main() -> int:
    base = os.environ.get("BASE_SHA", "")
    head = os.environ.get("HEAD_SHA", "") or "HEAD"
    rng = f"{base}..{head}" if base and not set(base) <= {"0"} else head
    try:
        commits = subprocess.check_output(["git", "rev-list", rng], text=True).split()
    except subprocess.CalledProcessError:
        commits = subprocess.check_output(["git", "rev-list", head], text=True).split()
    bad = False
    for sha in commits:
        raw = subprocess.check_output(
            ["git", "show", "-s", "--format=%an%n%ae%n%cn%n%ce%n%B", sha],
            text=True, errors="replace", encoding="utf-8")
        parts = raw.split("\n", 4)
        if len(parts) < 5:
            continue
        an, ae, cn, ce, body = parts
        if IDENTITY.search(" ".join([an, ae, cn, ce])) or TRAILER.search(body):
            print(f"FAIL: {sha} carries Claude or Anthropic attribution.")
            bad = True
        if an != "0xkinno":
            print(f"FAIL: {sha} author is {an!r}, expected 0xkinno.")
            bad = True
    if bad:
        print("Remove the attribution and push corrected commits.")
        return 1
    print(f"PASS: {len(commits)} commits, all by 0xkinno, no AI attribution.")
    return 0


if __name__ == "__main__":
    sys.exit(main())

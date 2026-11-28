#!/usr/bin/env bash
# One command for a GitHub Codespace: installs Google Chrome and a virtual screen, then runs
# the on-device reading. Pick a machine with 8 cores if offered, otherwise 4 cores and 16 GB.
set -euo pipefail
cd "$(dirname "$0")/.."

echo "== Machine"
nproc
free -g | head -2
df -h . | tail -1

if ! command -v google-chrome >/dev/null; then
  echo "== Installing Google Chrome from dl.google.com"
  curl -sSL -o /tmp/chrome.deb https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb
  sudo apt-get update -qq
  sudo apt-get install -y -qq /tmp/chrome.deb xvfb >/dev/null
fi
command -v xvfb-run >/dev/null || sudo apt-get install -y -qq xvfb >/dev/null
google-chrome --version

if ! node -e 'process.exit(typeof WebSocket === "function" ? 0 : 1)'; then
  echo "== Switching to Node 24"
  # shellcheck disable=SC1091
  source "${NVM_DIR:-/usr/local/share/nvm}/nvm.sh"
  nvm install 24 >/dev/null
  nvm use 24 >/dev/null
fi

echo "== On-device reading"
xvfb-run -a node scripts/nano_run.mjs --download

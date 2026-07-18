#!/bin/bash
# start.sh
# Armonia Illustrata — standalone static webapp (port 8640)
# Run from terminal: bash start.sh

set -e

REPO_ROOT="$(cd "$(dirname "$0")" && pwd)"

# python3.11 where available, plain python3 elsewhere.
PY="$(command -v python3.11 || command -v python3)"

exec "$PY" "$REPO_ROOT/serve.py"

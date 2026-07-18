#!/bin/bash
# install.sh
# One-command install on macOS: registers the launchd agent (autostart at
# login, auto-restart on crash) and verifies the service is up.
#
#   cd <repo-root> && git pull && bash install.sh
#
# The plist is generated from THIS checkout's real path, so the same script
# works whether the repo lives on the Intel Mac or the M4.

set -e

REPO_ROOT="$(cd "$(dirname "$0")" && pwd)"
LABEL="com.gigio.armonia-illustrata"
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
PORT=8640

echo "▸ Repo: $REPO_ROOT"
mkdir -p "$REPO_ROOT/logs" "$HOME/Library/LaunchAgents"

cat > "$PLIST" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>$LABEL</string>

    <key>ProgramArguments</key>
    <array>
        <string>/bin/bash</string>
        <string>$REPO_ROOT/start.sh</string>
    </array>

    <key>WorkingDirectory</key>
    <string>$REPO_ROOT</string>

    <key>EnvironmentVariables</key>
    <dict>
        <key>PATH</key>
        <string>/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin</string>
        <key>PYTHONUNBUFFERED</key>
        <string>1</string>
    </dict>

    <key>RunAtLoad</key>
    <true/>

    <key>KeepAlive</key>
    <true/>

    <key>StandardOutPath</key>
    <string>$REPO_ROOT/logs/armonia-illustrata.stdout.log</string>

    <key>StandardErrorPath</key>
    <string>$REPO_ROOT/logs/armonia-illustrata.stderr.log</string>
</dict>
</plist>
EOF

echo "▸ Plist scritto in $PLIST"

launchctl unload "$PLIST" 2>/dev/null || true
launchctl load "$PLIST"
echo "▸ launchd agent caricato ($LABEL)"

sleep 2
if curl -sf "http://localhost:$PORT/health" >/dev/null; then
    LAN_IP="$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || true)"
    echo "✅ Armonia Illustrata attiva → http://localhost:$PORT"
    [ -n "$LAN_IP" ] && echo "   Dalla rete di casa (iPad/telefono) → http://$LAN_IP:$PORT"
else
    echo "⚠️  Il servizio non risponde ancora su http://localhost:$PORT/health"
    echo "   Se il Mac blocca launchd nella cartella del repo serve la Full Disk"
    echo "   Access una tantum: System Settings → Privacy & Security → Full Disk"
    echo "   Access → aggiungi Terminal.app, poi ricarica:"
    echo "     launchctl unload $PLIST && launchctl load $PLIST"
    echo "   Avvio manuale sempre disponibile: bash start.sh &"
    echo "   Log: $REPO_ROOT/logs/armonia-illustrata.stderr.log"
    exit 1
fi

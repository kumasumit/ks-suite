#!/bin/bash
# Connects/resolves Lumio Google TV and Google Pixel over ADB wireless debugging.
# Usage:
#   scripts/adb-devices.sh
set -euo pipefail

TV_ADDR="${KS_TV_ADDR:-192.168.1.7:5555}"

echo "Connecting Lumio TV ($TV_ADDR)..."
adb connect "$TV_ADDR" >/dev/null 2>&1 || true

# Discover Google Pixel wireless debugging endpoints via mDNS (port changes after reconnect).
while IFS= read -r line; do
  if [[ "$line" == *"_adb-tls-connect._tcp"* || "$line" == *"_adb._tcp"* ]]; then
    addr="$(printf '%s\n' "$line" | awk '{print $NF}')"
    if [[ -n "$addr" && "$addr" != "$TV_ADDR" ]]; then
      echo "Connecting mDNS ADB device ($addr)..."
      adb connect "$addr" >/dev/null 2>&1 || true
    fi
  fi
done < <(adb mdns services 2>/dev/null || true)

adb devices -l

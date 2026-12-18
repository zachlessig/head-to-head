#!/bin/bash
# The iPhone app gets its own Mapbox key, kept in this Mac's Keychain and written into the app's
# copy of the site at build time, so it never lands in this public repo. The website's key in
# js/app.js only works from the website's own address; the app sends no address, so it can't use it.
set -euo pipefail
cd "$(dirname "$0")/.."
KEY=$(security find-generic-password -a head-to-head -s mapbox-app-token -w 2>/dev/null || true)
if [[ ! "$KEY" =~ ^pk\.[A-Za-z0-9._-]+$ ]]; then
  echo "No iPhone map key in Keychain (account head-to-head, service mapbox-app-token)." >&2
  echo "Without it the app's satellite map stays blank." >&2
  exit 1
fi
printf '\nwindow.H2H_MAPBOX_APP_TOKEN = "%s";\n' "$KEY" >> www/js/config.js

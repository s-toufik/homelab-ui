#!/bin/sh
set -eu

mkdir -p /tmp/portal
printf '{"issuer":"%s","clientId":"%s"}' "$OIDC_ISSUER" "$OIDC_CLIENT_ID" > /tmp/portal/config.json
printf '%s' "$PORTAL_LINKS" > /tmp/portal/platform.json
printf '%s' "$PORTAL_MAP" > /tmp/portal/map.json

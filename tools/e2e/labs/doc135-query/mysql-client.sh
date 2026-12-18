#!/bin/sh
set -eu
# Docker Desktop bind mounts can be world-writable; MySQL ignores such option files.
# A private tmpfs copy has Linux permissions, is never echoed and is removed on exit.
umask 077
client_file=$(mktemp /run/doc135/client.XXXXXX)
trap 'rm -f "$client_file"' EXIT HUP INT TERM
cat /run/secrets/root_client > "$client_file"
mysql --defaults-extra-file="$client_file" "$@"

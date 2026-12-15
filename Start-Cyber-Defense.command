#!/bin/sh
set -eu
cd "$(dirname "$0")"
NODE=node
if [ -x ./runtime/node ]; then NODE=./runtime/node; fi
if ! "$NODE" -e 'process.exit(Number(process.versions.node.split(".")[0]) < 22 ? 1 : 0)'; then
  printf '%s\n' 'Node.js 22+ required. Use a portable bundle or install Node.js from https://nodejs.org/'
  exit 1
fi
exec "$NODE" tools/launch.mjs "$@"

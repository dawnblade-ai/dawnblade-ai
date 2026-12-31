#!/bin/bash
# full suite in 4 lanes, one process pool each: lanes.sh <repo> <outdir>
cd "$1"; mkdir -p "$2"; ls test/*.test.js | awk -v o="$2" '{print > (o "/l" (NR%4))}'
for i in 0 1 2 3; do node --test --test-concurrency=1 $(cat "$2/l$i") > "$2/out$i.txt" 2>&1 & done; wait; echo done > "$2/done"

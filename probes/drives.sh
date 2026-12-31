#!/bin/bash
# drives.sh <repo> <out> <n lanes> < list of "name|cmd"
cd "$1"; mkdir -p "$2"; O="$2"
run(){ n="${1%%|*}"; c="${1#*|}"; s=$(date +%s); timeout 1500 bash -c "$c" > "$O/$n.txt" 2>&1; echo "$n exit $? $(( $(date +%s)-s ))s" >> "$O/summary"; }
export -f run; export O; xargs -d '\n' -P "$3" -I{} bash -c 'run "$@"' _ {}; echo ALLDONE >> "$O/summary"

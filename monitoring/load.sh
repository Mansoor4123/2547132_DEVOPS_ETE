#!/bin/sh
# Simulates high traffic for a number of seconds (default 180).
end=$(( $(date +%s) + ${1:-180} ))
echo "Sending load until $(date -r $end +%T) ..."
for i in 1 2 3 4 5 6 7 8 9 10 11 12; do
  (while [ $(date +%s) -lt $end ]; do curl -s -m 10 -o /dev/null "http://localhost:30500/load?ms=150"; done) &
done
wait
echo "Load finished."

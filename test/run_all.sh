#!/bin/sh
# Runs every check against the readable source and the built page.
# usage: sh test/run_all.sh
cd "$(dirname "$0")" || exit 1
fail=0
for FILE in ../src/index.html ../index.html; do
  echo "== $FILE"
  for t in checks checks02 checks_ach checks_audio checks_auto checks_fate checks_night checks_odds checks_owner checks_people checks_real checks_resume checks_space checks_survival checks_options checks_keys checks_app checks_bent; do
    out=$(CATGAME_FILE="$FILE" node "$t.js" 2>&1 | tail -1)
    echo "$t: $out"
    case "$out" in *PASSED*) ;; *) fail=1 ;; esac
  done
done
node reveal_unit.js > /dev/null || fail=1
[ "$fail" = 0 ] && echo "ALL PASSED" || { echo "SOMETHING FAILED"; exit 1; }

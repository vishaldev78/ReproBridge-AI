#!/bin/bash
# Generate FixMate narration segments with jam (elderly gentleman) voice - with 429 backoff
set -u
cd /home/z/my-project/video-work
VOICE="jam"
SPEED="1.0"
mkdir -p audio
fail=0
for f in seg_*.txt; do
  n="${f%.txt}"
  out="./audio/${n}.wav"
  if [ -s "$out" ]; then
    echo "SKIP ${n} (exists)"
    continue
  fi
  line=$(cat "$f")
  echo ">>> Generating ${n} (${#line} chars)"
  ok=0
  for attempt in 1 2 3 4; do
    if z-ai tts -i "$line" -o "$out" -v "$VOICE" -s "$SPEED" -f wav >/dev/null 2>&1; then
      ok=1
      break
    fi
    echo "  backoff wait ${attempt}/4 for ${n}..."
    sleep 25
  done
  if [ $ok -eq 1 ]; then
    d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$out" 2>/dev/null)
    echo "  OK ${n} duration=${d}s"
  else
    echo "  FAIL ${n}"
    fail=1
  fi
  sleep 12
done
echo "DONE fail=$fail"

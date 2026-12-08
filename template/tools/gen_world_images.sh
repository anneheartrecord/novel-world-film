#!/bin/sh
# Generate the backdrop images listed in assets/world/prompts.tsv (name<TAB>prompt, one per line, in the order they
# matter: longest on screen first), three at a time, through the skill's local agy_image.py. Skips names already made.
# Start this before anything else in the project: on a busy night 19 images took about three hours.
#   sh tools/gen_world_images.sh
# A 503 (busy) or quota error means wait and run it again later; don't switch to another image service.
cd "$(dirname "$0")/.."
A="$(python3 -c 'import sys; sys.path.insert(0, "tools"); from _skill import scripts_dir; print(scripts_dir())')/agy_image.py"
# shared style line, appended to every prompt; keep the subject in the upper middle and the ground dark
STYLE="${STYLE:-Dark cinematic concept art, warm amber lamplight against deep black and blood-red shadows, volumetric fog, subtle film grain, wide establishing shot, main subject in the upper middle, darker ground at the bottom, eerie and quiet, highly detailed, no text.}"
n=0
while IFS="$(printf '\t')" read -r name prompt; do
  [ -z "$name" ] && continue
  [ -f "assets/world/$name.png" ] && continue
  # < /dev/null matters: without it the background python reads the rest of prompts.tsv from this loop's stdin,
  # and the next lines come out cut short (wrong file names, prompts glued onto names)
  python3 "$A" "$prompt. $STYLE" "assets/world/$name.png" --aspect 16:9 < /dev/null > "assets/world/$name.log" 2>&1 &
  n=$((n+1)); [ $((n % 3)) -eq 0 ] && wait
done < assets/world/prompts.tsv
wait; ls assets/world/*.png 2>/dev/null | grep -v raw.png | wc -l

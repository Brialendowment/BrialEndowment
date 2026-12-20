#!/usr/bin/env bash
# Turn a folder of p16_pNNN.wav files into site/kids/english/audio/pNNN.mp3
#   tools/kids_english/encode_audio.sh /path/to/wav_folder [--force]
# Each file: leading and trailing silence cut down to 0.3 s (so any silence over 0.5 s is trimmed;
# pauses inside the track are left alone), loudness normalized to -16 LUFS (true peak -1.5 dB, two pass),
# mono, 44.1 kHz, MP3 48 kbps. Existing MP3s are skipped unless --force.
# Then run: python3 tools/kids_english/build_pages.py   (turns "Audio coming soon" into play buttons)
set -euo pipefail
IN="${1:?usage: encode_audio.sh WAV_FOLDER [--force]}"
FORCE="${2:-}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
OUT="$ROOT/site/kids/english/audio"
mkdir -p "$OUT"
command -v ffmpeg >/dev/null || { echo "ffmpeg not found"; exit 1; }

TRIM="silenceremove=start_periods=1:start_duration=0:start_threshold=-50dB:start_silence=0.3,areverse,\
silenceremove=start_periods=1:start_duration=0:start_threshold=-50dB:start_silence=0.3,areverse"

n=0; shopt -s nullglob
for wav in "$IN"/p16_p[0-9][0-9][0-9].wav; do
  base="$(basename "$wav" .wav)"; id="${base#p16_}"          # pNNN
  mp3="$OUT/$id.mp3"
  if [[ -f "$mp3" && "$FORCE" != "--force" ]]; then echo "skip $id (exists)"; continue; fi
  # pass 1: measure loudness after trimming
  stats="$(ffmpeg -hide_banner -nostats -i "$wav" -af "$TRIM,aformat=channel_layouts=mono,loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json" -f null - 2>&1 \
           | sed -n '/^{/,/^}/p')"
  get() { echo "$stats" | sed -n "s/.*\"$1\" : \"\([^\"]*\)\".*/\1/p"; }
  LN="loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=$(get input_i):measured_TP=$(get input_tp):measured_LRA=$(get input_lra):measured_thresh=$(get input_thresh):offset=$(get target_offset):linear=true"
  # pass 2: write the MP3
  ffmpeg -hide_banner -loglevel error -y -i "$wav" \
    -af "$TRIM,aformat=channel_layouts=mono,$LN" -ar 44100 -ac 1 \
    -c:a libmp3lame -b:a 48k -map_metadata -1 -id3v2_version 3 -metadata title="English for Kids page ${id#p}" "$mp3"
  echo "ok   $id"; n=$((n+1))
done
echo "$n file(s) encoded into $OUT"

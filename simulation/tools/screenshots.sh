#!/bin/sh
# Captures README screenshots with headless Chrome (app must be served: npm run preview -- --port 4317)
CH="/c/Program Files/Google/Chrome/Application/chrome.exe"
OUT="$(cd "$(dirname "$0")/../screenshots" && pwd -W 2>/dev/null || pwd)"
PROF="${TMPDIR:-/tmp}/sim-chrome-prof"
shot() { "$CH" --headless=new --use-angle=swiftshader --enable-unsafe-swiftshader --hide-scrollbars --window-size=1600,950 \
  --virtual-time-budget=${3:-25000} --user-data-dir="$PROF" --screenshot="$OUT/$1.png" "http://localhost:4317/?$2" >/dev/null 2>&1; echo "$1"; }
shot 01_overview_1730_ar "t=17:30&paused=1"
shot 02_gate2_queue_1640 "t=16:40&paused=1&cam=g2"
shot 03_stadium_1910 "t=19:10&paused=1&cam=stadium"
shot 04_egress_2235_exit_plan "t=22:35&paused=1"
shot 05_english_1820 "t=18:20&paused=1&lang=en&cam=g1"

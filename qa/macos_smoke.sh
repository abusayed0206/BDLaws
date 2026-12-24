#!/bin/bash
# Installs the app from the .dmg and uses it with real clicks. WKWebView has no WebDriver, so the
# database file and changing screenshots are the evidence; look at the screenshots as well.
# Usage: bash qa/macos_smoke.sh <file.dmg> <arm64|x86_64>
set -euo pipefail

app="/Applications/Laws of Bangladesh.app"
db="$HOME/Library/Application Support/app.sayed.laws/laws.sqlite"

mount=$(mktemp -d)
hdiutil attach -quiet -nobrowse -mountpoint "$mount" "$1"
cp -R "$mount/Laws of Bangladesh.app" /Applications/
hdiutil detach -quiet "$mount"
codesign --verify --deep --strict "$app"
lipo "$app/Contents/MacOS/"* -verify_arch "$2"
brew install --quiet cliclick

running() { pgrep -f "$app" > /dev/null || { echo "The app is not running"; exit 1; }; }
# Fixes the window, so the same points always hit the same buttons.
start() {
  open "$app"
  sleep 10
  running
  osascript -e 'tell application "System Events" to tell (first process whose bundle identifier is "app.sayed.laws")
    set frontmost to true
    set position of window 1 to {0, 40}
    set size of window 1 to {1000, 700}
  end tell'
  sleep 2
}
shot() { running; screencapture -x "macos-$2-$1.png"; }

start; shot 1-first-launch "$2"
cliclick c:500,441 # Download
for _ in $(seq 300); do [ -f "$db" ] && break; sleep 1; done
sleep 3
acts=$(sqlite3 "$db" 'SELECT count(*) FROM acts')
echo "Database has $acts acts"
[ "$acts" -gt 1600 ]
shot 2-downloaded "$2"

osascript -e 'tell application "Laws of Bangladesh" to quit'
sleep 3
start; shot 3-home "$2"
cliclick c:507,178 w:300 t:theft w:300 kp:return
sleep 3; shot 4-search "$2"
cliclick c:540,369 # First result
sleep 3; shot 5-law "$2"
for pair in "3-home 4-search" "4-search 5-law"; do
  read -r a b <<< "$pair"
  ! cmp -s "macos-$2-$a.png" "macos-$2-$b.png" || { echo "$b looks the same as $a"; exit 1; }
done
echo "macOS app works"

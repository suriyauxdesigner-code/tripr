#!/bin/bash
# Installs the APK on the virtual phone, opens it, goes through the first screens and saves pictures.
set -u
mkdir -p shots
adb install -r tripr.apk
adb shell pm grant com.suriya.tripr android.permission.ACCESS_COARSE_LOCATION || true
adb shell pm grant com.suriya.tripr android.permission.ACCESS_FINE_LOCATION || true
adb logcat -c
adb shell am start -n com.suriya.tripr/.MainActivity
sleep 15
shot() { adb exec-out screencap -p > "shots/$1.png"; }
tap() { # tap the first element whose text or description matches
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; adb pull /sdcard/ui.xml ui.xml >/dev/null 2>&1
  b=$(grep -o "text=\"$1\"[^>]*bounds=\"\[[0-9]*,[0-9]*\]\[[0-9]*,[0-9]*\]\"\|content-desc=\"$1\"[^>]*bounds=\"\[[0-9]*,[0-9]*\]\[[0-9]*,[0-9]*\]\"" ui.xml | head -1 | grep -o '\[[0-9]*,[0-9]*\]\[[0-9]*,[0-9]*\]')
  if [ -z "$b" ]; then echo "not found: $1"; return 1; fi
  set -- $(echo "$b" | grep -o '[0-9]*')
  adb shell input tap $(( ($1 + $3) / 2 )) $(( ($2 + $4) / 2 )); sleep 3
}
shot 1-welcome
tap "Continue as guest" && shot 2-home
tap "Kasol with the gang" ; sleep 2; shot 3-trip
tap "Money" ; shot 4-money
adb shell input keyevent KEYCODE_BACK; sleep 2; shot 5-back
tap "Explore" ; shot 6-explore
adb logcat -d | grep -E "FATAL|AndroidRuntime: |chromium.*Uncaught" > shots/errors.txt || true
cat shots/errors.txt
PID=$(adb shell pidof com.suriya.tripr)
echo "app pid: $PID"
if [ -z "$PID" ] || grep -q "FATAL" shots/errors.txt; then echo "The app crashed"; exit 1; fi

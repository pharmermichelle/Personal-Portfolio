# Private Android playtest over USB

No public preview, staging credential, account, live ad or database is needed. The Cloudflare preparation branch requires separate staging authorization. Use a trusted computer with Python 3, Git and Android SDK Platform Tools. Review the branch and use a phone you control.

1. Check out the exact revision listed in draft #223 on the computer. From its root, run `python3 tools/focus-garden/phone.py` (Windows: `py -3 tools/focus-garden/phone.py`). Leave that terminal open. Only the eight game assets are served on loopback. The Hub link becomes Reload garden.
2. Enable USB debugging in Android Developer options. Connect by cable and authorize this computer only. In another terminal, run `adb devices` and verify that only the intended phone is connected and authorized.
3. Run `adb reverse --no-rebind tcp:4177 tcp:4177`. If that port is already in use, stop and check the existing mapping. Do not enable wireless debugging or expose a LAN port.
4. On the phone open **http://127.0.0.1:4177/** in Chrome. This address only reaches the computer while connected. Use the same browser profile and port for resume tests. All playtest progress lives on that browser origin.
5. After testing run `adb reverse --remove tcp:4177`, stop Python with Ctrl+C, unplug the phone, revoke debugging authorizations and disable USB debugging.

## What to try

- Start muted. Pull a weed, reload, finish, then try sound. Check gestures near Android's navigation edges, tapping, portrait and landscape and the keyboard if available.
- At 320, 390 and 430 CSS pixels or the nearest device sizes, check large text and TalkBack with reduced motion. Listen for the current position, available directions and compost. Verify the controls remain reachable with browser bars visible.
- Play 2, 6, 11, 18, 19, 25, 27, 35 and 40. Try one deliberate dead end. Note the first bed where the mechanic feels unclear, whether the hint teaches enough, and how many undos you need.
- Visit Pip’s glade before and after a golden bloom. Switch shell and light, reload and check persistence. Replaying the same bed must not plant a second flower. Try a daily garden twice and again after UTC midnight and reload. Look for a single star per perfect day. Missing days cost nothing.
- Change Pond to Orchard, set Winter, enable snow and reload. Check that TalkBack announces controls and updates, focus returns after closing the glade and reduced motion keeps the scene comfortable. Check for slow taps on a warm device.
- Finish a chapter, then eventually the last missing bed. Verify the new visitor, Homecoming even above par, daily access and journal replay. Record device, Chrome version, text scale and bed number with any issue.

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

## Windows quick acceptance card

- [ ] Install Git for Windows and Python 3. Download [Google Platform Tools for Windows](https://developer.android.com/tools/releases/platform-tools), extract so adb.exe is in C:\platform-tools. Use a clean checkout in PowerShell. Compare HEAD below with the current reviewed PR commit and stop on mismatch.

```powershell
git fetch origin feature/focus-garden
git switch --detach FETCH_HEAD
git rev-parse HEAD
py -3 tools/focus-garden/phone.py
```

- [ ] Android Settings → About phone → tap Build number seven times (Samsung uses Software information first). Enter PIN. Under Developer options enable USB debugging. Unlock phone, attach a USB data cable, verify the RSA prompt and allow only this PC for this session. In a second PowerShell window run the first two commands. Expect one serial marked device. For unauthorized, accept the prompt and retry. For no device, try File transfer, a data cable and the OEM USB driver. Only then run reverse.

```powershell
cd C:\platform-tools
.\adb.exe devices
.\adb.exe reverse --no-rebind tcp:4177 tcp:4177
```

- [ ] Chrome → http://127.0.0.1:4177/ → pull weed, reload, finish. Expect one saved move then a golden bloom. Rotate and enlarge text. No clipped controls. Unplug after load, undo or replay and reconnect using the same reverse command if needed. Expect continued play and saved progress after reconnect and reload.
- [ ] Settings → Accessibility → TalkBack → Use TalkBack. Swipe right/left for next/previous and double tap to activate. Expect Pip’s position, available moves and compost announced after moving, distinguishable Hint and Undo, readable dialog title and focus returning on close. Check the full play list above with reduced motion. Record failures and disable TalkBack when done.
- [ ] Run `.\adb.exe reverse --remove tcp:4177`, Ctrl+C in the first window, disconnect and revoke USB debugging. Record SHA, model, Android/Chrome versions, font scale, result and first failing action.

# Bike Stunt City

A 3D open world BMX game for phones. You ride an island city from a fixed overhead angle, and the camera follows without ever turning. Day looks like golden hour. As night falls the lamps come on and it rains.

## Play it

**iPhone or iPad:** open `ios/BMXCity.xcodeproj` in Xcode, choose a simulator or your device, and press Run. A real device needs your Apple account under Signing & Capabilities. `./run-ios.sh` builds for the simulator from the command line.

**Android 8 or newer:** `./run-android.sh` builds `.build/android/BikeStuntCity.apk`. With a phone connected by USB and USB debugging on, `./run-android.sh install` also installs and opens it. It needs no Gradle or Android Studio: it uses the tools in `../.android-tools`, or set `ANDROID_TOOLS` to another copy. The app is signed with a test key made on first use (`android/debug.keystore`, not in git); the Play Store needs a release key and an app bundle.

**Browser, for quick checks:** `python3 -m http.server 5189 --directory game`, then open http://localhost:5189.

| | Touch | Keyboard | Gamepad |
|---|---|---|---|
| Ride | Left thumb | W A S D or arrows, or hold the mouse | Left stick |
| Hop | Tap the right side | Space | A |
| Trick | Flick in the air: up backflip, down tabletop, left 360, right tailwhip; tap for a barspin | 1 to 5 | Right stick |
| Boost | Boost button | Shift | Right trigger |
| Map, pause | Buttons, or Android's back button | M, Escape | Back, Start |

Land on a rail to grind it. A trick must finish before the wheels touch. The ring on the ground shows where you will land.

## What is in the city

16 jobs (races, deliveries and trick jams, some only by day or by night), 20 named gaps, 60 tokens, 24 places and 8 bikes to earn.

## How it is put together

- `game/` is the whole game: plain JavaScript with three.js included. There is no build step.
  - `surface.js` is the ground, `city.js` and `centre.js` build the city, `kit.js` has the parts they use.
  - `ride.js` is the bike, `game.js` the rules, `traffic.js` cars and people, `content.js` jobs, gaps and tokens.
  - `sky.js` sets the time of day, `shader.js` the look, `view.js` draws it.
- `ios/` and `android/` are small apps around it. They add vibration and saving, and never use the network.
- `look-prototypes/` has the three looks the style was chosen from.

The game was first called BMX City. The folder, the Xcode project and the app id `com.craigdanj.bmxcity` still use that name; players never see it.

## Checks

- `node check-city.mjs` rides every course and jumps every gap.
- `node check-game.mjs` plays every race, runs traffic for five minutes and tests saving.

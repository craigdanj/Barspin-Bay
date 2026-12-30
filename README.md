# Barspin Bay

A 3D open world BMX game for phones. You ride from a fixed overhead angle, and the camera follows without ever turning. There are four maps to choose from. Day looks like golden hour. As night falls the lamps come on, and about half the nights bring rain. A full day takes 12 minutes.

## Play it

**iPhone or iPad:** open `ios/BarspinBay.xcodeproj` in Xcode, choose a simulator or your device, and press Run. A real device needs your Apple account under Signing & Capabilities. `./run-ios.sh` builds for the simulator from the command line.

**Android 8 or newer:** `./run-android.sh` builds `.build/android/BarspinBay.apk`. With a phone connected by USB and USB debugging on, `./run-android.sh install` also installs and opens it. It needs no Gradle or Android Studio: it uses the tools in `../.android-tools`, or set `ANDROID_TOOLS` to another copy. The app is signed with a test key made on first use (`android/debug.keystore`, not in git); the Play Store needs a release key and an app bundle.

**Browser, for quick checks:** `python3 -m http.server 5189 --directory game`, then open http://localhost:5189.

| | Touch | Keyboard | Gamepad |
|---|---|---|---|
| Ride | Left thumb | W A S D or arrows, or hold the mouse | Left stick |
| Hop | Tap the right side | Space | A |
| Trick | Flick in the air: up backflip, down tabletop, left 360, right tailwhip; tap for a barspin | 1 to 5 | Right stick |
| Boost | Boost button | Shift | Right trigger |
| Map, pause | Buttons, or Android's back button | M, Escape | Back, Start |

Land on a rail to grind it. A trick must finish before the wheels touch. The ring on the ground shows where you will land.

Start the same trick again early in a big jump to double it: a second backflip flick makes a double backflip. Doubles need a long way to fall.

## The maps

Pick one from Maps on the title screen, or from the pause menu. Cred, bikes and settings carry over; gaps, places and tokens are counted for each map. Tap the small round map for the full one, which you can drag, pinch and tap.

| | | Jobs | Gaps | Places | Tokens |
|---|---|---|---|---|---|
| Barspin Bay | An island city with a lake, rooftops and a harbour | 16 | 20 | 24 | 60 |
| Tailwhip Town | A steel town of mega ramps, rooftops, a loop and a quarry. Opens at 2,500 cred | 16 | 22 | 22 | 60 |
| Mischief Mountain | Forest trails, canyon gaps and jumps past three waterfalls, with a chairlift back up | 13 | 16 | 20 | 60 |
| Pandamonium Park | An old funfair on an island, taken over by riders | 14 | 18 | 21 | 46 |

There are 8 bikes to earn. Tailwhip Town adds speed strips, air vents and a loop; the mountain has speed strips before its longest gaps.

Pandamonium Park is all stunts:

- **Rides that carry you:** The Screamer (a roller coaster), the Globe of death and the Shark pipe. Ride onto the start at a fair speed and the track holds you, upside down too.
- **Things that throw you:** three cannons, trampolines that send you higher each time, pinball bumpers, and geysers.
- **Big things to ride:** a mega ramp off a tower and over a giant duck, three loops that grow, an octopus with eight arms to carve, a spine ramp, a volcano pump track and a 119 m sea serpent to grind.
- **Rings of fire** score for jumping through them. A giant panda holds one of them.

## How it is put together

- `game/` is the whole game: plain JavaScript with three.js included. There is no build step.
  - `maps.js` lists the maps. Each has a folder in `maps/`: `land.js` (roads, water, hills, colours), `routes.js` (tracks), `content.js` (jobs, gaps, places) and `city.js` (everything you see), plus a picture for the picker in `game/maps/`.
  - `wardrobe.js` lists everything in the Rider menu: skin and hair colours, clothes, helmets, shoes, bags and bike parts, with what each costs in cred. `rider.js` and `helmets.js` have their shapes, and `room.js` draws the stand they are shown on.
  - `tracks.js` works out the shape of coasters, globes and corkscrews, and `rides.js` builds them, along with cannons, trampolines, bumpers and rings of fire.
  - `surface.js` is the ground, and `kit.js` and `streets.js` have the parts the maps are built from.
  - `ride.js` is the bike, `game.js` the rules, `traffic.js` cars and people.
  - `sky.js` sets the time of day and weather, `shader.js` the look, `view.js` draws it, `chart.js` draws the full map.
- `ios/` and `android/` are small apps around it. They add vibration and saving, and never use the network.
- `icon/` has the app icon pictures. `python3 icon/make.py 2` puts app icon 2, the one in use, into both apps; `1` puts back app icon 1.
- `look-prototypes/` has the three looks the style was chosen from.

## Checks

Both check Barspin Bay unless told otherwise, for example `MAP=mischief node check-city.mjs` (`bay`, `tailwhip`, `mischief` or `park`).

- `node check-city.mjs` rides every course and jumps every gap.
- `node check-game.mjs` plays every race, takes every ride, long rail and cannon, runs traffic for five minutes and tests saving.

**While testing, everything is open:** `ALL_OPEN` in `game/js/maps.js` opens every map and bike. Set it to `false` before release so they are earned with cred again.

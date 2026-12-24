<div align="center">

<img src="docs/images/icon.png" width="112" alt="Monsoon Mile icon">

# Monsoon Mile

**Ten districts. One wet night.**

An original 3D street racing game for Android phones and the browser.

[Download the app](download/MonsoonMile-0.3.0.apk) · [What is new](CHANGELOG.md) · [Build it yourself](#build-it-yourself)

![Racing through the storm on Lower Causeway](docs/images/flood.jpg)

</div>

Race from the container docks to the Monsoon Mile itself, through bazaars, tea hills, salt flats and a flooded old town. Win coins, buy better cars, tune and paint them, and beat the captain of every district.

The whole game is about 0.3 MB. The roads, buildings, cars, music and sounds are all made by code while you play, so there is nothing else to download. It works offline, has no ads, and never asks for real money.

## Contents

- [Install](#install)
- [What is in it](#what-is-in-it)
- [Pictures](#pictures)
- [How to play](#how-to-play)
- [Race a friend](#race-a-friend)
- [Graphics levels](#graphics-levels)
- [Extra levels](#extra-levels)
- [Districts](#districts)
- [Cars](#cars)
- [Build it yourself](#build-it-yourself)
- [How the code is laid out](#how-the-code-is-laid-out)
- [Tests](#tests)
- [What still needs testing](#what-still-needs-testing)
- [Credits](#credits)

## Install

1. On your Android phone, open [`download/MonsoonMile-0.3.0.apk`](download/MonsoonMile-0.3.0.apk) and download it.
2. Open the file and allow the install when Android asks.
3. Turn the phone sideways and play.

You need Android 8 or newer. Updating from an older version keeps your progress.

## What is in it

| | |
|---|---|
| **650 levels** | A career of 150 events and 500 extra levels in new light and weather. |
| **Long career** | 150 events in ten districts, with a story and a rival captain in each. One pass is about 3.5 hours of driving, before replays. |
| **Twelve race types** | Sprint, circuit, knockout, beat the clock, drift run, traffic dash, getaway, captain, checkpoints, glass cargo, chase and duel. |
| **Car store** | 20 cars in five classes, bought with coins you win. Test drive any car first. |
| **Garage** | Six tuning steps each for engine, gearbox, tyres and nitro, plus 16 paints, decals, wheels and underglow. |
| **Your ghost** | Race against your own best run and see the gap in seconds. |
| **Daily race** | A new road and a borrowed car every day, the same for everyone. |
| **23 badges** | Extra goals that pay coins. |
| **Friend races** | Up to four phones on one Wi-Fi or hotspot, or two players on one phone. |
| **Free race** | Any open district in any weather with a new road each time, and an endless road with no finish line. |
| **Graphics that fit the phone** | Four levels, picked and adjusted automatically. |

## Pictures

| | |
|---|---|
| ![Kolwa Docks at sunset](docs/images/docks.jpg) | ![Purani Bazaar at night](docs/images/bazaar.jpg) |
| ![Pillar Road under the metro](docs/images/metro.jpg) | ![Bhor Ghat Pass in fog](docs/images/ghat.jpg) |
| ![Racing your own ghost](docs/images/ghost.jpg) | ![Two players on one phone](docs/images/split.jpg) |
| ![The garage](docs/images/garage.jpg) | ![The car store](docs/images/store.jpg) |

## How to play

The gas is automatic unless you turn that off in Settings.

| Action | Phone | Keyboard |
|---|---|---|
| Steer | Left and right arrows, slide, or tilt (app only) | Left and right arrows, or A and D |
| Brake | Brake | Down arrow, S or Space |
| Nitro | Nitro | Shift, E or N |
| Slide | Hold Brake and steer | Hold brake and steer |
| Pause | II | Esc |

**Tips**

- Slides, close passes and driving behind a rival all fill your nitro.
- You need 22 stars in a district before its captain will race you.
- If you fall behind, tune the car you have. The first tuning steps are the cheapest.

## Race a friend

**On one phone:** choose *Race a friend*, then split screen. Every car is free here and tuned to the same rating.

**On separate phones (app only):**

1. Put both phones on the same Wi-Fi, or turn on one phone's hotspot and join it from the other.
2. One player hosts a room. The others search for it and tap its name.
3. The host picks the district and the rules, then starts the race.

![A friend room](docs/images/room.jpg)

*Equal cars* gives everyone the same rating. *Own tuning* uses the cars as they are. Racing over the internet from different places is not included.

## Graphics levels

*Auto* reads the graphics chip, memory and processor to choose a level. While you race it lowers the sharpness first, and then the level, if the frame rate drops. You can also pick a level in Settings.

| | Low | Medium | High | Ultra |
|---|---|---|---|---|
| Lighting | Simple | Realistic | Realistic with glossy paint | Realistic with glossy paint |
| Shadows | Dark patch under cars | Dark patch under cars | Real | Real, sharper |
| Glow and speed blur | No | Yes | Yes | Yes |
| Smooth edges | No | No | Yes | Yes |
| How far you see | 330 m | 480 m | 650 m | 900 m |
| Rain streaks | 350 | 700 | 1,300 | 2,200 |

## Extra levels

Every district has five extra sets of ten levels. The buildings are the same, but the roads, light and weather are new.

| Set | What it is like | Opens when you |
|---|---|---|
| Dawn | First light and long shadows | Win 3 career events in the district |
| Noon | White heat and hard shadows | Win 6 Dawn levels |
| Cloudburst | Heavy rain, thunder and a shining road | Win 6 Noon levels |
| Fog | You hear the traffic before you see it | Win 6 Cloudburst levels |
| Midnight | Street lamps and stars | Win 6 Fog levels |

You can play the first nine levels of a set in any order. Win six and the duel opens too. Extra levels never block the career, and the captain still asks for 22 career stars.

| | |
|---|---|
| ![Dawn at Tower Mile](docs/images/sky-dawn.jpg) | ![Noon on Pillar Road](docs/images/sky-noon.jpg) |
| ![Cloudburst in Purani Bazaar](docs/images/sky-rain.jpg) | ![Fog on Marine Sweep](docs/images/sky-fog.jpg) |
| ![Glass cargo across the White Rann](docs/images/cargo.jpg) | ![A chase at midnight](docs/images/chase.jpg) |

Four race types appear only here:

- **Checkpoints:** every arch adds seconds to the clock.
- **Glass cargo:** every knock breaks some of the load. Deliver enough of it.
- **Chase:** a runner has a head start. Catch them before the finish.
- **Duel:** one strong rival, and only a win counts.

## Districts

| | District | What it is like | Captain | Car rating |
|---|---|---|---|---|
| 1 | Kolwa Docks | Cranes, containers and salt air | Bosco | 8 to 20 |
| 2 | Purani Bazaar | Narrow lanes and string lights | Zoya | 18 to 30 |
| 3 | Marine Sweep | One long curve beside the sea | Rustom | 27 to 39 |
| 4 | Neelgiri Estate | Switchbacks through the tea | Ammu | 36 to 48 |
| 5 | Pillar Road | Flat out under the metro line | Deep | 45 to 57 |
| 6 | White Rann | Salt flats, heat and no speed limit | Harpal | 54 to 66 |
| 7 | Bhor Ghat Pass | Cliff on one side, fog on the other | Tenzing | 63 to 75 |
| 8 | Tower Mile | Glass, rain and expensive neighbours | Ira | 72 to 84 |
| 9 | Lower Causeway | The old town in the middle of a storm | Nandini | 81 to 93 |
| 10 | The Monsoon Mile | Every road at once, on the first night of rain | Raghav | 90 to 106 |

## Cars

Prices are in coins, written the Indian way. Full tuning raises a car's rating by about 20.

| Car | Class | Rating | Top speed | Price |
|---|---|---|---|---|
| Chikoo | D | 8 | 171 km/h | Yours at the start |
| Bulbul | D | 13 | 189 km/h | 9,000 |
| Cheetal | D | 18 | 208 km/h | 17,000 |
| Jugnu 16 | D | 23 | 207 km/h | 27,000 |
| Mirchi GT | C | 28 | 216 km/h | 42,000 |
| Tamarind | C | 33 | 236 km/h | 62,000 |
| Kulfi RS | C | 38 | 222 km/h | 84,000 |
| Dhanush | C | 43 | 243 km/h | 1,12,000 |
| Nilgai | B | 48 | 239 km/h | 1,50,000 |
| Varuna | B | 53 | 261 km/h | 1,95,000 |
| Baagh V8 | B | 58 | 284 km/h | 2,50,000 |
| Zafran | B | 63 | 279 km/h | 3,20,000 |
| Makara | A | 68 | 302 km/h | 4,20,000 |
| Shikra GT | A | 73 | 297 km/h | 5,40,000 |
| Vajra | A | 78 | 306 km/h | 6,00,000 |
| Neelam | A | 83 | 331 km/h | 7,30,000 |
| Indrajaal | S | 88 | 324 km/h | 8,80,000 |
| Samudra One | S | 93 | 350 km/h | 10,80,000 |
| Airavat | S | 98 | 359 km/h | 13,50,000 |
| Kaveri | S | 104 | 353 km/h | Win the career |

## Build it yourself

### The game

You need Node.js 20 or newer.

```bash
npm install
npm run build
```

This writes one file, `www/index.html`. Open it in a browser to play.

### The Android app

You need a JDK (17 or newer), the Android 36 platform and the build tools. Gradle is not used.

Make a signing key once. Keep it safe and outside this repository, because phones only accept updates signed with the same key.

```bash
mkdir -p ~/monsoon-keys
keytool -genkeypair -keystore ~/monsoon-keys/monsoonmile.jks -alias monsoonmile \
  -keyalg RSA -keysize 3072 -validity 10000 -storetype PKCS12
printf 'keyAlias=monsoonmile\nstorePassword=YOUR_PASSWORD\n' > ~/monsoon-keys/key.properties
```

Then build:

```bash
npm run build
ANDROID_JAR=$ANDROID_HOME/platforms/android-36/android.jar \
BUILD_TOOLS=$ANDROID_HOME/build-tools/36.0.0 \
KEY_DIR=~/monsoon-keys \
bash android/build-apk.sh
```

The app is written to `android/out/MonsoonMile.apk`. An app signed with your own key will not install over the one in `download/`. Remove the old one first, and use *Move progress* in Settings to keep your cars.

## How the code is laid out

| Where | What it does |
|---|---|
| `src/main.js` | Menus, controls, race display and the main loop |
| `src/sim.js` | Driving, rivals, traffic, patrol cars and race rules. No drawing. |
| `src/track.js` | Turns a seed into a road |
| `src/world.js`, `paint.js` | City, scenery, weather and textures |
| `src/car.js`, `garage.js` | Car models and the garage scene |
| `src/stage.js`, `view.js` | The race scene, camera, particles and screen effects |
| `src/quality.js` | The four graphics levels and the automatic choice |
| `src/data.js` | Cars, prices, districts, events and story |
| `src/extra.js` | The 500 extra levels and the five skies |
| `src/ghost.js`, `daily.js`, `badges.js`, `backup.js` | Ghosts, the daily race, badges and progress codes |
| `src/net.js` | What phones in a friend room say to each other |
| `src/audio.js` | Engine sounds, effects and music |
| `src/save.js` | Progress on the phone |
| `android/` | The app around the game: full screen, tilt, vibration and Wi-Fi rooms |
| `tools/` | Browser checks, balance and economy runs, screenshots |

Roads, traffic and city blocks come from seeded random numbers, so the same seed gives the same road on every phone. Friend rooms and the daily race depend on that.

## Tests

```bash
npm test                              # about 5 seconds, no browser needed
npm i --no-save playwright && npx playwright install chromium
npm run build && npm run check        # plays the game through its real buttons
npm run balance                       # a computer driver runs all 650 levels, takes minutes
```

## What still needs testing

The game passes its checks in a desktop browser. These parts still need a run on real phones:

- frame rates on low-end and top-end phones
- tilt steering and vibration
- friend rooms over real Wi-Fi and hotspots (checked so far with two simulated players)

If something is wrong, turn on *Frame rate* in Settings and note the phone model, the number and the graphics level.

## Credits

Monsoon Mile is an original game. Its city, cars, characters, music and name are its own, and it uses no real car brands.

It is built with [three.js](https://threejs.org) (MIT licence) and [esbuild](https://esbuild.github.io) (MIT licence). The fonts are [Teko](https://fonts.google.com/specimen/Teko) and [Hind](https://fonts.google.com/specimen/Hind), both under the SIL Open Font License.

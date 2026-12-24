# Monsoon Mile

An original street racing game for Android phones. The city, cars, story, art, music and sound are all made by this code. There are no real car brands and no real-money purchases.

## Build the game page

    npm install
    node build.mjs        # writes www/index.html

Open `www/index.html` in a browser to play. Arrow keys steer, down brakes, Shift is nitro.

## Build the Android app

You need a JDK, an Android platform jar (36) and the build tools.

    ANDROID_JAR=.../android.jar BUILD_TOOLS=.../build-tools KEY_DIR=.../android-signing bash android/build-apk.sh

The app is written to `android/out/MonsoonMile.apk`. Keep using the same signing key, or phones will refuse the update. The key is not in this source package.

## Where things are

- `src/data.js`: cars, prices, districts, events and story
- `src/sim.js`: driving, rivals, traffic, race rules and prizes
- `src/world.js`, `src/paint.js`, `src/car.js`: city, textures and car models
- `src/quality.js`: the four graphics levels and the automatic choice
- `src/net.js`, `android/src/.../Link.java`: friend rooms on one Wi-Fi or hotspot
- `tools/`: checks (`balance.mjs`, `economy.mjs`, `check.mjs`, `net.mjs`, `play.mjs`)

## Fonts

Teko and Hind, both under the SIL Open Font License.

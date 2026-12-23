# Neelam's Winter Wonderland

An interactive Christmas card from Ningbo, China. Christmas 2026.

Open the wax seal to start the piano and follow the golden star. Skip the opening at any time. Drag to rotate the tree, tap the star to make a wish or open **Explore** to visit the valley, change the weather and play. The little book opens the guide.

## Local preview

Run this in the directory containing `index.html` with Python 3 installed.

```sh
python -m http.server 8080 --bind 127.0.0.1
```

Open [the card](http://127.0.0.1:8080/) in a modern browser. The ES modules need HTTP or HTTPS. There is no build step. A still scene with the letter and all three surprises is available when WebGL fails.

## Editing

- `js/config.js` contains the names, year, headings, letter, surprises, reward, audio settings, animation cues in seconds, palette and particle counts.
- `js/world.js` contains the scene greetings and defaults. `js/explore.js` sets up the guide and ten sections. Check the personal references in these files, `index.html`, the game text and the artwork when changing recipients.
- `js/main.js` coordinates the opening, controls and scene state. `js/envelope.js` draws the post. `js/scene.js` and `js/ornaments.js` render the valley, tree and keepsakes.
- `js/games.js`, `js/memories.js` and `js/hands.js` handle games, frames and optional hand tracking. `paper-town.html` loads only when the town is opened.
- `js/audio.js` starts playback on the first tap, fades in over 2.6 seconds and loops. The default volume is 33%. To change music, replace `assets/audio/christmas-piano.mp3` with a cleared recording, then review the cues in `js/config.js`. For silent hosting set the audio path to an empty string and omit the recording.
- `css/` contains the responsive styles. Fonts, Three.js, the 1200 × 630 preview, fallback stills and three illustrated memories live in `assets/`.

## Privacy

The camera is off by default. Choosing **Enable Hand Gestures** and granting permission loads MediaPipe from jsDelivr and a hand model from Google. These requests contact third-party servers. Frames are processed on the device. Stop the camera from its preview or hide the page to release it. Touch and mouse controls also work without a camera.

Selected photos stay in this tab. Closing the wish discards its text. Tree preferences and gesture bindings can be saved in this browser. There are no tracking scripts, forms that submit data or social sharing controls.

## GitHub Pages

Publish the root of `main` using HTTPS and keep `.nojekyll`. All runtime paths are relative. When moving the site, update the absolute Open Graph and Twitter image URLs and the page URL in `index.html`. Check the card, audio and preview at the new address.

The hosted card and repository are public. The robots directive requests no indexing or link following. It does not restrict access. See [credits and usage](THIRD_PARTY_NOTICES.md) before redistributing any assets.

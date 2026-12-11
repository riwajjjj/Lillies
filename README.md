# Photo Flowers: lilies, tulips, cherry blossoms and lily of the valley

Flower photos brought to life with WebGL: petals sway in the wind, edges are fuzzy and glowing,
and the flowers' own colours smear sideways into streaks behind them.
Drag across the screen to blow wind; double-click / double-tap to make them bloom again.

There are four pages, with ← → buttons and dots at the top to move between them:

| Page          | File          | What's on it                                                  |
|---------------|---------------|---------------------------------------------------------------|
| Lilies        | `index.html`  | three pink stargazer lilies (the home page)                   |
| Tulips        | `tulips.html` | a bouquet of tulips in six colours                            |
| Cherry blossom| `cherry.html` | a dreamy cherry tree with a soft pink canopy and falling petals |
| Lily of the valley | `valley.html` | arching stems of little blushing bells that swing, broad leaves and drifting petals |

## Run it
Double-click `index.html`. No server or install needed. Uses WebGL for the full effect. If WebGL is off
(e.g. hardware acceleration disabled) or doesn't work on the device, it automatically shows a simpler dot version instead.

On a web server (like GitHub Pages) each page loads its photo from `assets/<flower>.webp`.
Opened by double-click, browsers block reading an image file's pixels, so it loads the embedded copy in
`js/<flower>-data.js` instead. Visitors only ever download one of the two.

## Files
```
index.html            lily page (home page)
tulips.html           tulip page
cherry.html           cherry blossom page
valley.html           lily of the valley page
css/style.css         black background, hint text
css/nav.css           the ← → buttons and dots at the top

js/config.js          shared settings for every page: colour, movement, hairs, streaks, glow
js/lily-config.js     lily page: its photo and where the three lilies sit
js/tulip-config.js    tulip page: its photo, colours and the bouquet
js/cherry-config.js   cherry page: its photo, the branches, the blossoms and falling petals
js/valley-config.js   lily of the valley page: the arching stems, leaves, and the bells hung along them
js/lily-data.js       \
js/tulip-data.js       } each photo embedded as text, for double-click use (auto-generated, don't edit)
js/cherry-data.js     /
js/valley-data.js    /
js/nav.js             the list of pages, and the buttons/dots that move between them

js/utils.js           seeded random numbers
js/layout.js          loads the photo; fits the flowers to any screen size
js/gl.js              small WebGL helpers (shaders, textures, render targets)
js/shaders.js         GLSL code that runs on the graphics card
js/flower.js          prepares the photo: edge map, bendable mesh, edge hairs
js/scene.js           draws each frame: branches, stems, leaves, flowers, pollen/petals, streaks, glow
js/main.js            startup, resize, wind, automatic quality, lost-WebGL recovery, animation loop
js/fallback/          simpler dot version, used automatically if WebGL isn't available
                      (it draws the branches, leaves and bell stalks too)
                      (its config.js only adds a few settings on top of js/config.js)

assets/lily.webp      the lily cutout (my own photo)
assets/tulip.webp     the tulip cutout
assets/cherry.webp    the cherry blossom cutout
assets/valley.webp    one lily-of-the-valley bell, cut out
```

Each page loads `config.js`, then its own `<flower>-config.js`, which changes only what's different
for that flower (photo, centre, colours, flowers, and things like branches or falling petals).

## What it does
- Stems grow (or the tree branches spread), then petals spiral open (double-click / double-tap to replay)
- Petals sway; light and sheen slide across them using a 3D shape worked out from the photo
- Far flowers are blurred (depth of field); the camera drifts and tilts toward your mouse/finger
- Petals bend away from your finger / mouse; drag to blow wind
- Pollen floats up on the lily and tulip pages; pink petals tumble down on the cherry and lily-of-the-valley pages
- The flowers' own colours smear into streaks behind them, which drift upward and lean with the wind
- The flowers are fitted to the screen (phones zoom in on the cherry tree so the canopy fills it)
- If the device is struggling, quality steps down by itself (see `qualityLevels`)
- If your system asks for reduced motion, movement is calmer and the flowers start open
- If a phone drops the WebGL context (low memory, app in background), the scene rebuilds itself

## How a frame is drawn
1. Far flowers go into their own half-size image, which is then blurred.
2. Near branches, stems, leaves, flowers (with hairs) and pollen/petals go into another image.
3. Streaks: both images are smeared sideways along random rows.
4. Background + streaks, then far flowers, then near flowers.
5. Bright parts are blurred and added back as glow, plus lens colour fringe, vignette and grain.

## Things to try
In `js/config.js` (all pages) or a page's own config file (just that page):
- `grade` - colour of the petals (saturation, darkness, hues)
- `flutter`, `windStrength` - how much the petals move
- `hairLength`, `hairDensity`, `rimStrength` - the fuzzy edges
- `streaks` - length, density, strength, how fast they rise, how much the wind drags them
- `bloom` - glow
- `light` - how 3D and shiny the petals look
- `intro` - speed of the opening animation
- `backBlur`, `camera` - depth of field and camera movement
- `touch`, `pollen`, `chromatic` - finger push, floating pollen (or falling petals), lens fringe
- `flowers` - move, resize, rotate, mirror or recolour (`hue`, `sat`, `light`) the flowers, add leaves
- `branches`, `stemColors` - branches for flowers that grow on trees, and stem/leaf colours.
  A branch can also be a broad leaf (`leaf: true`), sit further back and blurred (`depth`),
  sway more (`sway`) or start later (`delay`)
- `stalk`, `hang`, `swing` on a flower - hang it from a point on a branch by its own little stalk,
  swinging like a pendulum (used for the lily-of-the-valley bells)
- `stage` - overall flower size, margin, and `zoom`
- `qualityLevels`, `autoQuality` - sharpness levels for slower devices

## Adding another flower
1. Cut out one flower facing the camera (transparent PNG/WebP) and save it as `assets/<flower>.webp`.
2. Make its embedded copy:
   ```
   python3 -c "import base64;print('window.FLOWER_SRC=\"data:image/webp;base64,'+base64.b64encode(open('assets/<flower>.webp','rb').read()).decode()+'\";')" > js/<flower>-data.js
   ```
3. Copy `tulip-config.js` to `<flower>-config.js`; set `photo`, `photoData`, `flowerCenter`, `maxRadius` and the `flowers`.
4. Copy `tulips.html` to `<flower>.html` and point it at the new config file.
5. Add the page to the list at the top of `js/nav.js`.

## Credits
- Inspired by an Instagram reel by [@creatorhandle](https://www.instagram.com/reel/XXXX/)
- Lily photo: my own photo
- Tulip photo: cut from a tulip bouquet photo
- Cherry blossom photo: from [Unsplash](https://unsplash.com) (free to use)
- Lily of the valley photo: one bell cut from a lily-of-the-valley photo
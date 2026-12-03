# Photo Lilies

A lily photo brought to life with WebGL: petals sway in the wind, edges are fuzzy and glowing,
and the flowers' own colours smear sideways into streaks behind them.
Drag across the screen to blow wind.

## Run it
Double-click `index.html`. No server or install needed. Uses WebGL for the full effect. If WebGL is off (e.g. hardware acceleration disabled),
it automatically shows a simpler dot version instead.

## Files
```
index.html            page + loads the scripts in order
css/style.css         black background, hint text
js/flower-data.js     the photo embedded as text (auto-generated, don't edit)
js/config.js          ALL the settings: colour, movement, hairs, streaks, glow, flower positions
js/utils.js           seeded random numbers
js/gl.js              small WebGL helpers (shaders, textures, render targets)
js/shaders.js         GLSL code that runs on the graphics card
js/flower.js          prepares the photo: edge map, bendable mesh, edge hairs
js/scene.js           draws each frame: stems, leaves, flowers, streaks, glow
js/main.js            startup, resize, wind from dragging, animation loop
js/fallback/          simpler dot version, used automatically if the browser has no WebGL
assets/flower.webp    the photo cutout (same image as flower-data.js)
```

## What it does
- Stems grow, then petals spiral open (double-click / double-tap to replay)
- Petals sway; light and sheen slide across them using a 3D shape worked out from the photo
- The far flower is blurred (depth of field); the camera drifts and tilts toward your mouse/finger
- Petals bend away from your finger / mouse; drag to blow wind
- Pollen floats in the air; the flowers' own colours smear into streaks behind them

## How a frame is drawn
1. Far flowers go into their own image, which is then blurred.
2. Near stems, leaves, flowers (with hairs) and pollen go into another image.
3. Streaks: both images are smeared sideways along random rows.
4. Background + streaks, then far flowers, then near flowers.
5. Bright parts are blurred and added back as glow, plus lens colour fringe, vignette and grain.

## Things to try in `js/config.js`
- `grade` - colour of the petals (saturation, darkness, hues)
- `flutter`, `windStrength` - how much the petals move
- `hairLength`, `hairDensity`, `rimStrength` - the fuzzy edges
- `streaks` - length, density, strength
- `bloom` - glow
- `light` - how 3D and shiny the petals look
- `intro` - speed of the opening animation
- `backBlur`, `camera` - depth of field and camera movement
- `touch`, `pollen`, `chromatic` - finger push, floating pollen, lens fringe
- `flowers` - move, resize, rotate or mirror the flowers, add leaves

## Using a different flower
The photo needs its background removed (transparent PNG/WebP). Convert it with:
```
python3 -c "import base64;print('window.FLOWER_SRC=\"data:image/webp;base64,'+base64.b64encode(open('assets/flower.webp','rb').read()).decode()+'\";')" > js/flower-data.js
```
then set `flowerCenter` and `maxRadius` in `config.js` to fit the new flower.

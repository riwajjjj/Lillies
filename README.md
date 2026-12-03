# Photo Lilies

A lily photo brought to life with WebGL: petals sway in the wind, edges are fuzzy and glowing,
and the flowers' own colours smear sideways into streaks behind them.
Drag across the screen to blow wind.

## Run it
Double-click `index.html`. No server or install needed. Needs a browser with WebGL (all modern ones).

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
assets/flower.webp    the photo cutout (same image as flower-data.js)
```

## How a frame is drawn
1. Stems, leaves and the three flowers (with hairs) go into an off-screen image.
2. Streaks: that image is smeared sideways along random rows.
3. Background and streaks go behind, flowers in front.
4. Bright parts are blurred and added back as glow, plus a vignette and film grain.

## Things to try in `js/config.js`
- `grade` - colour of the petals (saturation, darkness, hues)
- `flutter`, `windStrength` - how much the petals move
- `hairLength`, `hairDensity`, `rimStrength` - the fuzzy edges
- `streaks` - length, density, strength
- `bloom` - glow
- `flowers` - move, resize, rotate or mirror the flowers, add leaves

## Using a different flower
The photo needs its background removed (transparent PNG/WebP). Convert it with:
```
python3 -c "import base64;print('window.FLOWER_SRC=\"data:image/webp;base64,'+base64.b64encode(open('assets/flower.webp','rb').read()).decode()+'\";')" > js/flower-data.js
```
then set `flowerCenter` and `maxRadius` in `config.js` to fit the new flower.

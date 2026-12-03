# Photo Lilies

A lily photo rebuilt from ~120,000 particles that sway in the wind, with fuzzy glowing edges.
Drag across the screen to blow wind.

## Run it
Double-click `index.html`. No server or install needed.

## Files
```
index.html            page + loads the scripts in order
css/style.css         black background, vignette, hint text
js/flower-data.js     the photo embedded as text (auto-generated, don't edit)
js/config.js          ALL the settings: speed, density, hairs, glow, flower positions
js/utils.js           seeded random numbers
js/renderer.js        fast pixel drawing + glow effect
js/particles.js       turns the photo into particles and edge hairs
js/scene.js           draws streaks, stems and flowers each frame
js/main.js            startup, resize, wind from dragging, animation loop
assets/flower.webp    the photo cutout (same image as flower-data.js)
```

## Things to try in `js/config.js`
- `flutter` — bigger number = petals wave more
- `particleStep` — smaller = smoother image but slower
- `hairLength` — longer fuzz
- `flowers` — move, resize, rotate or mirror the three flowers, or add more

## Using a different flower
The photo needs its background removed (transparent PNG/WebP). Then convert it to
`js/flower-data.js` with:
```
python3 -c "import base64;print('window.FLOWER_SRC=\"data:image/webp;base64,'+base64.b64encode(open('assets/flower.webp','rb').read()).decode()+'\";')" > js/flower-data.js
```
and set `flowerCenter` in `config.js` to the flower's centre in pixels.

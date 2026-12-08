# Graduation Flower 🌻

Build a realistic **3D graduation bouquet** for a BSc (Hons) Applied Computing
graduate of the University of Mauritius. Made with Three.js; every flower is
built in code, with no image or model files.

## Open it
Double-click `index.html`. It needs an internet connection to load
Three.js and the fonts.

## How it works
A tray at the bottom has five steps:

1. **Flowers**: sunflower, mini sunflower, rose (6 colours), peony, lily
   (white or speckled), tulip (5 colours), gerbera, carnation, orchid,
   hydrangea, lavender and daisy. Pick a colour on the card, tap the flower
   to add it (up to 24), tap − to take one out.
2. **Bouquet**: paper colour, ribbon colour, fairy lights, baby's breath, eucalyptus.
3. **Photo**: add a photo of the graduate. Keep it as it is or make it
   animated: an AI model (AnimeGANv2 Face Portrait v2) runs inside the browser
   and repaints it as an anime portrait. Still or gently moving, in a Polaroid
   or with no frame. The photo never leaves the device.
4. **Words**: change every line of text, including the tag on the bouquet.
5. **Celebrate**: real petals in the bouquet's colours fall; tap the photo
   to let them fall again.

The flowers move like real ones: a gentle breeze travels across the bouquet,
petals flutter slightly, and touching or tapping a flower pushes it so it
sways and settles back on its stem. Drag to turn the bouquet. Choices are
remembered in the browser.

## Files
- `index.html`: the page
- `css/style.css`: layout, studio tray and photo frames
- `js/bouquet3d.js`: the 3D bouquet, flowers and their motion (Three.js)
- `js/studio.js`: the five-step studio, the photo and saved choices
- `js/anime.js`: the in-browser AI portrait painter (ONNX Runtime Web)
- `js/cartoon.js`: a simple cartoon filter, used if the AI painter can't load

## Credits
- Portrait model: `face_paint_512_v2` from [animegan2-pytorch](https://github.com/bryandlee/animegan2-pytorch) (MIT),
  ONNX version from [akhaliq/AnimeGANv2-ONNX](https://huggingface.co/akhaliq/AnimeGANv2-ONNX), based on
  [AnimeGANv2](https://github.com/TachibanaYoshino/AnimeGANv2).
- [ONNX Runtime Web](https://onnxruntime.ai/) and [Three.js](https://threejs.org/).

# Graduation Flower 🌻

Build a realistic **3D graduation bouquet** for a BSc (Hons) Applied Computing
graduate of the University of Mauritius. Made with Three.js; every flower is
built in code, with no image or model files.

## Open it
Double-click `index.html`. It needs an internet connection to load
Three.js and the fonts.

## How it works
A side panel (open it with **✿ Customise**, close it with ✕) has five steps:

1. **Flowers**: sunflower, mini sunflower, rose (6 colours), peony, lily
   (white or speckled), tulip (5 colours), gerbera, carnation, orchid,
   hydrangea, lavender and daisy. Pick a colour on the card, tap the flower
   to add it (up to 24), tap − to take one out.
2. **Bouquet**: the look (realistic 3D or **ASCII art**, the same live bouquet
   drawn as glowing coloured text), paper colour, ribbon colour, fairy lights,
   baby's breath, eucalyptus.
3. **Photos**: add up to 6 polaroids (the graduate, friends, family), each with
   its own caption. Keep each one as it is, or choose
   **Animated** ✨ to turn it into a cute 3D animated character, for free, no
   account needed. It tries two free AI demos on Hugging Face: PhotoMaker-Style
   ("Disney Character" style), then Kolors Portrait if the first is busy or out
   of free time for the day (a free Hugging Face token gives more tries). The
   photo is sent to those demos to make the picture. Still or gently moving, as
   polaroids or with no frame; they are arranged around the bouquet.
4. **Words**: change every line of text, including the tag on the bouquet.
5. **Celebrate**: real petals in the bouquet's colours fall; tap a photo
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
- `js/animate-ai.js`: turns the photo into an animated character (free Hugging Face demos, Gradio HTTP API)

## Credits
- Animated character: [PhotoMaker-Style](https://huggingface.co/spaces/TencentARC/PhotoMaker-Style) by TencentARC and
  [Kolors Portrait](https://huggingface.co/spaces/Kwai-Kolors/Kolors-Portrait-with-Flux) by Kuaishou, on Hugging Face Spaces.
- [Three.js](https://threejs.org/).

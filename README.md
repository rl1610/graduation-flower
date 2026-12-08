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
2. **Bouquet**: paper colour, ribbon colour, fairy lights, baby's breath, eucalyptus.
3. **Photo**: add a photo of the graduate. Keep it as it is, or choose
   **Animated** to turn it into a 3D animated-film character with Google's
   Gemini image AI (Nano Banana Pro, falling back to Gemini 2.5 Flash Image).
   This needs a Google AI Studio key, pasted once and kept only in the browser;
   each picture costs a few cents and the photo is sent to Google for it. The
   result is saved so it is only made once. Still or gently moving, in a
   Polaroid or with no frame.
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
- `js/animate-ai.js`: turns the photo into an animated character (Gemini image API)

## Credits
- Animated character: Google Gemini image models via the Gemini API.
- [Three.js](https://threejs.org/).

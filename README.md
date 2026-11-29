# ZARI — Woven with Care / V3

A complete, dependency-free **front-end concept website** for the ZARI rice brand, manufactured by Shubh Lakshmi Foods. It is an original demonstration, not an official business site.

## Open the website

1. Extract the ZIP completely. Keep the `assets/`, `films/`, and HTML/CSS/JS files together.
2. Open `index.html` in Chrome or Edge. No npm install is required.
3. For local development, run `python -m http.server 8000` in the extracted folder and visit `http://localhost:8000`.

The separate `ZARI_V3_Preview.html` is a standalone, image-embedded preview and can be opened without the ZIP. For further development use the ZIP.

## What is implemented

- Responsive editorial landing page and navigation; animated typography, on-scroll reveals, subtle hover effects, progress indicator and interactive transitions.
- Seven-chapter scroll-controlled story with synchronized information, chapter navigation and skip option.
- Film engine supporting either one uninterrupted rendered video or individual chapter clips, with real video time controlled by scroll in both directions.
- **No finished film clips are bundled**. The current chapter sequence is explicitly labeled a photographic storyboard; it does not simulate motion by wobbling photos or use procedural cartoon geometry.
- Local product catalogue, text search, filters, product details and product comparison.
- Manufacturing carousel, quality accordion, gallery lightbox, recipe cards, adjustable servings and rule-based rice recommendation.
- Wholesale, distribution, sample and general inquiry forms. Saved demo inquiries can be viewed, exported or cleared locally. No communication is sent to any business.
- Printable concept catalogue, motion preference control, responsive navigation and accessible focus/dialog controls.
- No AR, camera controls, rice magnification, distribution globe, or fictional rice monuments.

## Finished cinematic film: important remaining asset dependency

The correct next step is to produce photorealistic, directed film footage from the shot list in `films/SHOT_LIST.md`. The website includes a real media player; the code does not pretend to create professional footage. No finished photorealistic video generation was available at a verified zero cost, and external media downloads were unavailable in the creation environment.

### Preview your own film without editing code

At the bottom of the website open **Film studio / demo tools**. Select a local MP4/WebM as the full continuous film or import separate chapter files. Choose **Preview journey**, and scroll forward and backward. Imported files remain on your device and reset after page reload. Full film takes precedence over chapter clips. Use videos with frequent keyframes for smooth seeking.

### Bundle production clips

Place the named clips in `films/` and edit `data.js`: set each journey item's `src` to its `films/filename.mp4`. Or set `masterFilm` to `films/zari-master.mp4` for a continuous film. Scroll is mapped to normalized video time; chapter boundaries are in `data.js`. For continuous film, align footage checkpoint timing to those boundaries. Film controls are driven by scroll; footage is muted, paused, and seeked rather than autoplayed. Where a clip is absent or fails to load, the site displays its static photo and a storyboard/unavailable label.

## Project files

- `index.html`: page structure and content sections.
- `styles.css`: design system, responsive layouts, motion, print styles.
- `data.js`: concept products, seven film checkpoints, manufacturing stages, quality content, recipes, gallery and partnerships.
- `app.js`: UI, modal interactions, film scrubbing, local inquiry handling, recommendation and comparison logic.
- `assets/`: local AI-generated image assets and existing ZARI concept artwork.
- `films/SHOT_LIST.md`: actual cinematic film production plan.

## Content and production disclosure

ZARI and Shubh Lakshmi Foods were supplied by the user. All product names, packaging concepts, marketing claims, factory and field images and product sizes are illustrative. The facility images are AI-generated, not real photos of the company. Specific certifications, pricing, production capacity and company history are deliberately not invented. Replace all concept claims with verified details and obtain brand-owner approval before publication. Recipes are illustrative, and cooking instructions should follow the actual rice variety's packet.

This version is a static front-end, not a connected backend or production CMS. Local browser storage is not an authenticated admin database; use fake test information only. The data file is editable. A production deployment would need verified content, secure server-side inquiry submission, authentication, authorization, privacy information, and real media. No external services or paid APIs are required for the included storyboard/demo.

## Validation

JavaScript syntax checked with Node; all local image references and source links were verified to exist. Full browser/visual tests could not be completed because Chromium navigation to local pages was blocked in the creation environment. No claim of a successful end-to-end browser test is made. Test desktop, mobile and the scroll player with final clips before deployment.


## V3.1
All 17 existing images were resampled with Lanczos and lightly sharpened, retaining their original composition. Upscaling does not recover missing photographic detail. Rates are editable in `data.js` under `rates`, in INR/kg; these are sample values, not real-time market data. The rates section, product details and comparison use this same source.

## V3.2
Added a scroll-driven two-panel curtain using an original rendered silk texture and perspective emphasis for existing product cards. The curtain is a layered photographic effect, not a cloth simulation. Product artwork is still 2D. All previous content, prices, layouts and features are retained. Reduced motion and print bypass the effects.

### V3.3 manufacturing extension
Existing V3.2 assets and features retained. Six new generated illustrative photographs, scroll-linked six-stage manufacturing navigator, factory gallery, quality philosophy and Why ZARI section. The optional documentary player loads an independent AI-generated industry video from YouTube only when selected; internet and embedding availability are required. It is not actual Shubh Lakshmi Foods footage. No new claims of certifications or verified capabilities are made. New script: craft-motion.js. Full browser playback not verified.

## V3.5
Base: uploaded V3.3 ZIP. Rates directly precede factory; calculator is final main section after closing presentation. V4 factory design uses existing illustrative photographs; all originals are unchanged. Journey-specific enhanced images reused; newly generated replacements unavailable.

V3.6: factory follows collection directly; duplicate rates removed (rates still on product cards); campaign moved after taste; calculator remains last. Factory uses attached V4 composition with photo in place of unavailable video. Journey assets unchanged because generation failed.

Standalone preview script initialization corrected: scripts now execute after all HTML elements have been created.

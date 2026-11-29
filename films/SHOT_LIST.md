# ZARI cinematic film: production brief

Create a genuinely photorealistic product film. No cartoon geometry, image wobble, rice palaces, planets, floating islands or fantastical factory architecture. All environmental shots should look like a premium food advertisement, with real agricultural materials and plausible industrial interiors. Use consistent subject scale, materials, camera direction and brand artwork. This film is concept imagery, not documentary footage of Shubh Lakshmi Foods. Use an actual moving macro rice-grain model or composited photorealistic subject, not a flat grain icon.

## Master timeline (illustrative 50-second film)

| Progress | Time | File | Required action | Information checkpoint |
| --- | --- | --- | --- | --- |
| 0–12% | 0–6 s | 01-origin.mp4 | Photorealistic polished grain rotates in dramatic macro studio lighting; the camera pushes toward a reflected warm sunrise, transitioning via matching light. | ZARI / One grain |
| 12–28% | 6–14 s | 02-field.mp4 | Low tracking shot through believable green rice crops; a grain moves along a coherent path past dew-covered leaves. At the midpoint, slow the camera and frame a clear left-side area with a wide paddy vista. | Roots; brand introduction; Shubh Lakshmi Foods |
| 28–42% | 14–21 s | 03-harvest.mp4 | Continue through ripe golden paddy; transition to harvested grains moving toward a processing intake via a matching close-up. Slow on golden panicles for the harvest chapter. | Cultivation and harvesting |
| 42–59% | 21–29.5 s | 04-mill.mp4 | Camera travels down an actual-looking industrial aisle, following the grain past plausible intake, cleaning and milling equipment. Arrive at a composed stainless-steel facility shot; keep the left half readable. | Manufacturer and illustrative processing stages |
| 59–74% | 29.5–37 s | 05-refinement.mp4 | Track through flowing rice on a processing chute; switch to premium macro footage of refined rice moving in slow motion. Stabilize for the detail checkpoint. No scanner or magnifier. | Grain character and quality philosophy |
| 74–88% | 37–44 s | 06-packing.mp4 | Rice flows into a real bag filling station; match-cut into an elegant studio pack reveal. Woven gold pattern is revealed by moving light on real materials. | Packaging identity and proposed brand concept |
| 88–100% | 44–50 s | 07-reveal.mp4 | A photorealistic ZARI Royal Basmati bag appears on a realistic pedestal; camera pulls back and reveals the full four-pack collection. Match the final composition to the next website section. | ZARI collection and manufacturer |

## Technical delivery

- Render landscape 16:9, 1080p preferred, consistent frame rate and colour grade, high-quality materials and coherent camera trajectory. Do not bake checkpoint text into the film; use the accessible HTML checkpoint overlays. Leave room for text.
- If using individual clips, align adjacent start/end frames with matching direction, colour, lens and scale. Use intentional match cuts where continuous transitions are unavailable. Do not fake a continuous shot.
- For smooth reverse scroll, encode MP4 (H.264, yuv420p) with frequent keyframes (e.g. every 4–8 frames) or use a fully pre-rendered image-sequence system. The current engine is video-based; frame-exact seeking depends on browser and codec. Pre-rendered footage sacrifices free camera control but improves the intended visual quality.
- Example re-encoding command for finished licensed footage: `ffmpeg -i source.mp4 -an -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p -g 6 -keyint_min 6 -sc_threshold 0 -movflags +faststart output.mp4`.
- Set `masterFilm` or chapter `src` values in `data.js`. Preview with Film studio. Validate forward/reverse scrolling, read time, loading, mobile framing and reduced-motion support before delivery.

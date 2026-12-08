# ZARI dimensional storefront

The public storefront uses the existing photography, brand palette and text. This release changes the opening campaign, photographic framing and commercial interactions. The desktop proof uses a 1440 × 900 viewport and the mobile proof uses a 390 × 900 viewport. Each sheet contains four labelled browser captures.

| Scenes | Desktop | Mobile |
| --- | --- | --- |
| Opening cover, story, journey introduction, grain film | [Before](before-1440-1.jpg) · [After](after-1440-1.jpg) | [Before](before-390-1.jpg) · [After](after-390-1.jpg) |
| Collection, factory, six stages, processing photographs | [Before](before-1440-2.jpg) · [After](after-1440-2.jpg) | [Before](before-390-2.jpg) · [After](after-390-2.jpg) |
| Quality, brand principles, table feature, recipes | [Before](before-1440-3.jpg) · [After](after-1440-3.jpg) | [Before](before-390-3.jpg) · [After](after-390-3.jpg) |
| Cooking finder, campaign, business directory, gallery | [Before](before-1440-4.jpg) · [After](after-1440-4.jpg) | [Before](before-390-4.jpg) · [After](after-390-4.jpg) |
| Final campaign, reviews, kitchen notes, review form | [Before](before-1440-5.jpg) · [After](after-1440-5.jpg) | [Before](before-390-5.jpg) · [After](after-390-5.jpg) |
| Footer, product detail, comparison, recipe detail | [Before](before-1440-6.jpg) · [After](after-1440-6.jpg) | [Before](before-390-6.jpg) · [After](after-390-6.jpg) |
| Wholesale inquiry, image viewer, film studio, navigation | [Before](before-1440-7.jpg) · [After](after-1440-7.jpg) | [Before](before-390-7.jpg) · [After](after-390-7.jpg) |


Additional interaction proofs cover contact validation, order requirements, the inquiry summary, delivery failure, empty search, the comparison dock, a changed dish and star selection. The form captures use local demonstration inputs.

[Desktop interaction states](interaction-states-1440.jpg) · [Mobile interaction states](interaction-states-390.jpg)

## Section coverage

| Brief sections | Changes and verification |
| --- | --- |
| 1–5 | Audited the repository and captured the prior storefront locally. The exhibition stylesheet defines reusable linen, umber, champagne, border, frame, spacing, shadow and motion treatments. Existing font files supply the typography. |
| 6–7 | A floating masthead compacts on scroll. Mobile navigation uses large links, a close control, focus transfer, Tab cycling and Escape. The full-width photographic cover combines an italic headline, illuminated grain reveal and staggered supporting controls. The static view remains available with reduced motion. |
| 8–10 | The story combines a broad field photograph, inset farmer portrait and editorial text. The journey introduction uses the existing paddy photograph. Localized caption shading frees more of the documentary frame. |
| 11 | CSS silhouettes follow the four original packs. The photo shelf, varied backplates, filter toolbar, selectable comparison controls, removable thumbnails, photographic specification headers and product dialog use the original catalogue data. Uploaded replacement photos retain their own outlines. |
| 12–16 | The factory lead pairs a larger facility view with equipment and an open caption. The six-stage presentation keeps its controller and original photo sequence. The processing exhibition varies photo sizes and frames. The quality accordion sits beside an arched photograph. Principles use alternating image-and-copy pairs. |
| 17–18 | Recipe details include photographic headers, horizontal serving controls, recalculated quantities, numbered steps and a paired rice pack. The finder updates the selected meal title, photograph, recommended pack and action together. Published product associations still drive selection. |
| 19–23 | The advertising campaign places copy directly on the photograph. Commercial opportunities use staggered numbered entries and retain their inquiry entry points. The same inquiry dialog advances through product requirements, contact details, order details and a review. Back preserves values, validation occurs at the applicable step, and delivery confirmation follows the Firebase write. The gallery and finale have distinct framing and typography. |
| 24–28 | The customer rating average and count are calculated from published reviews. Kitchen notes stay separately attributed. Star selection, fields, publication feedback and retry controls use the storefront palette. The footer gives prominence to the brand, with presentation tools still available. Reduced-motion settings suppress the new entrances. |
| 29–34 | The mobile layout changes the header, catalogue, selector, principles and inquiries. A second design pass addressed the 360 px menu overflow, small-screen film caption placement, serving controls, review contrast and recipe-to-product action. |

## Verification

- Chromium at 360, 390, 768, 1024, 1366, 1440 and 1920 px. Checked horizontal overflow, navigation, search, product selection, comparison, product details, recipes, recommendations, galleries and dialogs.
- Checked both cinematic journeys forward and backward at 390 and 1440 px. Compared the seven viewport geometries against commit c516c2d. Film travel distances, sticky-panel heights, six photograph identifiers and editable copy keys matched. Rounded step offsets varied by at most one CSS pixel.
- Checked that all main navigation links resolve, and that the editor’s in-memory copy and image replacement methods update the page. The storefront exposes 151 editable copy keys in the test configuration.
- Tested inquiry step validation, preserved values on Back, the review summary, pending delivery, failed delivery, retry and successful confirmation. The actual browser form submitted to Firebase Auth and Realtime Database emulators and the stored record was read back. A local review was submitted and displayed through the same emulator setup.
- Median first contentful paint in four local Chromium contexts per build was 660 ms versus 790 ms at 390 px and 802 ms versus 804 ms at 1440 px. These are development-machine measurements.
- No production test inquiries or reviews. The browser checks used Chromium, including mobile viewport emulation. The dish finder uses existing culinary photography. Multiple dishes can share a photograph because the original library does not contain a unique food photograph for each association. CSS masking uses the front views available in the original pack images.

## Changed files

- `exhibition.css` contains the visual system, layouts, motion and responsive treatments.
- `app.js` implements navigation focus and scroll states, comparison thumbnails and image headers, meal and product pairings, and inquiry steps.
- `main-reviews.js` presents the rating summary and provides retry feedback.
- `index.html` updates asset versions.
- `docs/dimensional/` contains this report, 28 before-and-after screenshot sheets and two interaction-state sheets.

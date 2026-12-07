# ZARI storefront modernization

[Public storefront](https://zari-rice.web.app/) · [Desktop before](baseline-1440.jpg) · [Desktop after](edition-1440.jpg) · [Mobile before](baseline-390.jpg) · [Mobile after](edition-390.jpg)

| Area | Customer-facing changes |
| --- | --- |
| Navigation and opening campaign | Paired display typefaces, masked headline reveal, active destination underline, compact directional actions, keyboard dismissal and focus transfer in the mobile menu. |
| Story and final campaign | Editorial captions, pull-quote typography, campaign action feedback and a directional scroll cue. |
| Grain journey | Segmented chapter rail, active chapter outline, percentage readout and circular direction controls. |
| Rice collection | Photographic catalogue plates, italic product titles, category labels, prominent detail actions, query clearing, result counts, resettable empty results and selected comparison states. |
| Comparison and detail | Sticky selection tray, removable products, horizontally scrollable comparison table with pinned row labels, specification lists and individual pack sizes. |
| Factory and six manufacturing stages | Photo captions, technical numbering, six-part progress rail, active stage markers and compact controls. The paddy-to-packaging strip remains visible. |
| Quality and care | Editorial image labels, typographic hierarchy and clear open/closed accordion controls. |
| Dish finder | Photo choices with a visible and screen-reader-readable selection, matched pack photograph, recommendation and product-detail action. The existing product association determines the recommendation. |
| Recipes | Photographic header, ingredient quantities aligned by row, numbered method and adjustable servings. The two-column worksheet stacks on small screens. |
| Business opportunities | Line drawings for wholesale, distribution and samples. Inquiry fields are grouped into product requirements, contact details and order details. Native validation has inline messages. The send control shows a pending state and delivery errors allow a retry. |
| Gallery, dialogs, reviews and footer | Keyboard and touch gallery navigation, labelled dialogs, reduced-motion handling, review attribution hierarchy and grouped footer navigation. |

## Verification

- Browser interaction and overflow checks at 1920, 1440, 1366, 1024, 768, 390 and 360 CSS pixels.
- Desktop and mobile checks for forward and reverse chapter and stage selection, search reset, comparison removal, recommendation selection, ingredient scaling and successful, pending and failed form states.
- The comparison used the prior deployed revision as the baseline. Film travel distance, six-photo order and sticky panel height matched at all seven widths. Integer step offsets can round differently by one CSS pixel on desktop. The scene controllers, dwell CSS and image transitions use the existing implementation.
- The inquiry form submitted a request through the storefront authentication and database methods to the Firebase emulators. The stored inquiry matched the submitted test customer and appeared with the New stage.
- The existing Firebase emulator suites passed inquiry intake, rate limiting, sales access, buyer privacy, role permissions, media rules, review publication and repeat submission tests.
- Sampled local first contentful paint on four cold browser contexts per version and width. Median at 390 px was 880 ms before and 906 ms after. At 1440 px it was 1082 ms before and 992 ms after. These are local Chromium observations. Real-device loading varies by network, device and published media.
- Original editable text keys were compared against the prior build. Original photographs, admin source, Firebase business methods and security rules were preserved. The public estimator and price shortcut were absent in the baseline.
- Separate visual reference images were unavailable. The visual comparison uses the existing website and the design directions in the brief. Live private customer records were excluded from testing.

The implementation files for this revision are `index.html`, `app.js` and `components.css`. The four linked JPG files contain six desktop or mobile component captures each.

# ZARI storefront reconstruction

The opening cover pairs an ivory text panel with a full-height photograph on desktop. On mobile, the heading, photograph and actions form a vertical sequence. The catalogue uses offset product exhibits beside a filter index. Product detail opens as a photographic plate with a separate specification panel.

## Before and after

Each sheet contains four labelled browser captures. The desktop viewport was 1440 × 900 and the mobile viewport was 390 × 900.

| Scenes | Desktop | Mobile |
| --- | --- | --- |
| Opening cover, story, journey introduction, grain film | [Before](before-1440-1.jpg) · [After](after-1440-1.jpg) | [Before](before-390-1.jpg) · [After](after-390-1.jpg) |
| Collection, factory, six stages, processing photographs | [Before](before-1440-2.jpg) · [After](after-1440-2.jpg) | [Before](before-390-2.jpg) · [After](after-390-2.jpg) |
| Quality, brand principles, table feature, recipes | [Before](before-1440-3.jpg) · [After](after-1440-3.jpg) | [Before](before-390-3.jpg) · [After](after-390-3.jpg) |
| Cooking finder, campaign, business directory, gallery | [Before](before-1440-4.jpg) · [After](after-1440-4.jpg) | [Before](before-390-4.jpg) · [After](after-390-4.jpg) |
| Final campaign, reviews, kitchen notes, review form | [Before](before-1440-5.jpg) · [After](after-1440-5.jpg) | [Before](before-390-5.jpg) · [After](after-390-5.jpg) |
| Footer, product detail, comparison, recipe detail | [Before](before-1440-6.jpg) · [After](after-1440-6.jpg) | [Before](before-390-6.jpg) · [After](after-390-6.jpg) |
| Wholesale inquiry, image viewer, film studio, navigation | [Before](before-1440-7.jpg) · [After](after-1440-7.jpg) | [Before](before-390-7.jpg) · [After](after-390-7.jpg) |

## Implementation and verification

| Brief coverage | Implementation |
| --- | --- |
| Brand, content and site architecture | Original photographs, ordered sections, product identifiers and existing admin content keys remain in use. The public ratings route continues to point to the reviews section. Obsolete estimator styles and navigation observer reference were removed. |
| Opening, navigation and storytelling | Split advertising cover, architectural masthead, staggered story photography, two-column journey introduction, documentary chapter panel and progress controls. |
| Collection and product interfaces | Filter index, staggered studio plates, compact mobile catalogue, comparison controls, pinned row labels and paired image/specification dialog. |
| Manufacturing and quality | Overlapping factory photographs, annotated stage display, alternating procession of photographs with a full-screen keyboard and touch viewer, split quality feature and staggered photo essay. |
| Culinary content and campaigns | Lead recipe and side stories, photographic dish selection and matched product panel, recipe worksheet with scalable ingredients, asymmetric advertising spread and landscape finale. |
| Business and remaining interfaces | Business directory, inquiry introduction and grouped form, customer reviews and kitchen notes, review form, footer navigation, film upload controls, gallery and dialog states. |
| Motion, accessibility and screens | Masked photographic entrances, native dialog and form controls, mobile menu focus and dismissal, selected-state indicators and reduced-motion support. |
| Visual proof | Desktop and mobile comparisons above. The second pass corrected hero and kitchen-note contrast, expanded the inquiry and studio layouts and restored the process panel dimensions. |
| Functional coverage | Chromium checks at 360, 390, 768, 1024, 1366, 1440 and 1920 px. Coverage includes page overflow, navigation, catalogue search, filters, product comparison, detail, recommendations, recipe scaling, image viewer, inquiries and both scroll sequences. |
| Protected geometry | Captured film travel distance, process sticky-panel heights, stage order and editable copy keys against the prior revision. Rounded stage offsets differ by at most one CSS pixel at some desktop widths. |

Runtime files changed in this release are `index.html`, `app.js`, `styles.css` and the new `exhibition.css`. The existing Firebase Hosting workflow now packages the exhibition stylesheet in both the storefront and the admin preview. The screenshot sheets and this index are in `docs/reconstruction/`.

No separate visual-reference files accompanied the written reconstruction brief. The quality comparison uses the deployed baseline. Browser coverage is Chromium, with responsive emulation for smaller screens. Business-write verification uses the Firebase emulators.

In four alternating cold Chromium contexts per version and width, median local first contentful paint at 390 px went from 654 ms to 548 ms. At 1440 px it went from 616 ms to 590 ms. These local measurements vary with hardware and network conditions.

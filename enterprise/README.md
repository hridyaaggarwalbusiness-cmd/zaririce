# ZARI commercial workspace

The public storefront runs the existing HTML, CSS, JavaScript and rice imagery. The React and TypeScript admin lives in `console/`. The Hosting workflow copies the storefront into the admin site's `/preview/` directory so that the editor uses the same assets and animations.

## Sign in and onboard staff

Open https://zari-rice-admin.web.app and sign in with the verified owner email. Use password reset if needed. No password is stored in this repository. The owner can use Business Settings → Staff permissions to request access or revoke it. The commercial worker processes these requests. Staff must verify their own mailbox. Content Managers manage publishing, Sales Managers manage private sales records, and Analytics Viewers have reporting access.

## Data and publishing

Firebase Authentication identifies staff and anonymous inquiry submitters. Realtime Database stores published content, rates, restricted sales records, private drafts, version history and reports. Database rules check role and mailbox verification. Firestore stores staff role mirrors and uploaded media as metadata plus bounded chunks. Each uploaded file can be up to 8 MiB. Uploads consume free-plan storage and read quotas. Original Hosting assets and HTTPS image links are also available. Storage rules are included for the unused bucket.

Use Website Editor to select a placement, choose an original or uploaded image, paste a URL or upload a gallery file. Apply it to preview, then publish that change or the whole draft. Published history supports returning a previous value to the draft. Configuration snapshots cover public settings and media references only. Keep the referenced media when restoring a snapshot.

## Build, deploy and operate

Use Node 22, run `npm ci --prefix console` and `npm run build --prefix console`. GitHub Actions uses the repository's FIREBASE_TOKEN secret for Firebase operations. Run Deploy Firebase Hosting to deploy both sites and materialize SEO settings. Business setup applies database rules and checks public intake. Commercial services has a manual initialization option for a new installation and a scheduled worker for timed publications, role requests, reports and notifications. The worker uses GitHub Actions scheduling, so publication time can vary. Keep the token private and rotate it when necessary.

Browser push needs permission on each browser and a valid Firebase Messaging configuration. The optional VITE_FCM_VAPID_KEY repository variable supplies the public Web Push certificate key. In-app notifications are available independently. Firebase Functions and Firebase Storage are unnecessary for this deployment.

## Verification

Use the demo-zari Auth, Realtime Database and Firestore emulators with firebase.emulators.json. From console run node tests/rules.mjs. For the browser workflow run Vite on port 5180 with VITE_USE_EMULATORS=true and execute enterprise/tests/workspace.py with Python Playwright and Chromium. These tests create synthetic data only inside the emulators.

- Rules tests exercise role separation, private inquiry access, public submission throttling, price validation, protected quote values, order references and media access.
- The browser test covers staff sign-in, navigation, inquiry to quotation, finalization, PDF download, acceptance and recording a confirmed order.
- Hosting deployment and intake have separate production checks. Push delivery to a staff device, full visual regression across breakpoints, and restoration against business-owned production records require separate verification.

The expanded workspace browser test also checks image selection, HTTPS replacement, gallery upload and preview, rate and product publication, illustrated catalogue download, recipe publication and configuration export and restore. Run `python enterprise/tests/public_stages.py` to check the live six-stage sequence and navigation into the collection at 390px and 1440px. All 43 original image assets served by Hosting matched the supplied ZIP entries byte for byte during release verification.

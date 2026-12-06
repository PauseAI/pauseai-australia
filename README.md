# PauseAI Australia website

The website of PauseAI Australia, at [pauseai.org.au](https://pauseai.org.au). Run by PauseAI Australia; hosted on PauseAI Global's Netlify team.

## Editing a page

### In the browser (easiest)

1. Go to [pauseai.org.au/admin](https://pauseai.org.au/admin/) and sign in with GitHub.
2. Pick a page (Home, Why Australia, Our progress), edit the text, and click **Save**.
3. Set its status to **Ready**, then click **Publish** (editors with write access to this repository; ask PauseAI Global's infrastructure team for it). The live site updates a minute or two later.
4. Without write access, saving proposes the change as a pull request for an editor to merge.

Images uploaded there go in `src/australia/`.

### On GitHub

Each page is a Markdown file in `src/`:

| Page | File |
|---|---|
| Home | `src/index.md` |
| Why Australia | `src/detail.md` |
| Our progress | `src/progress.md` |

Images go in `src/australia/` and are linked as `/australia/<file name>`.

1. On GitHub, open the file and click the pencil icon to edit it.
2. Make your change, then choose **Create a new branch** and **Propose changes**, and open the pull request.
3. Netlify adds a preview link to the pull request after a minute or two. Check the page there.
4. Merge the pull request. The live site updates a minute or two later.

## Running it on your computer (optional)

With Node 20 or later:

```
npm install
npm run dev
```

Then open http://localhost:8080.

## Analytics

### What's tracked

The site counts visits with Google Analytics 4, **only for visitors who click Accept** on the cookie banner. Until then, or after **Decline**, no analytics script runs and no analytics cookie is set. Visitors can change their mind from **Cookie settings** in the footer. Advertising features (ad storage, ad personalisation, Google signals) are off.

For visitors who accept, Google Analytics records the pages they view, roughly where they are (country and city, from their IP address), their device and browser, and how they arrived: the site or search engine they came from, and any UTM tags on the link (see below). Visitors who decline aren't counted, so the numbers are lower than the real number of visitors.

Only the live site (pauseai.org.au) reports. Netlify deploy previews and a copy running on your computer show the banner but never send anything.

### Seeing the numbers

The data goes to the **PauseAI Australia (pauseai.org.au)** property (measurement ID `G-PWL3P45S47`) in PauseAI's Google Analytics account. Ask PauseAI Global's infrastructure team for **Viewer** access (it's added to your Google account).

1. Open [Google Analytics](https://analytics.google.com/) and pick **PauseAI Australia (pauseai.org.au)**.
2. **Reports → Acquisition → Traffic acquisition** shows where visits came from.
3. To see your QR codes and campaigns, click the dropdown above the first column (it says **Session primary channel group**) and choose **Session campaign**, or **Session source / medium** to see each source.
4. Set the date range at the top right. New visits take a day or so to appear in reports; **Reports → Realtime** shows the last 30 minutes, which is handy for testing a new QR code.

### UTM links for QR codes

Add UTM tags to any link you print or post, so you can see which ones bring people in. For example:

```
https://pauseai.org.au/?utm_source=flyer&utm_medium=qr&utm_campaign=canberra-protest-2026-03
```

- `utm_source`: where the link appears: `flyer`, `poster`, `stall`, `instagram`, `newsletter`.
- `utm_medium`: what kind of link: `qr` for QR codes, `social` for social posts, `email` for emails.
- `utm_campaign`: which event or push: lowercase with dashes, e.g. `canberra-protest-2026-03`.

Keep the values lowercase and reuse the same words each time, or the reports will split them. Google's [Campaign URL Builder](https://ga-dev-tools.google/ga4/campaign-url-builder/) builds the link for you; then make the QR code from it. Test it by scanning, clicking **Accept**, and checking **Realtime**.

A visit is attributed to the campaign only if the visitor accepts on the page the link took them to. If they browse elsewhere first, the tags are lost.

### For developers

- The measurement ID is set in one place, `src/_data/site.json` (`gaMeasurementId`). Change it there to send data to a different property.
- The banner and loading logic are in `src/consent.js` and `src/consent.css`.
- `npm test` builds the site and runs the tests in `test/`. Netlify runs it on every deploy.

## Domains

- `pauseai.org.au` is the site.
- `pauseai.au` redirects to it (see `netlify.toml`).
- The old `pauseai.info/australia`, `/australia-detail`, `/australia-progress` and `/australia-story` pages redirect here once the new pauseai.info launches.

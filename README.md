# Teacher's Compass website

A fast, simple website made of plain HTML, CSS and JavaScript. No build step,
no database. It runs for free on GitHub Pages.

## What's in the folder

| File | What it is |
|---|---|
| `index.html` | The whole site (all pages live here) |
| `assets/js/content.js` | **All the text, links and lists. Edit this file to update the site.** |
| `assets/css/style.css` | Colours, fonts and layout |
| `assets/js/app.js` | Filters, menus and forms (no need to touch) |
| `assets/img/logo.svg` | The logo (also used as the browser-tab icon) |
| `assets/img/logo-options/` | Three logo options (A is the one on the site) |
| `assets/js/drive-data.js` | Snapshot of the High School Program Drive (the Teachers library) |

## Put it online with Netlify Drop (easiest)

1. Go to https://app.netlify.com/drop and sign up for free (Google sign-in works).
2. Drag this whole folder onto the page. Your site is online in a few seconds.
3. To pick a nicer address: **Site configuration > Change site name**.
4. To update later: open **Deploys** and drag the updated folder in again.

## Or put it online with GitHub Pages

1. Sign in at https://github.com and click **New repository**.
2. Name it, for example `teachers-compass`. Choose **Public**. Click **Create repository**.
3. On the new page, click **uploading an existing file**.
4. Unzip `teachers-compass-website.zip` on your computer. Drag **everything inside the folder**
   (`index.html`, `README.md`, the `assets` folder and `.nojekyll`) into the upload box.
   Click **Commit changes**.
5. Go to **Settings > Pages**. Under **Branch**, pick `main` and `/ (root)`, then **Save**.
6. Wait one or two minutes. Your site is at `https://YOUR-USERNAME.github.io/teachers-compass/`.

Tip: `.nojekyll` is a hidden file. If your computer hides it, the site still works without it.

## Update the content

Open `assets/js/content.js` on GitHub, click the pencil icon, edit, then **Commit changes**.
The site updates within a minute or two.

- Replace every value starting with `PASTE_` with your real link.
- Drive folders must be shared as **Anyone with the link can view**.
- Items marked `sample: true` are examples. Delete them when you add your own.
- Paste normal Google Drive or Docs share links for files. The site turns them into one-click
  downloads (Docs as .docx, Slides as .pptx). Folder links open the folder in Drive.

## Forms (already connected)

The contact form is sent by **FormSubmit** (free, no account)
to the email in `formsEmail` in `content.js`.

- **One-time step:** the first message sent from the live site triggers an email from
  FormSubmit titled "Action Required: Activate FormSubmit". Click **Activate Form**.
  From then on every message arrives in your inbox.
- Contact messages arrive as an email. Press Reply to answer the sender.

## Teacher uploads

The form on the Forum page sends files to a Google script (`forumScript` in `content.js`), which saves
them in a **private** Drive folder and adds a row to a tracker sheet. Nothing is published by itself:
a file appears on the site only when it is added to `forumPosts` in `content.js`, after the owner's yes.
While `forumScript` is empty the form sends nothing and says so.

## The Drive libraries

Five libraries list every file of their own Drive folder, with folders, search and
one-click downloads (no Drive page in between):

| Page | Drive folder | Snapshot file |
|---|---|---|
| Teachers (high school) | High School Program | `assets/js/drive-data.js` |
| Teachers (middle school) | Middle School Program | `assets/js/middle-data.js` |
| CRMEF Trainees | CRMEF | `assets/js/crmef-data.js` |
| English Communication | Twinkl English Communication Materials | `assets/js/communication-data.js` |
| English Improvement | English Improvement | `assets/js/improvement-data.js` |

When you add files to one of these Drives, ask Claude to refresh the site, then upload
the new folder to Netlify: open the teacherscompass project > Deploys, and drag in the
folder that has `index.html` directly inside it (not a folder that contains another folder).
Each Drive folder must stay "Anyone with the link can view" or downloads stop working.

## Other free services

| Feature | Service | What to paste in `content.js` |
|---|---|---|
| Anonymous comments | https://cusdis.com (free, approve each comment) | `comments.cusdisAppId` |
| Simulation video | YouTube, set to **Unlisted** | `video.youtubeId` |

Until each one is set, the site shows "coming soon" or "not connected yet" and sends nothing.

## Audio tracks

Audio is a material type, like worksheets. Add an item to `materials` with
`type: "Audio"` and its book, level and unit. Upload the `.mp3` to an `assets/audio`
folder and set `src`, for example `"assets/audio/unit1-track2.mp3"`.
For a thumbnail, upload an image and set `thumb`; otherwise a coloured tile is drawn.

## Realms
High School and Middle School each have two tabs above the library. **The Textbook Realm** (default) is the whole current library: lesson plans, worksheets, warm-up and exit ticket PPTs, all based on the textbooks. **The PPT Realm** is a "coming soon" panel for a future Drive of one-hour lesson PPTs with their lesson plans. When that Drive exists, give it a snapshot and show it in #realmPpt.

## Thumbnails
Every file in the libraries is a card with a picture of its first page or slide. Google makes the picture from the
Drive file itself (`lh3.googleusercontent.com/d/<file id>`), so files added to the `*-data.js` snapshots get one with no extra work,
as long as the folder is "Anyone with the link can view". Sound files, links and text files show a drawn tile, and so does any
file Google has no picture for. To use your own picture for a file, save it as `assets/thumbs/<file id>.webp` (400 px wide)
and add the id to `assets/js/thumbs-data.js`. Lists made only of sound files stay as plain rows.

## PDF and Word
Every Word document has two download buttons, PDF and Word. If its folder also holds a PDF with exactly the same name, the two become
one card and the PDF button gives that file. Otherwise the site uses its own PDF
from `assets/pdf/<Drive id>.pdf` when the id is listed in `assets/js/pdf-data.js`: lesson plans, tests, annual plannings and other files whose
layout Google spoils. For the rest (worksheets and answer keys) Google makes the PDF when it is asked for (files up to about 10 MB).
If one of the listed Word files changes on the Drive, make its PDF again, or remove its id from the list.
A file that exists only as a PDF keeps one Download button.

# Record book maker

A page of Teacher's Compass where a teacher picks a design, types their name, school, classes and
student lists, and downloads a complete record book for the year as a PDF (A4 or A3).
Everything stays in the visitor's browser; nothing is uploaded. The work is kept in two places on the device, and
BOTH hold the student names: IndexedDB (database `tc-recordbook`) and a quick copy in localStorage (key
`tc-recordbook-lite`, everything except the photo). Each carries the time it was saved; on opening, the newer wins.
"Start again from empty" clears both.

- `index.html`, `app.css`, `app.js`: the tool (form, preview, saving, download). Same look and wording as `portfolio/`.
- `engine.js`: drawing engine. A page is a list of shapes, words and pictures in millimetres. The same list is
  shown on screen as SVG and written into the PDF as real lines and text with the fonts embedded, so a
  120-page book is under 1 MB and sharp at any size. Pages that repeat are stored once. Words the fonts
  cannot write (Arabic names) are drawn by the browser and stored as small pictures.
- `themes.js`: the designs (Atlas, Zellige, Cahier, Studio, Garden, Ledger, and four with a photograph). To add one, push one more object to `RB.themes`:
  colours, fonts, table and label style, and its own `cover`, `divider`, `header`, `back`.
- `book.js`: the pages (information card, calendar, holidays, timetable, yearly plan, rules, meetings, visits,
  class lists, attendance, marks, tests, daily lesson record, goals, reviews, notes). `RB.HOLIDAYS` holds the
  ministry's school holidays per school year: add a year there when its calendar is published.
- `photos/`: the photographs of the four picture designs (Blue City, Sahara, Library, Valley), 300 dpi at A3, with light
  copies for the screen; the sharp ones are fetched only when the PDF is made. Sources and licence in `photos/SOURCES.md`.
- `fonts/`: open fonts (latin subsets as TTF, from Google Fonts through Fontsource) and Noto Naskh Arabic.
- `img/`: the ministry logo, Arabic + French and Arabic + Amazigh.

No build step. Open `index.html` from a web server (fonts are fetched).

## The path, the list and night mode (Jan 2027)
`../assets/maker/guide.css` and `guide.js` are shared by both makers: desk background, day/night switch (key `tc-theme`, same as the website), four steps, "what is left". Each maker passes its own steps and tasks to `MakerGuide({...})` in app.js. Tasks are read from the work itself, never stored; only "Skip" and "downloaded once" are remembered (localStorage). The pages keep the day colours, so the PDF is the same in both modes.

# Portfolio maker

A page of Teacher's Compass where a teacher picks a portfolio design, types their information,
adds photos and downloads the result as a PDF (through the browser's print window), or downloads
the PowerPoint template instead. Everything stays in the visitor's browser (IndexedDB); nothing is uploaded.

- `index.html`, `app.css`, `app.js`: the tool. It knows nothing about any particular design.
- `designs/<key>/`: one design pack (`data.js`, `bg-N.svg`, `thumb.jpg`), listed in `designs/index.js`.
- `fonts/`: open fonts with the same widths as the Office fonts used in the templates
  (Arimo = Arial, Gelasio = Georgia, Selawik = Segoe UI, Carlito = Calibri, Caladea = Cambria, Cousine = Courier New).
- `tools/export_design.py`: makes a design pack from a PowerPoint template.
- `tools/fix_art.py`: already run on every pack (1 Jan 2027). Takes the school year out of the cover pictures of Gallery, Horizon, Journal, Letter and Stars and makes it a text box, lets the Journey cover follow "Subject and level", and tidies the Letter openers and the Stars philosophy page. Run it again after exporting one of these designs from its PowerPoint.

## Add or replace a design

    python3 tools/export_design.py "Template.pptx" designs edition-hs "Edition" hs [cover.jpg]

`hs` = high school, `ms` = middle school. The template must keep all decoration in the slide layouts,
all text in text placeholders, all photo spots in picture placeholders, and the same layout names and
placeholder numbers as the other designs, so that a teacher can change design without losing their text.
The machine that runs the exporter needs LibreOffice, poppler and the fonts above installed
(with Segoe UI aliased to Selawik and Georgia to Gelasio), so that the decoration is drawn with the same fonts as the page.

## The PowerPoint files

They belong in the GitHub release with the tag `portfolio-powerpoints`, not in the website: 22 files with Loom (20 of them are there now, the two Loom files go up when Loom goes live), of
11 to 22 MB would fill a third of GitHub Pages' 1 GB. `pptxUrl` in `app.js` makes the links.
File names there: every space, bracket or dash becomes one hyphen, for example
`Portfolio template - Edition (High school).pptx` is `Portfolio-template-Edition-High-school.pptx`.
To replace a file, upload the new one to the same release under the same name. The link stays the same.
Never add `.pptx` files to this folder.

## The path, the list and night mode (Jan 2027)
`../assets/maker/guide.css` and `guide.js` are shared by both makers: desk background, day/night switch (key `tc-theme`, same as the website), four steps, "what is left". Each maker passes its own steps and tasks to `MakerGuide({...})` in app.js. Tasks are read from the work itself, never stored; only "Skip" and "downloaded once" are remembered (localStorage). The pages keep the day colours, so the PDF is the same in both modes.

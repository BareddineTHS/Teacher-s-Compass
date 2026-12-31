# Portfolio maker

A page of Teacher's Compass where a teacher picks a portfolio design, types their information,
adds photos and downloads the result as a PDF (through the browser's print window), or downloads
the PowerPoint template instead. Everything stays in the visitor's browser (IndexedDB); nothing is uploaded.

- `index.html`, `app.css`, `app.js`: the tool. It knows nothing about any particular design.
- `designs/<key>/`: one design pack (`data.js`, `bg-N.svg`, `thumb.jpg`, the `.pptx`), listed in `designs/index.js`.
- `fonts/`: open fonts with the same widths as the Office fonts used in the templates
  (Arimo = Arial, Gelasio = Georgia, Selawik = Segoe UI, Carlito = Calibri, Caladea = Cambria, Cousine = Courier New).
- `tools/export_design.py`: makes a design pack from a PowerPoint template.

## Add or replace a design

    python3 tools/export_design.py "Template.pptx" designs edition-hs "Edition" hs [cover.jpg]

`hs` = high school, `ms` = middle school. The template must keep all decoration in the slide layouts,
all text in text placeholders, all photo spots in picture placeholders, and the same layout names and
placeholder numbers as the other designs, so that a teacher can change design without losing their text.
The machine that runs the exporter needs LibreOffice, poppler and the fonts above installed
(with Segoe UI aliased to Selawik and Georgia to Gelasio), so that the decoration is drawn with the same fonts as the page.

# Selvática Residences: public site

The public page is built from the developer page (primerealestatedubai/SELVATICA, branch
`claude/magical-newton-votirn`, `site/index.html`). The flights, floor plans, virtual tour,
rooftop and social-area clips come from there. This page only adds the two public boxes.

To rebuild after changes on the developer page:

    python3 tools/build_public.py <path to SELVATICA>/site

- `src/pub.html`, `src/pub.css`, `src/pub.js`: the public boxes, their styles and wiring.
- `tools/build_public.py`: writes `index.html` and copies the files it uses.

## Trailer in the artifact
The artifact is at its 256 MB file limit, so its copy of index.html plays the full trailer from the
artifact asset store: every `trailer.mp4` (not `px_trailer.mp4`) becomes `/_blob/87114ceed642f967500f348c2d90e25e`
(assets capability declared). Do the same replacement whenever index.html is sent to the artifact again.

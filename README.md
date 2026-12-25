# Portfolio

A one-page site in plain HTML, CSS and JavaScript. There is no build step.

## Publish on GitHub Pages

1. Create a public repository named `jump-ptsw.github.io`.
2. Upload everything in this folder to the `main` branch, with `index.html` at the top level.
3. Open Settings, then Pages. Choose "Deploy from a branch", then `main` and `/ (root)`.
4. The site appears at `https://jump-ptsw.github.io` after a minute or two.

## Add or change pictures

Every picture and video is in `media/`. To swap one, save the new file under the same name. File names are case-sensitive, and GitHub's web upload stops at 25 MB a file.

To add a picture to a gallery, copy one slide inside its `<div class="strip">` in `index.html`:

```html
<div class="slide"><div class="media"><img src="media/new.webp" width="1200" height="800" alt="What it shows" loading="lazy"></div><p>Caption.</p></div>
```

- The arrow buttons and the "1 of 5" count update by themselves.
- Pictures fill the frame and may be cropped. Add `class="fit"` to an `<img>` to show all of it, for drawings and charts.
- A figure with one slide has no arrows.
- For a video, use a `<video>` tag like the one in the rover gallery, with a `poster` picture.

## Resume

`resume.pdf` is the download. `resume.webp` is a picture of the same page, shown in the pop-up. Change both together.

## Fonts

Figtree and Mona Sans are bundled in `fonts/` under the SIL Open Font License.

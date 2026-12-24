# Studio of Jay — Portfolio

A multi-page, mobile-first visual portfolio with a 3-second animated monogram intro, fast full-bleed background slideshow landing page, and responsive visual index.

## Pages & Assets

- `index.html` — 3-second SVG logo animation preloader transitioning into the centered serif `Studio of Jay` landing page (`Work`, `About`, `Contact`), with a unified `4:5` slideshow frame of your 9 selected photos in `assets/slides/` cycling behind the title (`500ms` cuts).
- `work.html` — `4:5` portrait grid of all `29` projects pulled from `portfolio_whole_jay.pdf` (right-hand cover photos, title-only captions, `Still Life`, `Campaign` & `Magazine` filters), each linking to its own page under `projects/`.
- `projects/*.html` — `29` dedicated project pages showing every image from the PDF spread, followed by full **Credits** with exact Instagram hyperlinks and previous/next navigation.
- `about.html` — First-person bio, Focus/Based details, and a silent looping `4:5` video (`assets/video/about-loop.mp4`) directly under the **About** heading.
- `contact.html` — Plain-text `Email` (`jayy82321@gmail.com`) without a hyperlink, hyperlinked text for Instagram and Pinterest (`studio_of_jay`), and a `4:5` featured photograph (`slide-05.jpg`) credited to Valeriya Knyazeva.
- `logo.svg` — Vector monogram derived from your logo.
- `styles.css` — Shared styling and stroke-draw animation keyframes.
- `script.js` — 3-second intro controller (and brisk `1.15s` monogram transition between pages), fast background reel timer, replay/pause controls, Work filtering/scroll repeat, and project sheet modal.

## Preview Locally

Open `index.html` in any phone or desktop web browser.

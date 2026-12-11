# Fidan Allahverdiyeva — SITE 1101 portfolio

A static, personal portfolio for SITE 1101 (Principles of Information Systems). It is built with HTML, CSS, and vanilla JavaScript; there is no framework, build step, or server-side code. Pages use relative paths so the site can be hosted from the repository root or a subfolder.

The visual theme uses Ivory `#F7F6D7` for the page background, Dried Plum `#6E1E3B` for text and hard borders, Powder Blue `#A5BDE1` for cards and surfaces, and Golden Yellow `#F9DD8A` for highlights and buttons. Headings use self-hosted Newsreader; body copy and controls use self-hosted DM Sans, both under the SIL Open Font License.

The Projects and Home pages now include Fidan's supplied photographs, and the garden-style Game Resume adds five 4×4 Sudoku challenges before its resume-paper pop-ups, with progress saved in the browser.

## Run it

Open `index.html` directly in a browser, or serve this folder with any static file server. The game uses classic scripts rather than JavaScript modules so its controls also work from a `file://` URL. The fonts and graphics are stored locally.

## Pages

- **Home** — a short introduction, a profile-image placeholder, and links to the project notes and game.
- **About** — education, skills, clubs, languages, and a note about Fidan's AI engineering goal.
- **Projects** — the three SITE 1101 builds: Logic Gates on a Breadboard, Hour of Code / Hour of AI, and the Line-Following Robot.
- **Game resume** — *The Night Shift at the Library of Me*, with keyboard and touch movement, five numbered paper notes, a hidden robotics note, generated sound, and a plain-text alternative.

## Structure

```text
index.html
about.html
projects.html
game.html
css/
  base.css
  layout.css
  components.css
  pages.css
  game.css
js/
  nav.js
  projects.js
  game/
    engine.js
    world.js
    ui.js
assets/
  fonts/
  img/
    favicon.svg
    profile-placeholder.svg
    projects/
```

Navigation and footer markup are kept consistent across pages so the site works without runtime HTML includes. Email text is assembled in `js/nav.js` rather than written into the HTML. Game sounds are synthesized with the Web Audio API and start off.

## Photos and CV

The profile and all three project photos are stored locally in `assets/img/` as `profile.jpg`, `project1-logic-gates.jpg`, `project2-hour-of-ai.jpg`, and `project3-robotics.jpg`. The Projects page includes the supplied YouTube links and the game uses these local project images in its accessible text section.

`assets/cv.pdf` is a short factual draft assembled from the details provided for this site. Replace it with Fidan's designed CV when ready.

## Credits and AI use

- Pixel illustrations, favicon, page layout, and game sprites were made for this portfolio.
- Newsreader (copyright The Newsreader Project Authors) and DM Sans (copyright The DM Sans Project Authors) are distributed under the SIL Open Font License. Font files and license notices are self-hosted in `assets/fonts/`.
- No stock photos, external runtime libraries, or external image assets are used. The robotics video link is hosted on YouTube by the user.
- AI assistance was used to scaffold and implement the site. Fidan supplied the biography and project facts; verify all personal details and replace the image/CV placeholders before publishing.

## Build log

1. Added the static page scaffold, shared navigation/footer markup, base styles, favicon, and local font files.
2. Built the home page with a labeled portrait placeholder and notebook index.
3. Added education, skills, activities, languages, and the volunteer-role follow-up note.
4. Added write-ups for all three required SITE 1101 projects with local image placeholders.
5. Built the pixel-art game scene, movement, collision, touch controls, and note dialogs.
6. Added five sequential crumpled papers, the tucked-away robotics note, a tulip bouquet and CV reward, sound toggle, and plain accessible resume.
7. Added responsive layouts, keyboard focus states, reduced-motion handling, and local link/image checks.
8. Added this README, credits, and the factual draft CV.
9. Rechecked local links, image fallbacks, fonts, PDF loading, the five-paper game route, and responsive layouts.

# Graduate Job Tracker

A small web app for keeping graduate job applications and deadlines in one place. It uses plain HTML, CSS and JavaScript, with no frameworks. Jobs are saved in the browser and the app works offline.

This first version was generated with Claude, an AI assistant, from an idea by Emmanuel Atiso. Changes made since then are listed below.

## Run it in VS Code

1. Unzip the folder and open it in VS Code.
2. Install the "Live Server" extension.
3. Right-click `index.html` and choose "Open with Live Server".

## What each file does

| File | Job |
| --- | --- |
| `index.html` | The parts of the page |
| `style.css` | Colours and layout |
| `app.js` | Saving, dates, the list and the form, in eight numbered sections |
| `capture.js` | Reads a job advert and sends its details to the tracker |
| `sw.js` | Lets the app open without internet |
| `manifest.webmanifest` | Name and icon when added to a Home Screen |
| `privacy.html`, `support.html` | Public pages; fill in the `[square brackets]` before publishing |

## Publish with GitHub Pages

1. Fill in every `[square bracket]` in `privacy.html` and `support.html`.
2. Create a public repository and upload these files.
3. In the repository, open Settings, then Pages. Choose the `main` branch and the root folder.

Never put a backup file in the repository. It contains your job applications.

## Changes since the first version

- Save jobs from other websites (written with Claude)
- All jobs section and livelier design (written with Claude)
- Sky that follows the time of day (written with Claude)

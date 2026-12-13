# SOURCE: External Dependencies and Resources

**Project:** Intention Checker, CS 4352 Human Computer Interaction, Group 1 (University of Texas at Dallas)

**GitHub repository:** https://github.com/Harisss24/CS4352_Intention_Checker_Project

**Live site (Netlify):** https://intentioncheckergrp1.netlify.app/

**Verified against:** `main` at commit `f864947` (December 13, 2026)

---

## 1. Summary

Intention Checker has **no third-party libraries, frameworks, or packages**. There is no `package.json`, no CDN script, no web font, no icon library, and no build step. Every HTML, CSS, and JavaScript file in the repository was written by the team.

This was a deliberate project rule: the app had to run with only a web browser, so anyone can open `index.html` and use it without installing anything.

The app does rely on the following:

| Category | Dependency | Needed to use the app? |
|---|---|---|
| Runtime | A modern web browser, using standard web technologies (HTML, CSS, JavaScript and built-in browser APIs) | **Yes** |
| Hosting | Netlify | No (only for the online version) |
| Testing | Node.js 18+ (built-in modules only) | No (only to run automated tests) |
| Local server | Python 3 `http.server` or VS Code Live Server | No (optional fallback) |
| Version control | Git and GitHub | No (only for development) |

---

## 2. Runtime dependencies

### 2.1 Web browser

| | |
|---|---|
| **What it is** | Any modern browser: Google Chrome, Microsoft Edge, Mozilla Firefox, or Apple Safari. |
| **Download** | Chrome: https://www.google.com/chrome/ · Edge: https://www.microsoft.com/edge · Firefox: https://www.mozilla.org/firefox/ · Safari: included with macOS and iOS |
| **How it is used** | The browser is the entire runtime. It loads the HTML pages, applies the CSS, and runs the JavaScript. No plugins or extensions are required. |

### 2.2 Web standards (HTML5, CSS3, JavaScript)

| Technology | Documentation | How it is used |
|---|---|---|
| **HTML5** | https://html.spec.whatwg.org/ · https://developer.mozilla.org/en-US/docs/Web/HTML | Page structure for Home (`index.html`) and the screens in `pages/`: Intention Checker, Reminder Settings, Calendar, and Session Details and Insights. Uses semantic elements (`main`, `nav`, `section`, `button`, `progress`) for accessibility. |
| **CSS3** | https://developer.mozilla.org/en-US/docs/Web/CSS | Mobile-first dark green design. `css/global.css` holds shared design tokens (custom properties), and each page has its own scoped stylesheet. Uses Grid, Flexbox, `position: sticky`, and media queries. |
| **JavaScript (ECMAScript)** | https://tc39.es/ecma262/ · https://developer.mozilla.org/en-US/docs/Web/JavaScript | All interactive behavior: intention flow, simulated session timer, reminder settings, calendar, session comparison, and rule-based insights. Plain ("vanilla") JavaScript loaded with ordinary `<script>` tags. |
| **Inline SVG** | https://developer.mozilla.org/en-US/docs/Web/SVG | Navigation and settings icons. The SVG paths are written by hand in `js/navigation.js`; no icon library is used. |
| **System fonts** | https://developer.mozilla.org/en-US/docs/Web/CSS/font-family | Text uses the device's built-in font (`system-ui`, `-apple-system`, `"Segoe UI"`, `sans-serif`), so no font files are downloaded. |
| **WAI-ARIA** | https://www.w3.org/WAI/ARIA/apg/ | Accessibility attributes (`aria-label`, `aria-current`, `aria-live`, roles). The Insights tabs follow the ARIA Authoring Practices tabs pattern: https://www.w3.org/WAI/ARIA/apg/patterns/tabs/ |

### 2.3 Built-in browser APIs

These come with every modern browser and need no installation.

| API | Documentation | How it is used |
|---|---|---|
| **Web Storage (`localStorage`)** | https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage | Saves per-app reminder settings, the active intention session, and completed demo sessions on the user's device. Data never leaves the browser. |
| **`URLSearchParams`** | https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams | Reads the page's query string to choose what to show, such as which app (`?app=instagram`), session (`?id=`), comparison (`?compare=`), or Insights tab (`?tab=`). This keeps Back, refresh, and shared links working. |
| **History API** (`pushState`, `replaceState`) | https://developer.mozilla.org/en-US/docs/Web/API/History_API | Updates the URL without reloading the page when choosing an app in Reminder Settings or switching Insights tabs. |
| **`Date` / `toLocaleDateString`** | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/toLocaleDateString | Formats dates for the calendar, session details, and insights (for example, "Oct 15, 2026"). |
| **Timers (`setInterval`)** | https://developer.mozilla.org/en-US/docs/Web/API/Window/setInterval | Drives the simulated session timer on the Intention Checker page. |

---

## 3. Hosting

### 3.1 Netlify

| | |
|---|---|
| **Website / docs** | https://www.netlify.com/ · https://docs.netlify.com/ |
| **How it is used** | Hosts the deployed site at https://intentioncheckergrp1.netlify.app/. Netlify serves the repository's files as-is: there is no build command, and the publish directory is the repository root. |
| **Required?** | No. The app runs identically by opening `index.html` locally. |

---

## 4. Development and testing tools (optional)

None of these are needed to run or use the app.

### 4.1 Node.js (automated tests)

| | |
|---|---|
| **Download / docs** | https://nodejs.org/en/download · https://nodejs.org/docs/latest/api/ |
| **Version** | 18 or newer (the built-in test runner was added in Node 18) |
| **How it is used** | Runs the automated tests in `tests/` with `node --test tests/*.cjs`. Only modules built into Node are used; nothing is installed from npm. |

Built-in Node modules used by the tests:

| Module | Documentation | Purpose in the tests |
|---|---|---|
| `node:test` | https://nodejs.org/api/test.html | Test runner: defines and runs the test cases. |
| `node:assert/strict` | https://nodejs.org/api/assert.html | Checks expected vs. actual results. |
| `node:path` | https://nodejs.org/api/path.html | Builds file paths to the scripts under test. |
| `node:fs` | https://nodejs.org/api/fs.html | Reads browser scripts as text so they can be loaded in a test sandbox. |
| `node:vm` | https://nodejs.org/api/vm.html | Runs browser scripts in an isolated sandbox with a simulated `window`, `document`, and `localStorage`. |

Test files and what they cover:

| File | Node modules | Covers |
|---|---|---|
| `tests/reminders-storage.test.cjs` | test, assert, fs, path, vm | Reminder settings saving and loading, including storage failures |
| `tests/session-history.test.cjs` | test, assert, fs, path, vm | Timed demo sessions appearing in history on the right date, and validation of custom intentions (reasons and durations) |
| `tests/insights-rules.test.cjs` | test, assert, path | Rule-based insights: patterns, wins, recommendations, and supportive language |

### 4.2 Local web server (optional)

Opening `index.html` directly works. A local server is only a fallback if a browser restricts local files.

| Tool | Download / docs | How it is used |
|---|---|---|
| **Python 3 `http.server`** | https://www.python.org/downloads/ · https://docs.python.org/3/library/http.server.html | `python3 -m http.server 8000` serves the folder at http://localhost:8000. |
| **VS Code Live Server extension** | https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer | Serves the project from Visual Studio Code and reloads on save. |

### 4.3 Version control and collaboration

| Tool | Download / docs | How it is used |
|---|---|---|
| **Git** | https://git-scm.com/downloads · https://git-scm.com/doc | Version control: feature branch per task. |
| **GitHub** | https://github.com/ · https://docs.github.com/ | Hosts the repository, issues (task tracking), and pull requests (code review before merging to `main`). Repository: https://github.com/Harisss24/CS4352_Intention_Checker_Project |

---

## 5. Design and content resources

| Resource | Link | How it is used |
|---|---|---|
| **Original interactive prototype** | https://tranquil-jelly-3f1bf4.netlify.app/ | The team's earlier prototype. It served as the reference for layout, color, and interaction flows. |
| **Course deliverables DP1–DP3** | Team coursework (not public) | Needfinding interviews, ideation, and usability testing that set the features and the three test tasks. |
| **Narrated video walkthrough** | https://youtube.com/shorts/3NVKevXhX3k?feature=share | Demonstrates the three usability test tasks. |
| **Sample usage data** | `js/session-data.js`, `js/data.js` | Fixed, made-up sessions written by the team for demonstration and testing. No real phone usage or personal data is used. |

---

## 6. How this list was verified

Checked against the final code on `main` (commit `f864947`):

- **No external code or assets:** searched all `.html`, `.css`, and `.js` files for external `src`/`href` URLs, `@import`, `url(...)`, and CDN hosts. None found.
- **No package manager:** no `package.json`, lock file, or `node_modules` folder exists.
- **Test imports:** every `require(...)` in `tests/` is a built-in `node:` module (listed in section 4.1).
- **Browser APIs:** searched `js/` for the APIs listed in section 2.3.
- **Tests pass:** `node --test tests/*.cjs` gave 23 passed, 0 failed.

# Intention Checker

**CS 4352 Human-Computer Interaction · Group 1 · DP6 submission guide**

Intention Checker is a mobile-first prototype for teenagers and students who want to use social media more intentionally. It encourages a pause to choose a purpose and time goal, followed by a reminder and reflection. It supports legitimate uses such as messaging and creating content rather than blocking them.

- **Production prototype:** https://intentioncheckergrp1.netlify.app/
- **Source repository:** https://github.com/Harisss24/CS4352_Intention_Checker_Project
- **Demonstration:** https://youtube.com/shorts/3NVKevXhX3k?feature=share

> **Prototype, not phone monitoring:** App launches, usage, reminders and notification styles are simulated. The site does not open or control installed apps or read actual device usage.

## What the application does

Home offers Instagram, TikTok and YouTube demo sessions, app-specific reminder shortcuts, and links to Calendar and Insights. The intention screen asks for a reason and a time goal before showing a simulated session, an immediate reminder and a summary. Settings stores reminder preferences separately for each app. Calendar, session details and comparison use fixed example sessions; Insights and Action Plan offer a path from reflection to reminder settings.

The interface is designed for a narrow phone screen, with a dark green theme, labeled controls and Home, Calendar, Insights and Settings navigation. Keyboard users can navigate controls and use arrow keys in the calendar.

## Requirements and setup

- Use a current JavaScript-enabled browser such as Chrome, Edge, Firefox or Safari on a phone, tablet or desktop. The interface is mobile-first. Minimum browser and operating-system versions have not been established by the team.
- Allow browser localStorage to retain reminder settings and restore an active demo session after a refresh. Clearing site data removes saved choices; private browsing may discard them. Internet access is needed for the hosted site.
- **Test credentials:** none. There is no login, account, backend or database.
- The application uses HTML, CSS and vanilla JavaScript; it requires no framework, package installation or build step to run.

### Open the hosted version

Open [Intention Checker on Netlify](https://intentioncheckergrp1.netlify.app/) and start at Home. The production site and this guide describe the current `main` baseline; see [DP6 status](#dp6-revisions-and-status) for work still under review.

### Run locally

1. Clone the repository with `git clone https://github.com/Harisss24/CS4352_Intention_Checker_Project.git`, or download and unzip it from the repository's **Code** menu.
2. In a terminal, change into the project folder and run `python3 -m http.server 8000`. Python 3 is needed only for this server option; an equivalent static server such as VS Code Live Server also works.
3. Open http://localhost:8000/ in a browser. To stop the server, press Ctrl+C in the terminal.

No Netlify configuration is needed to run locally. For deployment, the existing README guidance uses an empty build command and the repository root as the publish directory; actual project settings are managed in Netlify.

## Operating instructions: three main tasks

Start each task at Home. These steps describe the current `main` implementation and its reproducible demo data.

### 1. Set an intention and reflect

1. Select **Instagram** under **Start a demo session**.
2. Select **Messages**, then **10 min**, and choose **Start session**. Both a reason and a duration are required.
3. The simulated active screen shows the intention, an elapsed sample timer and an immediate friendly reminder. Select **Keep going** or **Close app & reflect**.
4. Review the app, reason, intended time and demo actual time in the summary; select **Done** to return Home.

The summary's demo actual time is the selected goal plus two minutes, not the sample timer or real phone usage. Refreshing the active page can restore the session when browser storage is available.

### 2. Configure reminder preferences

1. Select **Settings** in the bottom navigation, then select **Instagram**. Alternatively, use its reminder-settings link on Home.
2. Turn **Enable reminders** on, select **5 minutes** for Reminder Frequency, and turn **Vibration** on. Sound and Show In-App are separate options.
3. Select **Preview Reminder** to see an in-page example, then **Save Changes**. Wait for the saved confirmation.
4. Refresh and reopen Instagram settings to check the saved values. Settings for the other apps are independent.

The preview does not trigger device sound, vibration or notifications. On current `main`, the active-screen reminder appears immediately for demonstration and does not follow the saved frequency.

### 3. Review and compare sessions

1. Select **Calendar** or **View Calendar**. Navigate to **October 2026** with the month arrows if necessary.
2. Select **October 14**, then the Instagram session and **View details**. Review its reason and intended and actual minutes.
3. Return to Calendar, select **October 15**, and open the Instagram session. Select **Compare Sessions**, then choose the October 14 session.
4. Compare the differences: October 14 is 15 intended and 24 actual minutes, or **9 minutes over**; October 15 is 10 intended and 28 actual, or **18 minutes over**. October 15 exceeded its intention more.
5. Select **View Insights**, then **Next** for the Action Plan, and **Go to Settings** to continue to reminder settings.

The October 14/15 scenario is the primary task-card fixture; October 12 is also present for the earlier reviewer walkthrough. Calendar includes fixed late-October and November examples as well as earlier samples.

## DP6 revisions and status

Status checked against the repository on December 7, 2026. **Merged** means present on `main`; a pending branch or pull request is not a production feature until merged and deployed.

| Area | Current status |
| --- | --- |
| Existing UI improvements | Merged before DP6: labeled reminder and calendar entry points, clearer comparison flow, larger controls and an Insights chart with a text legend. See [usability notes](docs/USABILITY_ISSUES_ADDRESSED.txt). |
| Intention customization | [PR #29](https://github.com/Harisss24/CS4352_Intention_Checker_Project/pull/29) is open: custom minutes and reasons, editing an active intention, and saved demo history are pending review and integration. They are **not** described as production behavior above. |
| Usage-data consistency | [PR #28](https://github.com/Harisss24/CS4352_Intention_Checker_Project/pull/28) proposes a shared source, comparison changes and completed-session history. Its changes overlap the intention work and require integration review. |
| Timer and summary accuracy | A separate timer-accuracy branch exists; its integration is pending. The current production summary remains simulated as described above. |
| Personalized recommendations, reminder improvements and UI refinements | Issues [#18](https://github.com/Harisss24/CS4352_Intention_Checker_Project/issues/18), [#21](https://github.com/Harisss24/CS4352_Intention_Checker_Project/issues/21) and [#22](https://github.com/Harisss24/CS4352_Intention_Checker_Project/issues/22) are open. Their proposed DP6 changes should not be assumed deployed. |

**Before final submission:** after the remaining DP6 PRs are merged and production is redeployed, recheck the three walkthroughs and update the feature status, timer and reminder behavior, history/storage descriptions, limitations and browser verification. Regenerate `README.pdf` from the updated README. Confirm the production URL and final comparison fixtures with the team.

## Data and known limitations

- Historical sessions and dashboard totals are fixed demo fixtures, not real usage; current dashboard and history data are maintained separately and may not agree. Completed sessions on current `main` are not added to Calendar.
- Reminder preferences and the current intention use browser localStorage. They do not sync between devices or browsers. The sample reminder is not a real scheduled notification; background timers and OS-level enforcement are outside the prototype.
- Only the three demo apps are available. The current intention form offers preset reasons and 5, 10, 15 or 30 minutes; custom values and active editing are pending PR #29.
- Insights and recommendations use simulated fixtures. They are not personalized from actual device activity. Some future-dated fixtures are intentionally included for calendar exploration.
- Browser and device coverage is not exhaustive. A local server is recommended over opening files directly, particularly when storage restrictions interfere.

## Project files and testing

`index.html` is Home; `pages/` contains the other screens; `css/` and `js/` contain shared and page-specific styles and logic; `docs/` contains context, design notes and test plans. Run the existing dependency-free storage tests with Node.js: `node --test tests/*.test.cjs`. The cross-page scenarios are in [docs/TEST_PLAN.md](docs/TEST_PLAN.md).

## Team

| Area | Owner |
| --- | --- |
| Intention Checker | [musa-mudesir](https://github.com/musa-mudesir) |
| Reminder Settings | [Abubeoma000](https://github.com/Abubeoma000) |
| Usage History Calendar | [anjaliayy](https://github.com/anjaliayy) |
| Session Details, Comparison and Insights | [mmulic](https://github.com/mmulic) |
| Dashboard and Navigation | [Harisss24](https://github.com/Harisss24) |

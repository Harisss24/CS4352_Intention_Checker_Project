
# Intention Checker

**CS 4352 – Human-Computer Interaction | Group 1 | DP6 Final Submission**

## 1. Project Overview

Intention Checker is a mobile-first interactive prototype designed to help teenagers and students develop healthier and more intentional social media habits.

The application encourages users to establish a purpose and time goal before beginning a social media session. Through customizable reminders, usage tracking, session comparisons, and personalized recommendations, users can become more aware of their digital habits and reduce unnecessary social media usage without completely restricting access.

### Project Links

- **Live Prototype:** https://intentioncheckergrp1.netlify.app/
- **GitHub Repository:** https://github.com/Harisss24/CS4352_Intention_Checker_Project
- **Video Demonstration:** https://youtube.com/shorts/3NVKevXhX3k?feature=share

## 2. System Requirements

The application is browser-based and does not require additional software when accessed through the deployed website.

| Requirement | Description |
|---|---|
| Browser | Current version of Chrome, Safari, Firefox, or Edge |
| Device | Smartphone, tablet, laptop, or desktop |
| JavaScript | Must be enabled |
| Browser Storage | LocalStorage must be available for persistence |
| Internet | Required to access the hosted prototype |
| Account | No account or login required |

The interface is optimized for mobile devices but can also be accessed through desktop browsers.

## 3. Installation and Setup

### Option A: Access the Live Prototype (Recommended)

1. Open a supported web browser.
2. Visit https://intentioncheckergrp1.netlify.app/
3. Begin interacting with the application from the Home screen.

No installation, registration, or test credentials are required.

### Option B: Run Locally

Clone the GitHub repository:

```bash
git clone https://github.com/Harisss24/CS4352_Intention_Checker_Project.git
```

Navigate to the project directory:

```bash
cd CS4352_Intention_Checker_Project
```

Start a local web server:

```bash
python3 -m http.server 8000
```

Open the following address in your browser:

```text
http://localhost:8000
```

Alternatively, the project can be launched using the Live Server extension in Visual Studio Code.

The application uses HTML, CSS, and vanilla JavaScript. No package installation, database configuration, or build process is required.

## 4. Operating Instructions

### Home Dashboard

The Home screen serves as the primary navigation interface.

Users can:

- Start a simulated social media session.
- View usage statistics.
- Resume an active session.
- Access application-specific reminder settings.
- Navigate to Calendar, Insights, and Settings.

The prototype supports Instagram, TikTok, and YouTube.

### Task 1: Set and Manage a Social Media Intention

1. Open the Home screen.
2. Select Instagram, TikTok, or YouTube.
3. Choose a reason for using the application:
   - Messages
   - Friends
   - Entertainment
   - Create content
   - Other
4. If Other is selected, enter a custom reason of up to 80 characters.
5. Select a preset duration or enter a custom duration between 1 and 240 minutes.
6. Select **Start demo session**.
7. Review the active session timer and current intention.
8. If necessary, select **Edit intention** to modify the reason or intended duration without ending the session.
9. Continue the session or end it to reflect on usage.
10. Review the session summary.
11. Return Home or view the completed session in Calendar.

The session summary displays the selected application, reason, intended duration, elapsed duration, and the difference between intended and actual demo usage.

Completed sessions are saved locally and can be reviewed later.

### Task 2: Customize Application-Specific Reminders

1. Navigate to **Settings**.
2. Select Instagram, TikTok, or YouTube.
3. Enable reminders.
4. Select a preset reminder frequency or enter a custom interval between 1 and 240 minutes.
5. Customize reminder cues:
   - Sound
   - Vibration
   - In-app message
6. Select **Preview reminder** to review the selected reminder configuration.
7. Select **Save changes**.
8. Review the confirmation message.

Reminder preferences are saved independently for each supported application.

During active demo sessions, reminders are displayed according to the configured interval and enabled cues.

Sound and vibration are simulated through the interface rather than delivered as native device notifications.

### Task 3: Review, Compare, and Reflect on Usage History

1. Navigate to **Calendar**.
2. Select a date containing usage records.
3. Review the sessions associated with the selected date.
4. Select **View details** to inspect an individual session.
5. Review the session's application, intention, intended duration, and actual duration.
6. Select the comparison option to compare the session with another available session.
7. Navigate to **Insights** to review usage patterns and personalized recommendations.
8. Review suggested actions for developing healthier digital habits.

The Calendar includes predefined demonstration data and sessions completed by the user.

For demonstration purposes, users can navigate to October 2026 to explore existing sample usage records.

## 5. Additional Features

### Personalized Insights

The Insights interface helps users understand their social media habits through rule-based analysis of available session history.

Features include:

- Application-specific usage summaries.
- Identification of frequently exceeded time goals.
- Identification of late-night usage patterns.
- Recognition of recurring usage habits.
- Personalized recommendations.
- Suggested alternative activities.
- Visual charts and usage breakdowns.
- Action plans for developing healthier habits.

Suggested alternative activities include walking, reading, exercising, studying, and taking screen-free breaks.

### Session Tracking and Persistence

The application tracks elapsed time during simulated sessions.

Users can leave the active session screen and return without losing their current intention when browser storage is available.

Completed sessions are stored locally and shared across the Dashboard, Calendar, Session Details, and Insights interfaces.

## 6. DP6 Design and Implementation Revisions

The final prototype incorporates improvements based on the DP5 heuristic evaluation and internal team feedback.

| Revision Area | Improvements |
|---|---|
| Personalized Insights | Added usage-pattern analysis, actionable recommendations, alternative activities, and habit-building suggestions. |
| Session Timer | Improved elapsed-time tracking, session summary accuracy, and active-session restoration. |
| Calendar and Usage History | Improved consistency of usage records across application screens and session comparisons. |
| Reminder Functionality | Added custom reminder intervals, application-specific preferences, scheduled demo reminders, validation, and clearer preview feedback. |
| UI and Navigation | Improved labeling, visual consistency, navigation, accessibility, and mobile usability. |
| Intention Customization | Added custom durations, custom reasons, active-intention editing, validation, and confirmation feedback. |

These revisions improve user control, consistency, error prevention, visibility of system status, and overall usability.

## 7. Technology Stack

| Technology | Purpose |
|---|---|
| HTML5 | Application structure and semantic interface elements |
| CSS3 | Styling, responsive layouts, and visual consistency |
| JavaScript | Application logic, timers, navigation, validation, and interactive functionality |
| LocalStorage | Persistence of reminder settings, active sessions, and completed session history |
| Netlify | Hosting and deployment |
| GitHub | Version control and team collaboration |

The application does not require an external backend, database, or paid API.

## 8. Project Structure

```text
CS4352_Intention_Checker_Project/
├── index.html
├── pages/
├── css/
├── js/
├── docs/
├── tests/
└── README.md
```

- `index.html`: Main dashboard and application entry point.
- `pages/`: Individual application screens.
- `css/`: Shared and page-specific stylesheets.
- `js/`: Application logic, session management, reminders, usage data, and insights.
- `docs/`: Project documentation, design references, and testing information.
- `tests/`: Automated tests for supported application functionality.

### Automated Testing

Developers with Node.js installed can run the automated tests using:

```bash
node --test tests/*.test.cjs
```

Additional manual testing instructions are available in `docs/TEST_PLAN.md`.

## 9. Known Limitations

- The application is a functional browser-based prototype and does not directly integrate with installed social media applications.
- Social media launches and usage sessions are simulated.
- Session durations represent elapsed time within the demo rather than actual device-level social media usage.
- Native operating-system notifications, sound, and vibration are simulated.
- Usage history includes predefined demonstration records alongside completed demo sessions.
- Only Instagram, TikTok, and YouTube are currently supported.
- User data is stored locally in the browser and does not synchronize across devices.
- Clearing browser storage removes saved preferences and completed sessions.
- Personalized insights are generated using rule-based analysis rather than machine learning.
- Minimum supported browser and operating-system versions have not been formally established.

## 10. Test Credentials

No test credentials are required.

The application does not require authentication, account creation, or personal information.

All prototype functionality is accessible directly through the deployed website.

## 11. Team Members

| Team Member | Primary Contribution |
|---|---|
| Haris Ahmed | Dashboard and Navigation |
| Musa Mudesir | Intention Checker and Intention Customization |
| Omar Abubeker | Application-Specific Reminder Settings |
| Anjali Ayyapan | Interactive Usage History Calendar |
| Muhamed Mulic | Session Details, Comparisons, and Insights |

All team members contributed to the development and refinement of the final interactive prototype.

---

**The University of Texas at Dallas**

CS 4352 – Human-Computer Interaction

Group 1 – Intention Checker

Fall 2026 | DP6 Final Submission

# Decisions

Standing decisions by the maintainer, newest first, with the reason. Replace an entry when it is overturned.

| Date | Decision | Why |
| --- | --- | --- |
| Dec 11 | Settings that only change parts of Morphe's own settings screen that the redesign replaces are left out of the redesign entirely (`core.js REDESIGN_OMITS`; first: Show search bar in settings). | The redesign has no such part, so the card would change nothing. |
| Dec 11 | After unlocking a parent, the setting the user went to is the only selected card, centred (`select.js afterChange`). The "Take me there" way back stays guided. | Unlocking brought many cards into view and the sought one was lost. |
| Dec 11 | Stories too long for two runs at the 1.45 pace still loop twice per round when two fit (`loopRuns`). | A 3.8 s story played once and then stood still. |
| Dec 10 | Relock plays the unlock animation in reverse. | Consistency with unlocking. |
| Dec 10 | Every patch release has a "New" tab (own tab under Miscellaneous) for settings the editor doesn't support yet; in releases they leave after one week, in the preview only once reviewed. | Shows what's new without hiding it from the usual place. |
| Dec 10 | Settings that unlock others group them as sub-settings; clean short titles keep enough context; comparison stories slow both phones; story films hold the opening state. | Review feedback on the New tab stories. |
| Dec 9 | Five display types: Live UI icon, UI icon, Special animation, No visible effect, List picker. | Shared vocabulary for reports and review pages. |
| Dec 9 | The clean design drops a word repeated across a sub-setting group. | Shorter, clearer titles. |
| Dec 8 | Review pages and stories use the clean design's titles and On/Off meaning; the Morphe design adapts automatically. | Two wordings side by side confused reviews. |
| Dec 4 | Only two list designs (clean and "Morphe"); the press-and-hold design was removed. | Less to maintain. |
| Dec 3 | Read each setting's Morphe patch and extension code before drawing its animation; the engine checks stories against code facts. | Titles and descriptions mislead. |
| Dec 1 | One repo (this one) holds all public code and builds test and normal releases; the maintainer's preview build stays private. | One source of truth. |
| Dec 1 | All designs follow YouTube's light/dark theme and accent. | Matches the app. |
| Nov 25 | No white or blue sentences in new or redrawn stories. | The phones and their labels tell the story. |
| Nov 25 | Never change what wasn't asked for; fix a reported problem for the whole class through shared code. | Avoids regressions and repeat reports. |
| Nov 24 | Every reported bug gets a regression check; tests otherwise only on request or for "fix everywhere" requests. | Keeps fixed bugs fixed without slowing rounds. |
| Nov 19 | Build and release only on request; releases go through the release thread. | Releases are deliberate. |
| Nov 18 | The in-app editor is a separate one-patch bundle on top of the official patches, reading settings live. | Never breaks on upstream changes. |

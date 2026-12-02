## [0.1.25](https://github.com/desumax/visual-settings-editor/compare/v0.1.24...v0.1.25) (2026-12-02)

### ✨ New Features

* settings list follows Morphe 2.5.0-dev.8, new settings and choices carry a green New tag and say "Preview unsupported yet"; text boxes sit on the keyboard's top edge and go back down when it closes; Settings menu filter opens in the editor's design; fix choices that lost their glide on a busy phone; the Controls tray pill no longer lights up the whole preview; Custom font file names what it needs; Settings search history no longer wraps on the phone; colour pickers no longer open cut off ([1bb59a5](https://github.com/desumax/visual-settings-editor/commit/1bb59a5718825df30e68009ace19b4516edb4da1))

### 🐛 Bug Fixes

* cards open without the stutter, their round corners are drawn once and the menu waits until the screen has grown ([da863d9](https://github.com/desumax/visual-settings-editor/commit/da863d9a9f42d3916aa22beaa279dc8c1317a249))

## [0.1.24](https://github.com/desumax/visual-settings-editor/compare/v0.1.23...v0.1.24) (2026-12-01)

### ✨ New Features

* channel whitelists take a pasted channel link or ID, and Fullscreen ads is outlined as a whole ad that fades away ([04a56a6](https://github.com/desumax/visual-settings-editor/commit/04a56a616097dac99224512aedadba9ac2eca5fd))
* DeArrow's Time adjustment step has a story: the fine buttons move the picked frame by the step ([d80938b](https://github.com/desumax/visual-settings-editor/commit/d80938b5aae2f803acc14e377b20f6ebf8e0d9a9))
* info rows such as Guidelines and Still video captures are plain notes between the cards, not setting cards ([ed9cc2c](https://github.com/desumax/visual-settings-editor/commit/ed9cc2c13df5f6683852426862cfb11d70a78d56))
* Keyword filter works as on the phone and is animated: Keywords to hide unlocks with any keyword switch, Match whole words gets a toggle and a readable description, each switch has its story ([ded926b](https://github.com/desumax/visual-settings-editor/commit/ded926b1d1ba90d0a400eb81bd59dbc077b5faa9))
* text settings such as API endpoint open their value in a popup grown from the box, and a dialog with a text field rides up under the top bar while typing ([671617a](https://github.com/desumax/visual-settings-editor/commit/671617af2e724f4cbc0a70b1d633d77769e1dd42))
* the redesign follows YouTube's light or dark theme in every design, with its theme and accent colours ([c709721](https://github.com/desumax/visual-settings-editor/commit/c709721fc87d5234fba80f201e1d75fe15855951))
* typing in a text box lifts its card above the keyboard, and Enter puts the keyboard away ([6c1e310](https://github.com/desumax/visual-settings-editor/commit/6c1e310628d2bd8ee0c75e7d13503edb812c72e0))

### 🐛 Bug Fixes

* a popup opened from a wide dropdown pill grows out of the pill instead of rising from the bottom ([0861518](https://github.com/desumax/visual-settings-editor/commit/0861518fc5b02dd9c370b5c5ab9d464de0534eda))
* a setting that needs several others shows under the one that unlocks it last (DeepL API key under Translation provider) ([8241462](https://github.com/desumax/visual-settings-editor/commit/8241462183cdc3768cb0684a2205cb424aa3e513))
* every home screen preview uses the one home screen drawn for Autoplay in background (Background play, Startup animation) ([0e5fe22](https://github.com/desumax/visual-settings-editor/commit/0e5fe22aa12ab2cfa3c5480f956559639dcef0df))
* glass switches show a clear lens thumb that swells as it travels and settles back ([90d78e0](https://github.com/desumax/visual-settings-editor/commit/90d78e01f60a91ea9e945b708ef047a811037d0b))
* in Glass, a setting unlocks behind a glass cover instead of a grey one ([df36f36](https://github.com/desumax/visual-settings-editor/commit/df36f361e17da66f1a70bb8f0cbd4bf89d96d1b8))
* leaving a card, the top bar's old and new buttons take turns instead of fading over each other ([6e25a2f](https://github.com/desumax/visual-settings-editor/commit/6e25a2f88203901ae7b1058f480c1012814f5937))
* main menu cards open smoothly, still growing out of the card's own outline ([40eadc5](https://github.com/desumax/visual-settings-editor/commit/40eadc5ef6d67df5452228ab34c75073cd96b313))
* Open channel from live avatar presses the avatar itself; module and timer lists brought up to date ([8fe59cd](https://github.com/desumax/visual-settings-editor/commit/8fe59cdc7dca60983610a5c4a6115f0eedc2314b))
* Playback in feeds changes its badges once the feed rests, and the Subscriptions keyword story keeps its avatars round ([679b7b4](https://github.com/desumax/visual-settings-editor/commit/679b7b450e39a45e283f0c3809ce49b294705817))
* Playback in feeds moves to the feed's videos with a scrolling story, and Swap thumbnail queue actions gets its story ([31f0ed0](https://github.com/desumax/visual-settings-editor/commit/31f0ed04ef1389c385339fcf0f41bfb7231b19ce))
* Search and Settings buttons keep their outline like Watch later, Reset buttons do nothing when there is nothing to reset, and the menu's Disable button works again ([576e0b2](https://github.com/desumax/visual-settings-editor/commit/576e0b2d8941fd95026291a110fe8e4f343c78a7))
* search shows the titles and descriptions of the settings design in use ([6dd06a1](https://github.com/desumax/visual-settings-editor/commit/6dd06a15b3a655350fe1f801d4ad161ee95da8cc))
* settings cards sit closer to the screen's sides, and sub-settings step in half as far ([9a701e3](https://github.com/desumax/visual-settings-editor/commit/9a701e3cce38c9451a907541a73c0cd5b1260a83))
* smoother glass glides, selection fade, typo-tolerant search and clearer stories ([3d19132](https://github.com/desumax/visual-settings-editor/commit/3d191320cc6a38bb65549a7cbd110ab0a9e3904f))
* Swap thumbnail queue actions shows what a tap on the queue button does on each side ([1786482](https://github.com/desumax/visual-settings-editor/commit/17864824c0a56901a8c6f283b38835fcd210f46b))
* the item brought back on the Explore menu glows itself, picked hidden buttons pop in as before with an outline that keeps its shape, and round 6 fixes ([49eafe5](https://github.com/desumax/visual-settings-editor/commit/49eafe56c8d403e73039001f142b0d8884c22680))
* the main menu's top bar keeps the search button on screen with large text; Disable redesign is now just Disable ([7d77247](https://github.com/desumax/visual-settings-editor/commit/7d77247ba2d6bcaf4cf660ae061d59d402aa69e6))
* the Switches settings design has a glass version ([d3cddb4](https://github.com/desumax/visual-settings-editor/commit/d3cddb49e7783a02bbe0be162ad8277c7e23a8eb))
* Translation style is animated, Comments that would overlap shows what Morphe does, comment sliders change live, Max refresh rate leaves the preview alone ([042b27a](https://github.com/desumax/visual-settings-editor/commit/042b27a682b7eceb1305fb61427a5c0e804ee498))

## [0.1.23](https://github.com/desumax/visual-settings-editor/compare/v0.1.22...v0.1.23) (2026-12-01)

### ✨ New Features

* Deeper glass for tabs and pills, Default (160) in Volume steps, two-column toggles share room by name ([7da809b](https://github.com/desumax/visual-settings-editor/commit/7da809bc7007de9fdbaf360fe191eeb4405b58c8))
* Disable redesign in the menu's top bar, Settings design row, card titles 20% larger ([4b20602](https://github.com/desumax/visual-settings-editor/commit/4b206027f7cd5e5ced4177c20b28d48d3bfe5c19))
* list editor motion, Downloads among the You menu filter's toggles, Light blur as Morphe makes the light ([90683fb](https://github.com/desumax/visual-settings-editor/commit/90683fb8488770ec4bc9812175299913e367b0fe))
* main menu fits every phone, Seekbar&Gestures, matching toggles, Morphe order when ungrouped ([defe4fc](https://github.com/desumax/visual-settings-editor/commit/defe4fc6de33885fdfc6bd369ce0e5789a426db8))
* Reset under the switch's toggle; glass contained and stronger; story fixes ([5d269ce](https://github.com/desumax/visual-settings-editor/commit/5d269ce5a0775668f4d6dc35270a17b61fddb86a))
* the editor's code runs as modules, with one owner for the App view's navigation and for each motion ([7dde56f](https://github.com/desumax/visual-settings-editor/commit/7dde56fc6bfa7a330d77c6cc8339d2d2dc368571)), closes [desumax/visual-settings-editor#1](https://github.com/desumax/visual-settings-editor/issues/1)

### 🐛 Bug Fixes

* preview brings in the tab label wrap, App card Back hitch and menu scroll flash fixes ([389bd72](https://github.com/desumax/visual-settings-editor/commit/389bd72e82349e3fddc0a51e954e46e94ef18c04))
* the animation check skips switches drawn among a list's toggles ([57e6bf2](https://github.com/desumax/visual-settings-editor/commit/57e6bf28e91c1dbf7d9ddba9fa05211599093f40))
* the bundle build can run gradlew again (it had lost its executable bit) ([c7e63b7](https://github.com/desumax/visual-settings-editor/commit/c7e63b78737f8eb2816c5de8e97ea0cd3a0c6656))

# [0.1.22](https://github.com/desumax/morphe-patcher-visual/compare/v0.1.21...v0.1.22) (2026-11-30)


### Features

* **YouTube - Visual settings editor:** The main menu has no grey line under the top bar and no "Visual settings" title


### Bug Fixes

* **YouTube - Visual settings editor:** Going back to the main menu (swipe, Back key or arrow): the top bar fades and search glides on the same clock as the slide, with no jumps
* **YouTube - Visual settings editor:** Tabs: labels darken exactly where the fill is under them, with no white text or pop at the end
* **YouTube - Visual settings editor:** Tabs: quick taps land on the last tab tapped without flipping between tabs
* **YouTube - Visual settings editor:** Fullscreen to Player menu no longer draws the tab row over the preview
* **YouTube - Visual settings editor:** Opening a card never shows a frame with parts of the screen missing (Browsing, App > Miscellaneous)
* **YouTube - Visual settings editor:** A comparison after one with a cropped phone gets its own size


# [0.1.21](https://github.com/desumax/morphe-patcher-visual/compare/v0.1.20...v0.1.21) (2026-11-29)


### Features

* **YouTube - Visual settings editor:** Colour settings open a colour picker in the editor's design, and the preview follows the colour live
* **YouTube - Visual settings editor:** Library / You bottom menu filter and Feed flyout menu filter list their menus' items as toggles, each drawn where it sits in its menu
* **YouTube - Visual settings editor:** Feed > Home is grouped under headings
* **YouTube - Visual settings editor:** Editor text is 10% larger, with controls kept at their size
* **YouTube - Visual settings editor:** Glass: toggles, option pills, tabs and the value wheel bend their words only while they move
* **YouTube - Visual settings editor:** About 30 stories redrawn to match Morphe's code (Album cards, Loop count, Double-tap chapter skip, Autoplay in background and more)
* **YouTube - Visual settings editor:** Locked rows name the setting that unlocks them; rows with the same title say which screen they belong to


### Bug Fixes

* **YouTube - Visual settings editor:** No main menu flash when a card is opened right after Back (traced on the phone: the menu showed through for one frame)
* **YouTube - Visual settings editor:** Pictures in flex rows keep their shape (Artist cards and others)
* **YouTube - Visual settings editor:** Half phones fade over a shorter edge, and stories stay clear of the fade


# [0.1.20](https://github.com/desumax/morphe-patcher-visual/compare/v0.1.19...v0.1.20) (2026-11-29)


### Bug Fixes

* **YouTube - Visual settings editor:** No main menu flash when a card is tapped quickly after Back: the sliding screen hands over straight to the growing one
* **YouTube - Visual settings editor:** A quick tap after Back waits for the old screen to slide off and opens the card under your finger
* **YouTube - Visual settings editor:** The top bar fades in with the growing screen
* **YouTube - Visual settings editor:** The UI design toggle keeps its words after a Back swipe
* **YouTube - Visual settings editor:** A screen's bottom chips no longer blank as a Back swipe starts
* **YouTube - Visual settings editor:** A tap right after the Back key is no longer lost


# [0.1.19](https://github.com/desumax/morphe-patcher-visual/compare/v0.1.18...v0.1.19) (2026-11-28)


### Features

* **YouTube - Visual settings editor:** Morphe's questions (Spoof video streams, Change form factor) and simple dialogs (such as Videos hidden) open in the editor's design instead of a white box
* **YouTube - Visual settings editor:** Ambient mode and comments previews follow Morphe's code


### Bug Fixes

* **YouTube - Visual settings editor:** A card opened right after going back grows from its card, and the main menu no longer flashes over it
* **YouTube - Visual settings editor:** The locked sub-settings pill no longer blinks
* **YouTube - Visual settings editor:** Toggle colour glides melt into the resting pill instead of snapping at the end


# [0.1.18](https://github.com/desumax/morphe-patcher-visual/compare/v0.1.17...v0.1.18) (2026-11-28)


### Bug Fixes

* **YouTube - Visual settings editor:** A main menu card's screen grows from the card's own edges
* **YouTube - Visual settings editor:** Drag and drop settles in a corner, as in Morphe; no Off tag on settings that only prevent something
* **YouTube - Visual settings editor:** Morphe design uses Morphe Manager's colours
* **YouTube - Visual settings editor:** Outlines follow each part's own shape
* **YouTube - Visual settings editor:** Hiding a channel part locks the settings it contains
* **YouTube - Visual settings editor:** Comparisons keep the same position on every loop
* **YouTube - Visual settings editor:** Previews follow Morphe's code for Light strength, player overlay, slider ranges and Material You indicators
* **YouTube - Visual settings editor:** Wheels overshoot a little on flings and no longer flash after each change; they keep the full card height
* **YouTube - Visual settings editor:** Story messages step off dialogs and sheets instead of sitting on their edge
* **YouTube - Visual settings editor:** Remove viewer discretion dialog shows more of its phones, with its messages lower, under the dialog


# [0.1.17](https://github.com/desumax/morphe-patcher-visual/compare/v0.1.16...v0.1.17) (2026-11-26)


### Bug Fixes

* **YouTube - Visual settings editor:** Menu cards open without a pop or flash at the end (every card)
* **YouTube - Visual settings editor:** The top bar follows only your finger, so scrolling no longer hides and shows it by itself
* **YouTube - Visual settings editor:** Steadier scrolling: hiding or showing the top bar no longer restyles the whole page
* **YouTube - Visual settings editor:** No stray green glass block in SponsorBlock
* **YouTube - Visual settings editor:** A slow swipe start no longer pops the hold line or a hidden preview part into view


# [0.1.16](https://github.com/desumax/morphe-patcher-visual/compare/v0.1.15...v0.1.16) (2026-11-26)


### Features

* **YouTube - Visual settings editor:** Entering the redesign plays the leave motion backwards, and leaving is 15% faster
* **YouTube - Visual settings editor:** Navigation bar style is its own card above Glass navigation bar
* **YouTube - Visual settings editor:** Search within channel shows Morphe's icon and results sheet; the Off side goes to YouTube's results page
* **YouTube - Visual settings editor:** Open Shorts with: the Short grows from its tile into the chosen player
* **YouTube - Visual settings editor:** Dim while scrolling scrolls the page for real; Navigation bar animations plays four times with its tap
* **YouTube - Visual settings editor:** Subscribed channels bar shows four channels; Custom font file asks for TTF or OTF
* **YouTube - Visual settings editor:** New stories for the theme colours and Startup animation


### Bug Fixes

* **YouTube - Visual settings editor:** With Opaque navigation bar style, Glass navigation bar (locked) and Narrow navigation buttons stay visible
* **YouTube - Visual settings editor:** Long press to reorder playlist videos: the finger stays on the dragged row
* **YouTube - Visual settings editor:** Extra sentences removed from several stories


# [0.1.15](https://github.com/desumax/morphe-patcher-visual/compare/v0.1.14...v0.1.15) (2026-11-25)


### Features

* **YouTube - Visual settings editor:** Menu cards grow into their screen, and the menu from the back arrow settles with half the bounce
* **YouTube - Visual settings editor:** Value wheel stands upright beside the title, keeps the row height and turns at a speed set by its range
* **YouTube - Visual settings editor:** Disable new design pill is tighter and a softer red
* **YouTube - Visual settings editor:** Player controls background sits right after the three area boxes, Player menu toggles are grouped, and Shorts menu follows the preview order
* **YouTube - Visual settings editor:** Show messages in YouTube snackbar plays three times, faster
* **YouTube - Visual settings editor:** Copy timestamp by default: each side keeps its link, and the time sits above the seekbar
* **YouTube - Visual settings editor:** Hands in every story are sized from their phone, so none is too big on a small phone


### Bug Fixes

* **YouTube - Visual settings editor:** Back swipe from Navigation shows the card menu once, with no second pop-in, ghost or text resize
* **YouTube - Visual settings editor:** Leaving the redesign for YouTube's settings fades out instead of flashing white
* **YouTube - Visual settings editor:** Miscellaneous: the top bar follows only your finger
* **YouTube - Visual settings editor:** Edit video effects and other code values open in Morphe instead of showing garbled chips
* **YouTube - Visual settings editor:** Show messages in YouTube snackbar no longer clips its right side
* **YouTube - Visual settings editor:** Menu cards fit their longest line in the web view too
* **YouTube - Visual settings editor:** Video action bar layout: the finger stays on the action bar while the page scrolls back to its top


# [0.1.14](https://github.com/desumax/morphe-patcher-visual/compare/v0.1.13...v0.1.14) (2026-11-25)


### Features

* **YouTube - Visual settings editor:** Number settings turn on a 3D wheel; tap the middle or double tap to type the value in a pill above the keyboard
* **YouTube - Visual settings editor:** Settings are grouped in location boxes (Top, Middle, Bottom area and more) for Player controls, Shorts, Comments, Player menu, Description, Channel and Seekbar
* **YouTube - Visual settings editor:** The Glass navigation bar preview is drawn like the real bar, and Navigation buttons without labels has its preview
* **YouTube - Visual settings editor:** Shorts icon style shows the chosen icon set
* **YouTube - Visual settings editor:** Popups, dropdowns and Import / export grow from the button you tap
* **YouTube - Visual settings editor:** Flying comments stories follow your Display area, font size and duration; slider comparisons follow the slider live
* **YouTube - Visual settings editor:** Return YouTube Dislike feed likes, estimated likes and connection alerts show what they do
* **YouTube - Visual settings editor:** Show messages in YouTube snackbar redrawn from Morphe's code
* **YouTube - Visual settings editor:** Action bar buttons sit two to a line; Comments carousel filter names are toggles
* **YouTube - Visual settings editor:** Glass is switched off for good on weak devices after a longer check


### Bug Fixes

* **YouTube - Visual settings editor:** The green outline of a part is never cut at the top or bottom
* **YouTube - Visual settings editor:** In landscape the screen menu keeps its card size and popups fit
* **YouTube - Visual settings editor:** The Shorts menu no longer restarts its opening animation; Download in Shorts menu is in that same menu
* **YouTube - Visual settings editor:** About is no longer listed under Shorts
* **YouTube - Visual settings editor:** The 'Pull up for precise seeking' pill no longer stays on screen in other seekbar settings
* **YouTube - Visual settings editor:** Menu cards show their longest line in full ('Seekbar & gestures', 'Flying comments')
* **YouTube - Visual settings editor:** The tour button steps through the tour in order
* **YouTube - Visual settings editor:** The text caret no longer shows over the preview
* **YouTube - Visual settings editor:** Copy timestamp by default, Resuming on startup and Spoof app version drop their extra sentences

# [0.1.13](https://github.com/desumax/visual-settings-editor/releases/tag/v0.1.13) (2026-11-25)


### Features

* **YouTube - Visual settings editor:** The web view's screen menu matches the app: Reset order in the top bar, grouped cards fill the menu without scrolling, no card marked before one is opened, closing a search started on the menu goes back to it
* **YouTube - Visual settings editor:** Disable choices sit last in every SponsorBlock section and turn grey when picked
* **YouTube - Visual settings editor:** New previews for Quick actions top margin, Select text of descriptions and posts, Search comments and Comments carousel filter
* **YouTube - Visual settings editor:** Ten Flying comments settings get their own preview; the rest no longer flash the whole preview
* **YouTube - Visual settings editor:** Display area, Comment font size and Travel duration in portrait appear below Separate settings for portrait, which now has a lock
* **YouTube - Visual settings editor:** Morphe settings show only the Visual settings editor switch above About (the Open visual editor row did nothing)


### Bug Fixes

* **YouTube - Visual settings editor:** Return YouTube Dislike off shows the dislike count as a hidden part with its red outline (it left a small green square)
* **YouTube - Visual settings editor:** Video action bar layout and Like and Subscribe glow scroll the preview to the action bar when you're scrolled down
* **YouTube - Visual settings editor:** A hidden part pulses on its own instead of its whole row ('Create a Short' button)
* **YouTube - Visual settings editor:** Minimal comments button, Sanitize highlighted search links and Search comments drop their extra white sentences


# [0.1.12](https://github.com/desumax/morphe-patcher-visual/compare/visual-editor-test-11...visual-editor-test-12) (2026-11-24)


### Features

* **YouTube - Visual settings editor:** The grouped card menu fits the screen without scrolling
* **YouTube - Visual settings editor:** Reset order sits in the top bar beside the title
* **YouTube - Visual settings editor:** Closing search opened from the menu goes back to the menu
* **YouTube - Visual settings editor:** No card is marked as selected on first open
* **YouTube - Visual settings editor:** Hidden parts fade out with their red outline, no leftover red line
* **YouTube - Visual settings editor:** Comparisons open in their final shape, with labels already in place
* **YouTube - Visual settings editor:** Scrolling is 20% less sensitive, with the phone's own fling feel
* **YouTube - Visual settings editor:** The glass is 30% softer everywhere
* **YouTube - Visual settings editor:** The screen menu is 15% darker


### Bug Fixes

* **YouTube - Visual settings editor:** Morphe Manager shows each release's changes (it showed the same one-line text every time)


# [0.1.11](https://github.com/desumax/morphe-patcher-visual/compare/visual-editor-test-10...visual-editor-test-11) (2026-11-24)


### Features

* **YouTube - Visual settings editor:** The two phones of a comparison stay level whatever their labels (Play next in queue type moved up and down between options)
* **YouTube - Visual settings editor:** The top bar always comes back at the top of the list (it could stay hidden after Show on Mute button until a small scroll down and up)
* **YouTube - Visual settings editor:** The list stretches half as far past its ends
* **YouTube - Visual settings editor:** Opening a screen from the card menu shows only that screen (the last one's preview frame flashed first)
* **YouTube - Visual settings editor:** With screens not grouped, each menu card is one compact row in Morphe's order
* **YouTube - Visual settings editor:** Comparison labels fit from the first moment of each round (six comparisons stuck out briefly)
* **YouTube - Visual settings editor:** A glide's travelling colour keeps the glass edge of the part it lands on, and the part's own fill takes over in the same frame (no grey fade or label flash at the end)


### Bug Fixes

* **YouTube - Visual settings editor:** A back swipe that is started and then let go no longer flashes the screen or leaves a see-through menu fading over it
* **YouTube - Visual settings editor:** The regular Morphe list no longer shows for a moment before the visual editor opens
* **YouTube - Visual settings editor:** Only delay with Bluetooth audio pills no longer overlap on small phones


### Performance Improvements

* **YouTube - Visual settings editor:** Popups open and close 1.5x as fast


# [0.1.10](https://github.com/desumax/morphe-patcher-visual/compare/visual-editor-test-9...visual-editor-test-10) (2026-11-24)


### Features

* **YouTube - Visual settings editor:** iOS-like feel in every design: springy presses and glides, popups grow out of the tapped button, lists stretch at their ends, the back swipe follows your finger, light system haptics
* **YouTube - Visual settings editor:** Smoother entry: Morphe settings stay visible while the editor loads, then it rises in as one motion
* **YouTube - Visual settings editor:** Import / Export works like Morphe's own dialog, and values refresh after it
* **YouTube - Visual settings editor:** Settings Morphe edits with its own picker (button order, file and folder pickers) open Morphe's editor instead of a text field
* **YouTube - Visual settings editor:** Search understands the words people type (hyphens, word endings, swipe / pull / slide / drag)
* **YouTube - Visual settings editor:** A search result for a Morphe screen opens that screen's tab
* **YouTube - Visual settings editor:** Morphe design uses the Glass card list
* **YouTube - Visual settings editor:** Comparisons start at once; 104 of them show only the part of the screen they are about, drawn larger
* **YouTube - Visual settings editor:** New and redrawn stories: Post buttons layout, Narrow navigation buttons, pinch-to-zoom, Shorts, feeds, Like and Subscribe glow, Downloads and more
* **YouTube - Visual settings editor:** The redesign needs WebView (Chromium) 138 or newer; older WebViews get the regular Morphe list


### Bug Fixes

* **YouTube - Visual settings editor:** Importing settings no longer switches the redesign off or brings up Morphe's own restart dialog
* **YouTube - Visual settings editor:** An import no longer overwrites Morphe's internal state (an old player script hash stopped every video)
* **YouTube - Visual settings editor:** Tab and toggle glides end without a pop, and glass pills keep their rim
* **YouTube - Visual settings editor:** Many animation fixes: seekbar thumb, overlapping previews, jumping parts, clipped and shifting stories


### Performance Improvements

* **YouTube - Visual settings editor:** Tabs and options glide smoothly on the phone even while a new screen is drawn
* **YouTube - Visual settings editor:** Popups grow from the tapped button on the compositor; quicker comparisons and stories


# [0.1.9](https://github.com/desumax/morphe-patcher-visual/compare/visual-editor-test-1...visual-editor-test-9) (2026-11-24)


### Features

* **YouTube - Visual settings editor:** The editor is the designed live preview, running inside Morphe settings on a full-screen card menu with predictive back
* **YouTube - Visual settings editor:** Values, titles, list choices, defaults and availability come live from your Morphe build; only settings with a row in your Morphe list are shown
* **YouTube - Visual settings editor:** Morphe's action rows work in the editor (import / export, export logs, links)
* **YouTube - Visual settings editor:** Save for later: changes that need a restart are kept, and the next visit offers Apply and restart, Reset or Continue
* **YouTube - Visual settings editor:** Three UI designs (Original, Morphe, Liquid Glass) with automatic device tiers
* **YouTube - Visual settings editor:** Redesigned group cards, locked settings with an unlock animation, gliding option pills and toggles
* **YouTube - Visual settings editor:** Side-by-side comparisons and animations for most settings, reorganised by where they act
* **YouTube - Visual settings editor:** Renamed Morphe settings keep their preview; new list values show plainly
* **YouTube - Visual settings editor:** Disable new design button in the screen menu; "Redesign unsupported on this device" when the WebView can't run it


### Bug Fixes

* **YouTube - Visual settings editor:** The patch never makes patching fail; it only logs a warning when Morphe settings are missing
* **YouTube - Visual settings editor:** Changes are no longer undone by Morphe's forced restart when settings close
* **YouTube - Visual settings editor:** A greyed-out setting can't be changed, and a failed read opens the regular Morphe list instead
* **YouTube - Visual settings editor:** Settings without a row (deprecated, internal) stay out of the editor
* **YouTube - Visual settings editor:** Setting titles no longer carry Morphe's invisible new-setting marker
* **YouTube - Visual settings editor:** Many animation fixes: autoplay, loop count, quality priority, toolbar tabs, menus, fullscreen, captions


### Performance Improvements

* **YouTube - Visual settings editor:** Lighter scrolling and redraws, cheaper glass rendering, faster unlock and glides

<!--
About this file: Changes of each release, newest first, as Morphe Manager shows them. New entries are written by
the release workflow (semantic-release) from the commit messages: `feat:` lines become Features,
`fix:` lines Bug Fixes, `perf:` lines Improvements.

0.1.13 is the first release from this repository. Tests 1 to 12 and 0.1.14 to 0.1.22 were built in the earlier
repository (desumax/morphe-patcher-visual), and their entries link there.
The release workflow adds each new entry at the very top, so nothing else goes above the entries.
-->

# Figma Implementation Coverage

This file is the handoff checklist for the Bigbookshelf TV redesign. It mirrors
`tests/figma-frame-map.js`, which is the regression-enforced source of truth for
Figma frame coverage decisions.

Figma source:

- File: Bigbookshelf - TV App Design
- Key: `Kc9RYvOKHuuiKmajmaGFLn`
- Snapshot version used for this pass: `2371014250860220877`
- Last modified: `2026-06-30T23:41:45Z`
- URL: https://www.figma.com/design/Kc9RYvOKHuuiKmajmaGFLn/Bigbookshelf-%E2%80%94-TV-App-Design?node-id=42-1608

## Regression Contract

- App page crawl: add app pages to `tests/routes.js`.
- D-pad coverage: `tests/07-dpad-navigation.spec.js` iterates `tests/routes.js`.
- Visual crawl: `tests/screenshots.spec.js` iterates `tests/routes.js` and writes route screenshots to `screenshots/routes/`.
- Page permutation guard: `tests/08-figma-coverage.spec.js` verifies every Nuxt page file has a representative shared crawl route.
- Figma coverage map: add every Figma frame to `tests/figma-frame-map.js` with `covered`, `partial`, or `planned`.
- Coverage guard: `tests/08-figma-coverage.spec.js` fails if a route-mapped Figma frame points at a missing route or if a frame has no explicit coverage decision.
- Legacy modal guard: `tests/07-dpad-navigation.spec.js` opens legacy `modals-modal` surfaces and asserts first actionable row focus, D-pad row movement where the surface has multiple rows, and no remote-unreachable click targets.

## Current Status

Core route frames are mapped to app routes and covered by both the D-pad route
crawl and the route screenshot crawl. Overlay, modal, state, focus, and component
library frames are explicitly tracked in `tests/figma-frame-map.js`; every frame
currently has an explicit covered implementation path plus regression evidence.
The shared crawl also includes the root redirect plus representative
query-driven library filters for author, narrator, tag, and genre entry points.
PAT-backed Figma Console reads on 2026-07-02 confirmed the file inventory still
matches the same snapshot version and top-level canvas/frame map.
The `Settings` frame (`46:2879`) was also read through the Figma Console PAT path;
its exported reference lives at `E:\Temp\bigbookshelf-figma-refs\settings-figma.png`,
the current app capture is `screenshots/routes/16-settings.png`, and
`tests/screenshots.spec.js` locks the topbar, row, and switch geometry to that
frame.
The `Stats` frame (`46:2953`) was read the same way; its exported reference lives
at `E:\Temp\bigbookshelf-figma-refs\stats-figma.png`, the current app capture is
`screenshots/routes/17-stats.png`, and regression coverage now locks the summary,
chart, sessions panel, and D-pad recent-session flow.
The `Logs` frame (`46:3072`) was read through the same Figma Console PAT path; its
exported reference lives at `E:\Temp\bigbookshelf-figma-refs\logs-figma.png`, the
current app capture is `screenshots/routes/25-logs.png`, and regression coverage
now locks the authenticated topbar, compact action chips, dense log table spacing,
and D-pad action-menu flow.
The `Downloads` frame (`46:3191`) was read through the same Figma Console PAT
path; its exported reference lives at
`E:\Temp\bigbookshelf-figma-refs\downloads-figma.png`, the current app capture is
`screenshots/routes/19-downloads.png`, and regression coverage now locks the
authenticated topbar, downloaded-list header, 1792x90 row geometry, status pill,
and row-to-local-media D-pad flow.
The `Connect - Login` frame (`46:3422`) was read through the same Figma Console
PAT path; its exported reference lives at
`E:\Temp\bigbookshelf-figma-refs\connect-figma.png`, the current app capture is
`screenshots/05-connect-focused.png`, and regression coverage now locks the
saved-server rows, sign-in field geometry, remember-me control, and TV keyboard
entry path without native-input focus on D-pad hover.

The highest-priority remaining gaps are:

- `Modal - Sign Out Confirm`: covered by `components/modals/ConfirmModal.vue`, the drawer sign-out flow, a D-pad confirmation test, and `screenshots/08-sign-out-confirm.png`.
- `Stats`: covered by the Figma panel layout in `pages/stats.vue`, richer mocked listening-stat fixtures, `tests/screenshots.spec.js` panel geometry, `tests/07-dpad-navigation.spec.js` recent-session D-pad navigation, and `screenshots/routes/17-stats.png`.
- `Logs`: covered by the Figma table layout in `pages/logs.vue`, deterministic mocked log fixtures, `tests/screenshots.spec.js` Logs geometry, `tests/07-dpad-navigation.spec.js` action-bar D-pad navigation, and `screenshots/routes/25-logs.png`.
- `Downloads`: covered by the Figma downloaded-list layout in `pages/downloads.vue`, deterministic downloaded local-media fixtures, `tests/screenshots.spec.js` Downloads geometry, `tests/07-dpad-navigation.spec.js` row D-pad navigation, and `screenshots/routes/19-downloads.png`.
- `Player - Fullscreen`: covered by the PAT-read Figma frame contract, the TV-scoped player layout in `components/app/AudioPlayer.vue`, D-pad transport coverage, and `screenshots/09-player-fullscreen.png`.
- `Mini Player (Overlay)`: covered by the same mounted player fixture, full five-control TV transport coverage, and `screenshots/10-mini-player.png`.
- `Home - Loading`, `Home - Empty`, and `Home - Error`: covered by `components/bookshelf/HomeState.vue`, synthetic personalized API fixtures, D-pad focus-safety tests, and `screenshots/11-home-loading.png`, `screenshots/12-home-empty.png`, and `screenshots/13-home-error.png`.
- `Book Detail - Empty` and `Book Detail - Error`: covered by `components/item/BookDetailState.vue`, synthetic item API fixtures, D-pad focus-safety tests, and `screenshots/14-book-detail-empty.png` and `screenshots/15-book-detail-error.png`.
- `Player - Network Lost`: covered by `components/app/AudioPlayer.vue`, the offline playback fixture, D-pad recovery coverage, and `screenshots/16-player-network-lost.png`.
- `Screensaver`: covered by the TV idle screensaver in `components/app/AudioPlayer.vue`, a pinned playback fixture, D-pad dismiss-before-navigation coverage, and `screenshots/17-player-screensaver.png`.
- `Modal - On-Screen Keyboard`: covered by reusable `components/tv/OnScreenKeyboard.vue`, `components/tv/TextInputControl.vue`, the TV explicit-edit paths in `pages/connect.vue` and `pages/search.vue`, native-input hover guards, D-pad key-entry coverage, and `screenshots/18-on-screen-keyboard.png`.
- `Modal - Sleep Timer` and `Modal - Speed Picker`: covered by reusable `components/tv/ModalShell.vue`; the player sleep timer, settings sleep timer length, settings auto-rewind length, and playback speed implementations all have D-pad focus/close coverage plus `screenshots/19-sleep-timer.png` and `screenshots/20-speed-picker.png`.
- Legacy picker, bookmark, and player chapter modals: covered by the legacy modal guard against `components/modals/SelectLocalFolderModal.vue`, `components/modals/BookmarksModal.vue`, `components/modals/ChaptersModal.vue`, and the shared `components/modals/Modal.vue` shell ordering contract.
- Item options and item details: covered by reusable TV modal primitives in `components/modals/ItemMoreMenuModal.vue` and `components/modals/ItemDetailsModal.vue`, using `components/tv/ModalShell.vue`, `components/tv/ListRow.vue`, and `components/tv/Button.vue`; regression coverage opens the real book detail action path and verifies D-pad focus plus unreachable-clickable safety.
- `Modal - Add to Playlist`: covered by the TV-specific shell in `components/modals/playlists/AddCreateModal.vue`, playlist-row D-pad focus coverage, and `screenshots/21-add-to-playlist.png`.
- `Modal - Sort & Filter`: covered by reusable `components/modals/SortFilterSheet.vue`, the TV toolbar entry path, D-pad column/selection coverage, and `screenshots/22-sort-filter.png`.
- `Focus - Book Card`, `Focus - Dropdown`, `Focus - TextInput`, and `Focus - Toggle`: covered by reusable component contracts in `components/cards/LazyBookCard.vue`, `components/ui/Dropdown.vue`, `components/tv/TextInputControl.vue`, `components/tv/SettingsRow.vue`, `components/ui/ToggleSwitch.vue`, `assets/webos.css`, `tests/01-connect.spec.js`, and `tests/07-dpad-navigation.spec.js`.
- `Cover Variants`: covered by TV shelf sizing in `components/bookshelf/Shelf.vue` and `components/bookshelf/LazyBookshelf.vue`; tests assert 200x300 portrait cards and 200x200 square cards.
- `Navigation Flow`: covered by `tests/routes.js`, the full D-pad route crawl, and the full screenshot route crawl.
- `Components - Library`: covered by reusable TV primitives in `components/tv/Button.vue`, `components/tv/ListRow.vue`, `components/tv/SettingsRow.vue`, and `components/tv/ModalShell.vue`, settings timer picker implementations in `components/modals/SleepTimerLengthModal.vue` and `components/modals/AutoSleepTimerRewindLengthModal.vue`, the reusable toggle in `components/ui/ToggleSwitch.vue`, item modal implementations in `components/modals/ItemMoreMenuModal.vue` and `components/modals/ItemDetailsModal.vue`, Vue Toastification TV shell styling in `plugins/toast.js` plus `assets/webos.css`, and the Figma component primitive contract tests in `tests/07-dpad-navigation.spec.js`.

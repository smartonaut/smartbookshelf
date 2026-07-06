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

## Screen Checklist

`Pixel-perfect` means the frame is backed by Figma-read geometry plus screenshot
and/or D-pad regression coverage. `Covered` means the route or component is in
the shared crawl and has an explicit manifest decision, but still needs stricter
node-level geometry locking before it should be called pixel-perfect. `Native
substitution` means the Figma concept is intentionally replaced with the
webOS/Tizen platform primitive.

| Area | Screens / frames | Status | Remaining work |
| --- | --- | --- | --- |
| Core routes | Home - Bookshelf, Book Detail, Settings, Stats, Logs | Pixel-perfect | None known |
| Library routes | Authors, Series, Collections, Playlists, Collection Detail, Playlist Detail | Pixel-perfect | None known |
| Utility routes | Downloads, Downloading, Account, Connect - Login, Search, Add Podcast | Pixel-perfect | None known |
| Local media routes | Local Media, Media Item, Episode Detail | Pixel-perfect | None known |
| Player overlays | Player - Fullscreen, Mini Player | Pixel-perfect | None known |
| App overlays | Side Drawer, Navigation Flow | Pixel-perfect | None known |
| Empty/error states | Home Loading/Empty/Error, Book Detail Empty/Error, Player Network Lost, Screensaver | Pixel-perfect | None known |
| TV modals | Add to Playlist, Sign Out Confirm, Sort & Filter, Sleep Timer, Speed Picker | Pixel-perfect | None known |
| Legacy modals | Folder picker, bookmarks, chapters, item options/details | Covered | Keep regression guarded; not separate Figma screen frames |
| Text entry | Figma On-Screen Keyboard | Native substitution | Use native webOS/Tizen keyboard only; D-pad hover must not focus inputs |
| Focus primitives | Book Card, Dropdown, TextInput, Toggle | Pixel-perfect | None known |
| Component primitives | Components - Library, Cover Variants | Covered | Primitive contract coverage; not a route-level pixel-perfect claim |

Open Figma inventory gaps: none as of this pass. Rows still marked `Covered`
are legacy modal or component-primitive contracts rather than route-level
pixel-perfect screen claims. Known intentional differences: the removed custom
keyboard is replaced by native platform input, and browser font metrics can
differ by a few pixels from Figma text-box widths while preserving the frame
geometry and spacing.

## Current Status

Core route frames are mapped to app routes and exercised by both the D-pad route
crawl and the route screenshot crawl. Overlay, modal, state, focus, and component
library frames are explicitly tracked in `tests/figma-frame-map.js`; each frame
has covered regression evidence or an explicit native-platform substitution.
The shared crawl also includes the root redirect plus representative
query-driven library filters for author, narrator, tag, and genre entry points.
PAT-backed Figma Console structure reads confirmed the file inventory still
matches snapshot version `2371014250860220877`: 6 design canvases and 43 named
screen/component/flow frames. `tests/figma-frame-map.js` tracks all 43 frames;
the only extra top-level object in the Figma file is a small rectangle on the
Flow canvas, not a screen frame.
The `Settings` frame (`46:2879`) was also read through the Figma Console PAT path;
its exported reference lives at `E:\Temp\bigbookshelf-figma-refs\settings-figma.png`,
the current app capture is `screenshots/routes/16-settings.png`, and
`tests/screenshots.spec.js` locks the topbar, row, and switch geometry to that
frame.
The foundational route frames now have explicit manifest evidence too:
`Home - Bookshelf` (`42:1613`) is covered by the bookshelf route crawl and shelf
components, `Book Detail` (`42:1933`) by the item route crawl and item modal
coverage, `Local Media` (`46:4034`) by both local-folder routes plus strict
folder-grid geometry, `Media Item` (`46:4090`) by the local media item route
plus strict media-item panel geometry, and `Episode Detail` (`49:4538`) by the
podcast episode route plus strict art/content/chapter/action geometry.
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
The `Downloading` frame (`46:3297`) was read through the same Figma Console PAT
path; regression coverage now locks the 1792x140 active-download row shells,
three-row spacing, active-download header, deterministic downloader fixtures,
and row-to-server-item D-pad flow with `screenshots/21-downloading-active.png`
plus `screenshots/routes/20-downloading.png`.
The `Authors` frame (`46:3632`) was read through the same Figma Console PAT path;
regression coverage now locks the route-scoped 48x96 toolbar, 1824x880 wrapped
author grid, 246x280 reusable TV author cards, deterministic 21-author fixture,
and toolbar-to-grid D-pad route flow with `screenshots/22-authors-grid.png` plus
`screenshots/routes/11-authors.png`.
The `Collections` and `Playlists` frames (`46:3926`, `46:3984`) were read
through the same Figma Console PAT path; regression coverage now locks the
toolbar-free 48x96 count label, 1824x70 reusable entity list rows, 8px row
spacing, deterministic collection/playlist fixtures, and row-to-detail D-pad
flows with `screenshots/23-collections-list.png`,
`screenshots/24-playlists-list.png`, `screenshots/routes/07-collections.png`,
and `screenshots/routes/09-playlists.png`.
The `Playlist` detail frame (`46:3785`) was read through the same Figma Console
PAT path; regression coverage now locks the Road Trip 2026 title/meta block,
1824x60 compact playlist rows, active-row focus behavior, deterministic 8-item
playlist fixture, and row-to-item D-pad flow with
`screenshots/26-playlist-detail.png` plus
`screenshots/routes/10-playlist-detail.png`.
The `Collection` detail frame (`46:3738`) was read through the same Figma
Console PAT path; regression coverage now locks the 1824x340 two-shelf band
layout, 140x220 cover positions, deterministic 12-book Sci-Fi collection
fixture, and cover-to-item D-pad flow with `screenshots/27-collection-detail.png`
plus `screenshots/routes/08-collection-detail.png`.
The `Connect - Login` frame (`46:3422`) was read through the same Figma Console
PAT path; its exported reference lives at
`E:\Temp\bigbookshelf-figma-refs\connect-figma.png`, the current app capture is
`screenshots/05-connect-focused.png`, and regression coverage now locks the
saved-server rows, sign-in field geometry, remember-me control, and native
webOS/Tizen input entry without native-input focus on D-pad hover.
The `Account` frame (`46:3351`) was read through the same Figma Console PAT
path; its exported reference lives at
`E:\Temp\bigbookshelf-figma-refs\account-figma.png`, the current app capture is
`screenshots/routes/18-account.png`, and regression coverage now locks the
profile card, stat cards, quick-action row, permissions panel, and D-pad route
movement into Settings plus sign-out back to Connect.
The `Search` frame (`46:3472`) was read through the same Figma Console PAT path;
the current populated app capture is `screenshots/20-search-results.png`, and
regression coverage now locks the focused TV search field, Figma result-section
ordering, 1824x72 row geometry, and explicit native-input entry without
keyboard-on-hover behavior.
The `Add Podcast` route (`46:4126`) now has a TV-native search/review/import
flow in `pages/bookshelf/add-podcast.vue`, deterministic podcast search fixtures,
`screenshots/28-add-podcast.png`, `screenshots/routes/12-add-podcast.png`, and
D-pad coverage proving result navigation, review toggles, submit routing, and
native input focus-on-OK behavior. Figma Console PAT reads confirmed node
`46:4126`; the exported reference is
`E:\Temp\bigbookshelf-figma-refs\add-podcast-figma.png`, and
`tests/screenshots.spec.js` now locks the 1600x920 card, 1504x56 search field,
four 112x112 result tiles, and topbar breadcrumb layout.

Covered implementation notes:

- `Modal - Sign Out Confirm`: covered by `components/modals/ConfirmModal.vue`, the drawer sign-out flow, a D-pad confirmation test, and `screenshots/08-sign-out-confirm.png`.
- `Stats`: covered by the Figma panel layout in `pages/stats.vue`, richer mocked listening-stat fixtures, `tests/screenshots.spec.js` panel geometry, `tests/07-dpad-navigation.spec.js` recent-session D-pad navigation, and `screenshots/routes/17-stats.png`.
- `Logs`: covered by the Figma table layout in `pages/logs.vue`, deterministic mocked log fixtures, `tests/screenshots.spec.js` Logs geometry, `tests/07-dpad-navigation.spec.js` action-bar D-pad navigation, and `screenshots/routes/25-logs.png`.
- `Downloads`: covered by the Figma downloaded-list layout in `pages/downloads.vue`, deterministic downloaded local-media fixtures, `tests/screenshots.spec.js` Downloads geometry, `tests/07-dpad-navigation.spec.js` row D-pad navigation, and `screenshots/routes/19-downloads.png`.
- `Downloading`: covered by the Figma active-download layout in `pages/downloading.vue`, deterministic active downloader fixtures, `tests/screenshots.spec.js` Downloading geometry, `tests/07-dpad-navigation.spec.js` active-row D-pad navigation, `screenshots/21-downloading-active.png`, and `screenshots/routes/20-downloading.png`.
- `Authors`: covered by the Figma grid layout in `pages/bookshelf/authors.vue`, reusable `components/cards/TvAuthorCard.vue`, deterministic author fixtures, `tests/screenshots.spec.js` Authors geometry, `tests/07-dpad-navigation.spec.js` Authors TV navigation, `screenshots/22-authors-grid.png`, and `screenshots/routes/11-authors.png`.
- `Series`, `Collections`, and `Playlists`: covered by the Figma list layout in `components/bookshelf/TvEntityList.vue`, deterministic series/collection/playlist fixtures, `tests/screenshots.spec.js` list geometry, `tests/07-dpad-navigation.spec.js` entity-list TV navigation, `screenshots/25-series-list.png`, `screenshots/23-collections-list.png`, `screenshots/24-playlists-list.png`, `screenshots/routes/05-series.png`, `screenshots/routes/07-collections.png`, and `screenshots/routes/09-playlists.png`.
- `Collection Detail`: covered by the Figma shelf-band layout in `pages/collection/_id.vue`, deterministic Sci-Fi collection fixtures, `tests/screenshots.spec.js` Collection Detail geometry, `tests/07-dpad-navigation.spec.js` Collection Detail TV navigation, `screenshots/27-collection-detail.png`, and `screenshots/routes/08-collection-detail.png`.
- `Playlist Detail`: covered by the Figma compact list layout in `pages/playlist/_id.vue`, deterministic Road Trip playlist fixtures, `tests/screenshots.spec.js` Playlist Detail geometry, `tests/07-dpad-navigation.spec.js` Playlist Detail TV navigation, `screenshots/26-playlist-detail.png`, and `screenshots/routes/10-playlist-detail.png`.
- `Search`: covered by the Figma result-list layout in `pages/search.vue`, reusable TV native text input primitives, deterministic search fixtures, `tests/screenshots.spec.js` Search geometry, `tests/07-dpad-navigation.spec.js` Search native-input navigation, and `screenshots/20-search-results.png`.
- `Add Podcast`: covered by the PAT-read Figma frame, TV search/review/import flow in `pages/bookshelf/add-podcast.vue`, deterministic podcast fixtures, `tests/screenshots.spec.js` Add Podcast geometry, `tests/07-dpad-navigation.spec.js` Add Podcast TV navigation, `screenshots/28-add-podcast.png`, and `screenshots/routes/12-add-podcast.png`.
- `Local Media`, `Media Item`, and `Episode Detail`: covered by Figma-read TV layouts in `pages/localMedia/folders/index.vue`, `pages/localMedia/folders/_id.vue`, `pages/localMedia/item/_id.vue`, and `pages/item/_id/_episode/index.vue`; deterministic local/podcast fixtures; strict `tests/screenshots.spec.js` geometry locks for folder grids, the 1760x800 media-item panel, episode art/content/chapter/action positions; local grid D-pad coverage; and `screenshots/routes/21-local-folders.png`, `screenshots/routes/22-local-folder-detail.png`, `screenshots/routes/23-local-media-item.png`, and `screenshots/routes/14-episode-detail.png`.
- `Player - Fullscreen`: covered by the PAT-read Figma frame contract, the TV-scoped player layout in `components/app/AudioPlayer.vue`, D-pad transport coverage, and `screenshots/09-player-fullscreen.png`.
- `Mini Player (Overlay)`: covered by the same mounted player fixture, full five-control TV transport coverage, and `screenshots/10-mini-player.png`.
- `Home - Loading`, `Home - Empty`, and `Home - Error`: covered by `components/bookshelf/HomeState.vue`, synthetic personalized API fixtures, D-pad focus-safety tests, and `screenshots/11-home-loading.png`, `screenshots/12-home-empty.png`, and `screenshots/13-home-error.png`.
- `Book Detail - Empty` and `Book Detail - Error`: covered by `components/item/BookDetailState.vue`, synthetic item API fixtures, D-pad focus-safety tests, and `screenshots/14-book-detail-empty.png` and `screenshots/15-book-detail-error.png`.
- `Player - Network Lost`: covered by `components/app/AudioPlayer.vue`, the offline playback fixture, D-pad recovery coverage, and `screenshots/16-player-network-lost.png`.
- `Screensaver`: covered by the TV idle screensaver in `components/app/AudioPlayer.vue`, a pinned playback fixture, D-pad dismiss-before-navigation coverage, and `screenshots/17-player-screensaver.png`.
- `Modal - On-Screen Keyboard`: intentionally superseded by the platform native webOS/Tizen keyboard. Coverage now lives in `components/tv/TextInputControl.vue`, `pages/connect.vue`, `pages/search.vue`, and `pages/bookshelf/add-podcast.vue`; tests assert D-pad hover does not focus inputs, OK/click does focus the native input, Back/Escape returns focus to the TV proxy, and no custom `tv-keyboard-modal` is launched.
- `Modal - Sleep Timer` and `Modal - Speed Picker`: covered by reusable `components/tv/ModalShell.vue`; the player sleep timer, settings sleep timer length, settings auto-rewind length, and playback speed implementations all have D-pad focus/close coverage plus `screenshots/19-sleep-timer.png` and `screenshots/20-speed-picker.png`.
- Legacy picker, bookmark, and player chapter modals: covered by the legacy modal guard against `components/modals/SelectLocalFolderModal.vue`, `components/modals/BookmarksModal.vue`, `components/modals/ChaptersModal.vue`, and the shared `components/modals/Modal.vue` shell ordering contract.
- Item options and item details: covered by reusable TV modal primitives in `components/modals/ItemMoreMenuModal.vue` and `components/modals/ItemDetailsModal.vue`, using `components/tv/ModalShell.vue`, `components/tv/ListRow.vue`, and `components/tv/Button.vue`; regression coverage opens the real book detail action path and verifies D-pad focus plus unreachable-clickable safety.
- `Modal - Add to Playlist`: covered by the TV-specific shell in `components/modals/playlists/AddCreateModal.vue`, playlist-row D-pad focus coverage, and `screenshots/21-add-to-playlist.png`.
- `Modal - Sort & Filter`: covered by reusable `components/modals/SortFilterSheet.vue`, the TV toolbar entry path, D-pad column/selection coverage, and `screenshots/22-sort-filter.png`.
- `Focus - Book Card`, `Focus - Dropdown`, `Focus - TextInput`, and `Focus - Toggle`: covered by reusable component contracts in `components/cards/LazyBookCard.vue`, `components/ui/Dropdown.vue`, `components/tv/TextInputControl.vue`, `components/tv/SettingsRow.vue`, `components/ui/ToggleSwitch.vue`, `assets/webos.css`, `tests/01-connect.spec.js`, and `tests/07-dpad-navigation.spec.js`.
- `Cover Variants`: covered by TV shelf sizing in `components/bookshelf/Shelf.vue` and `components/bookshelf/LazyBookshelf.vue`; tests assert 200x300 portrait cards and 200x200 square cards.
- `Navigation Flow`: covered by `tests/routes.js`, the full D-pad route crawl, and the full screenshot route crawl.
- `Components - Library`: covered by reusable TV primitives in `components/tv/Button.vue`, `components/tv/ListRow.vue`, `components/tv/SettingsRow.vue`, and `components/tv/ModalShell.vue`, settings timer picker implementations in `components/modals/SleepTimerLengthModal.vue` and `components/modals/AutoSleepTimerRewindLengthModal.vue`, the reusable toggle in `components/ui/ToggleSwitch.vue`, item modal implementations in `components/modals/ItemMoreMenuModal.vue` and `components/modals/ItemDetailsModal.vue`, Vue Toastification TV shell styling in `plugins/toast.js` plus `assets/webos.css`, and the Figma component primitive contract tests in `tests/07-dpad-navigation.spec.js`.

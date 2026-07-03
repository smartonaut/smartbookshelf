const FIGMA_FILE = {
  name: 'Bigbookshelf - TV App Design',
  key: 'Kc9RYvOKHuuiKmajmaGFLn',
  version: '2371014250860220877',
  lastModified: '2026-06-30T23:41:45Z',
  url: 'https://www.figma.com/design/Kc9RYvOKHuuiKmajmaGFLn/Bigbookshelf-%E2%80%94-TV-App-Design?node-id=42-1608'
}

const FIGMA_FRAMES = [
  {
    page: 'webOS - Core (v2)',
    nodeId: '42:1613',
    name: 'Home - Bookshelf',
    kind: 'route',
    status: 'covered',
    routeName: 'Bookshelf (library)'
  },
  { page: 'webOS - Core (v2)', nodeId: '42:1933', name: 'Book Detail', kind: 'route', status: 'covered', routeName: 'Book Detail' },
  {
    page: 'webOS - Core (v2)',
    nodeId: '42:1999',
    name: 'Player - Fullscreen',
    kind: 'overlay',
    status: 'covered',
    evidence: 'components/app/AudioPlayer.vue, tests/screenshots.spec.js player fullscreen overlay, and tests/07-dpad-navigation.spec.js fullscreen transport coverage'
  },
  { page: 'webOS - Core (v2)', nodeId: '46:2879', name: 'Settings', kind: 'route', status: 'covered', routeName: 'Settings' },
  {
    page: 'webOS - Core (v2)',
    nodeId: '46:2953',
    name: 'Stats',
    kind: 'route',
    status: 'covered',
    routeName: 'Stats',
    evidence: 'pages/stats.vue Figma panel layout, tests/screenshots.spec.js stats geometry, tests/07-dpad-navigation.spec.js Stats TV navigation, and screenshots/routes/17-stats.png'
  },
  {
    page: 'webOS - Core (v2)',
    nodeId: '46:3072',
    name: 'Logs',
    kind: 'route',
    status: 'covered',
    routeName: 'Logs',
    evidence: 'pages/logs.vue Figma table layout, tests/screenshots.spec.js logs geometry, tests/07-dpad-navigation.spec.js Logs TV navigation, and screenshots/routes/25-logs.png'
  },
  {
    page: 'webOS - Core (v2)',
    nodeId: '46:3191',
    name: 'Downloads',
    kind: 'route',
    status: 'covered',
    routeName: 'Downloads',
    evidence: 'pages/downloads.vue Figma downloaded-list layout, deterministic downloaded local-media fixtures, tests/screenshots.spec.js Downloads geometry, tests/07-dpad-navigation.spec.js Downloads TV navigation, and screenshots/routes/19-downloads.png'
  },
  { page: 'webOS - Core (v2)', nodeId: '46:3297', name: 'Downloading', kind: 'route', status: 'covered', routeName: 'Downloading' },
  { page: 'webOS - Core (v2)', nodeId: '46:3351', name: 'Account', kind: 'route', status: 'covered', routeName: 'Account' },
  {
    page: 'webOS - Core (v2)',
    nodeId: '46:3422',
    name: 'Connect - Login',
    kind: 'route',
    status: 'covered',
    routeName: 'Connect',
    evidence: 'pages/connect.vue saved-server/login frame, tests/01-connect.spec.js login behavior and saved-server D-pad coverage, tests/screenshots.spec.js connect saved-server geometry, tests/07-dpad-navigation.spec.js Connect saved-server TV navigation, and screenshots/05-connect-focused.png'
  },
  { page: 'webOS - Core (v2)', nodeId: '46:3472', name: 'Search', kind: 'route', status: 'covered', routeName: 'Search' },
  {
    page: 'webOS - Core (v2)',
    nodeId: '46:3528',
    name: 'Side Drawer (Open)',
    kind: 'overlay',
    status: 'covered',
    evidence: 'tests/screenshots.spec.js side drawer open'
  },
  {
    page: 'webOS - Core (v2)',
    nodeId: '46:3582',
    name: 'Mini Player (Overlay)',
    kind: 'overlay',
    status: 'covered',
    evidence: 'components/app/AudioPlayer.vue, tests/screenshots.spec.js mini player overlay, and tests/07-dpad-navigation.spec.js mini transport coverage'
  },
  { page: 'webOS - Core (v2)', nodeId: '46:3632', name: 'Authors', kind: 'route', status: 'covered', routeName: 'Authors' },
  { page: 'webOS - Core (v2)', nodeId: '46:3738', name: 'Collection', kind: 'route', status: 'covered', routeName: 'Collection Detail' },
  { page: 'webOS - Core (v2)', nodeId: '46:3785', name: 'Playlist', kind: 'route', status: 'covered', routeName: 'Playlist Detail' },
  { page: 'webOS - Core (v2)', nodeId: '46:3860', name: 'Series', kind: 'route', status: 'covered', routeName: 'Series Detail' },
  { page: 'webOS - Core (v2)', nodeId: '46:3926', name: 'Collections', kind: 'route', status: 'covered', routeName: 'Collections' },
  { page: 'webOS - Core (v2)', nodeId: '46:3984', name: 'Playlists', kind: 'route', status: 'covered', routeName: 'Playlists' },
  { page: 'webOS - Core (v2)', nodeId: '46:4034', name: 'Local Media', kind: 'route', status: 'covered', routeName: 'Local Folders' },
  { page: 'webOS - Core (v2)', nodeId: '46:4090', name: 'Media Item', kind: 'route', status: 'covered', routeName: 'Local Media Item' },
  { page: 'webOS - Core (v2)', nodeId: '46:4126', name: 'Add Podcast', kind: 'route', status: 'covered', routeName: 'Add Podcast' },
  { page: 'webOS - Core (v2)', nodeId: '49:4538', name: 'Episode Detail', kind: 'route', status: 'covered', routeName: 'Episode Detail' },

  {
    page: 'webOS - States',
    nodeId: '42:2105',
    name: 'Home - Loading',
    kind: 'state',
    status: 'covered',
    evidence: 'components/bookshelf/HomeState.vue, tests/screenshots.spec.js home loading state, and tests/07-dpad-navigation.spec.js home state focus safety'
  },
  {
    page: 'webOS - States',
    nodeId: '42:2139',
    name: 'Home - Empty',
    kind: 'state',
    status: 'covered',
    evidence: 'components/bookshelf/HomeState.vue, tests/screenshots.spec.js home empty state, and tests/07-dpad-navigation.spec.js home state focus safety'
  },
  {
    page: 'webOS - States',
    nodeId: '42:2156',
    name: 'Home - Error',
    kind: 'state',
    status: 'covered',
    evidence: 'components/bookshelf/HomeState.vue, tests/screenshots.spec.js home error state, and tests/07-dpad-navigation.spec.js home state focus safety'
  },
  {
    page: 'webOS - States',
    nodeId: '49:4472',
    name: 'Book Detail - Empty',
    kind: 'state',
    status: 'covered',
    evidence: 'components/item/BookDetailState.vue, itemMode=empty mock fixture, tests/screenshots.spec.js book detail empty state, and tests/07-dpad-navigation.spec.js book detail state focus safety'
  },
  {
    page: 'webOS - States',
    nodeId: '49:4492',
    name: 'Book Detail - Error',
    kind: 'state',
    status: 'covered',
    evidence: 'components/item/BookDetailState.vue, itemMode=error mock fixture, tests/screenshots.spec.js book detail error state, and tests/07-dpad-navigation.spec.js book detail state focus safety'
  },
  {
    page: 'webOS - States',
    nodeId: '49:4525',
    name: 'Player - Network Lost',
    kind: 'state',
    status: 'covered',
    evidence: 'components/app/AudioPlayer.vue, offline hydratePlaybackSessionStore fixture, tests/screenshots.spec.js player network lost state, and tests/07-dpad-navigation.spec.js network lost recovery coverage'
  },
  {
    page: 'webOS - States',
    nodeId: '53:5230',
    name: 'Screensaver',
    kind: 'state',
    status: 'covered',
    evidence: 'components/app/AudioPlayer.vue TV idle screensaver, screensaver playback fixture, tests/screenshots.spec.js player screensaver state, and tests/07-dpad-navigation.spec.js screensaver dismissal coverage'
  },

  {
    page: 'webOS - Modals',
    nodeId: '43:2177',
    name: 'Modal - Add to Playlist',
    kind: 'modal',
    status: 'covered',
    evidence: 'components/tv/ModalShell.vue, components/modals/playlists/AddCreateModal.vue TV shell, tests/screenshots.spec.js add to playlist modal, and tests/07-dpad-navigation.spec.js add playlist D-pad coverage'
  },
  {
    page: 'webOS - Modals',
    nodeId: '43:2219',
    name: 'Modal - Sign Out Confirm',
    kind: 'modal',
    status: 'covered',
    evidence: 'components/modals/ConfirmModal.vue, components/app/SideDrawer.vue, tests/screenshots.spec.js sign out confirm modal, and tests/07-dpad-navigation.spec.js side drawer confirmation'
  },
  {
    page: 'webOS - Modals',
    nodeId: '43:2235',
    name: 'Modal - Sort & Filter',
    kind: 'modal',
    status: 'covered',
    evidence: 'components/tv/ModalShell.vue, components/modals/SortFilterSheet.vue, components/home/BookshelfToolbar.vue TV path, tests/screenshots.spec.js sort and filter sheet, and tests/07-dpad-navigation.spec.js sort/filter D-pad coverage'
  },
  {
    page: 'webOS - Modals',
    nodeId: '48:4200',
    name: 'Modal - Sleep Timer',
    kind: 'modal',
    status: 'covered',
    evidence: 'components/tv/ModalShell.vue, components/modals/SleepTimerModal.vue, components/modals/SleepTimerLengthModal.vue, components/modals/AutoSleepTimerRewindLengthModal.vue, tests/screenshots.spec.js sleep timer modal, and tests/07-dpad-navigation.spec.js sleep timer D-pad coverage'
  },
  {
    page: 'webOS - Modals',
    nodeId: '48:4202',
    name: 'Modal - Speed Picker',
    kind: 'modal',
    status: 'covered',
    evidence: 'components/tv/ModalShell.vue, components/modals/PlaybackSpeedModal.vue, tests/screenshots.spec.js speed picker modal, and tests/07-dpad-navigation.spec.js speed picker D-pad coverage'
  },
  {
    page: 'webOS - Modals',
    nodeId: '50:5123',
    name: 'Modal - On-Screen Keyboard',
    kind: 'modal',
    status: 'covered',
    evidence: 'components/tv/OnScreenKeyboard.vue, pages/connect.vue TV explicit-edit integration, tests/screenshots.spec.js on-screen keyboard modal, tests/01-connect.spec.js keyboard behavior, and tests/07-dpad-navigation.spec.js connect keyboard D-pad coverage'
  },

  {
    page: 'webOS - Focus',
    nodeId: '43:2289',
    name: 'Focus - Book Card',
    kind: 'focus',
    status: 'covered',
    evidence: 'components/cards/LazyBookCard.vue, assets/webos.css bb-tv-book-card focus contract, and tests/07-dpad-navigation.spec.js Figma focus component contracts'
  },
  {
    page: 'webOS - Focus',
    nodeId: '49:4367',
    name: 'Focus - Dropdown',
    kind: 'focus',
    status: 'covered',
    evidence: 'components/ui/Dropdown.vue, plugins/webos/TVRemoteHandler.js closed dropdown cycling, assets/webos.css bb-dropdown-option focus contract, and tests/07-dpad-navigation.spec.js Figma focus component contracts'
  },
  {
    page: 'webOS - Focus',
    nodeId: '49:4423',
    name: 'Focus - TextInput',
    kind: 'focus',
    status: 'covered',
    evidence: 'components/tv/TextInputControl.vue, pages/connect.vue, pages/search.vue, tests/01-connect.spec.js D-pad text field guard, and tests/07-dpad-navigation.spec.js Search on-screen keyboard'
  },
  {
    page: 'webOS - Focus',
    nodeId: '54:5254',
    name: 'Focus - Toggle',
    kind: 'focus',
    status: 'covered',
    evidence: 'components/tv/SettingsRow.vue semantic switch rows, pages/settings.vue reusable TV settings rows, components/ui/ToggleSwitch.vue legacy semantic switch support, and tests/07-dpad-navigation.spec.js Figma focus component contracts'
  },

  {
    page: 'webOS - Components',
    nodeId: '43:2328',
    name: 'Components - Library',
    kind: 'component-library',
    status: 'covered',
    evidence:
      'components/tv/Button.vue, components/tv/ListRow.vue, components/tv/SettingsRow.vue, components/tv/ModalShell.vue, components/modals/SleepTimerLengthModal.vue, components/modals/AutoSleepTimerRewindLengthModal.vue, components/modals/ItemMoreMenuModal.vue, components/modals/ItemDetailsModal.vue, components/ui/ToggleSwitch.vue, plugins/toast.js, assets/webos.css, and tests/07-dpad-navigation.spec.js Figma component library primitive contracts'
  },
  {
    page: 'webOS - Components',
    nodeId: '48:4246',
    name: 'Cover Variants',
    kind: 'component-library',
    status: 'covered',
    evidence: 'components/bookshelf/Shelf.vue, components/bookshelf/LazyBookshelf.vue, components/cards/LazyBookCard.vue, and tests/07-dpad-navigation.spec.js portrait and square cover variant contracts'
  },
  {
    page: 'webOS - Flow',
    nodeId: '49:4743',
    name: 'Navigation Flow',
    kind: 'flow',
    status: 'covered',
    evidence: 'tests/routes.js registered page graph, tests/07-dpad-navigation.spec.js full D-pad route crawl, and tests/screenshots.spec.js full visual route crawl'
  }
]

module.exports = {
  FIGMA_FILE,
  FIGMA_FRAMES
}

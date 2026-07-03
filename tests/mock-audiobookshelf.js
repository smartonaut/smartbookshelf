const { expect } = require('@playwright/test')

const SERVER = 'http://studio.local:13378'
const BOOK_LIBRARY_ID = 'lib-1'
const PODCAST_LIBRARY_ID = 'pod-lib'
const SERVER_CONFIG_ID = 'server-a'
const FIXTURE_NOW = Date.UTC(2026, 6, 1, 12, 0, 0)

const connectSavedServersFixture = [
  {
    id: 'connect-home',
    name: 'Home Server',
    address: 'http://192.168.1.100:13378',
    username: 'admin',
    password: 'supersecret',
    customHeaders: {}
  },
  {
    id: 'connect-vps',
    name: 'VPS (remote)',
    address: 'https://abs.example.com',
    username: 'remote',
    password: '',
    customHeaders: {}
  },
  {
    id: 'connect-work',
    name: 'Work',
    address: 'http://10.0.1.50:13378',
    username: 'work',
    password: '',
    customHeaders: {}
  }
]

const logsFixture = [
  { id: 'log-1', level: 'info', tag: 'libraries', timestamp: Date.UTC(2026, 5, 27, 21, 32, 45), message: 'Loaded 3 libraries in 240ms' },
  { id: 'log-2', level: 'debug', tag: 'websocket', timestamp: Date.UTC(2026, 5, 27, 21, 33, 12), message: 'Connected to ws://192.168.1.100:13378' },
  { id: 'log-3', level: 'info', tag: 'user', timestamp: Date.UTC(2026, 5, 27, 21, 34, 1), message: "User 'kenny' authenticated successfully" },
  { id: 'log-4', level: 'debug', tag: 'cache', timestamp: Date.UTC(2026, 5, 27, 21, 35, 22), message: 'Library cache warmed: 147 items in 1.2s' },
  { id: 'log-5', level: 'info', tag: 'playback', timestamp: Date.UTC(2026, 5, 27, 21, 36, 14), message: 'Resumed session for Project Hail Mary Ch 4 at 06:06:14' },
  { id: 'log-6', level: 'warning', tag: 'network', timestamp: Date.UTC(2026, 5, 27, 21, 37, 0), message: 'Socket reconnect after 2.1s' },
  { id: 'log-7', level: 'debug', tag: 'sync', timestamp: Date.UTC(2026, 5, 27, 21, 38, 22), message: 'Local session progress synced with server' },
  { id: 'log-8', level: 'info', tag: 'audio', timestamp: Date.UTC(2026, 5, 27, 21, 39, 11), message: 'Speed changed: 1.0x -> 1.25x' },
  { id: 'log-9', level: 'error', tag: 'download', timestamp: Date.UTC(2026, 5, 27, 21, 40, 2), message: 'Failed to fetch cover.jpg: 404 Not Found' },
  { id: 'log-10', level: 'info', tag: 'user', timestamp: Date.UTC(2026, 5, 27, 21, 41, 30), message: 'Settings saved successfully' },
  { id: 'log-11', level: 'debug', tag: 'websocket', timestamp: Date.UTC(2026, 5, 27, 21, 42, 15), message: 'Heartbeat ping' },
  { id: 'log-12', level: 'info', tag: 'libraries', timestamp: Date.UTC(2026, 5, 27, 21, 43, 0), message: 'Library switched: Audiobooks -> Podcasts' },
  { id: 'log-13', level: 'warning', tag: 'audio', timestamp: Date.UTC(2026, 5, 27, 21, 44, 10), message: 'Audio buffer underrun - adjusting quality' },
  { id: 'log-14', level: 'debug', tag: 'audio', timestamp: Date.UTC(2026, 5, 27, 21, 45, 20), message: 'Switched to 64kbps stream' },
  { id: 'log-15', level: 'info', tag: 'playback', timestamp: Date.UTC(2026, 5, 27, 21, 46, 0), message: 'Sleep timer started: 30 minutes' },
  { id: 'log-16', level: 'info', tag: 'playback', timestamp: Date.UTC(2026, 5, 27, 22, 32, 45), message: 'Sleep timer ended - playback paused' },
  { id: 'log-17', level: 'debug', tag: 'cache', timestamp: Date.UTC(2026, 5, 27, 22, 35, 0), message: 'Cover image cache cleared (12 entries)' },
  { id: 'log-18', level: 'info', tag: 'user', timestamp: Date.UTC(2026, 5, 27, 22, 40, 18), message: 'Book marked as finished: Dune' }
]

const bookLibrary = {
  id: BOOK_LIBRARY_ID,
  name: 'Audiobooks',
  mediaType: 'book',
  settings: { coverAspectRatio: 0, audiobooksOnly: false }
}

const podcastLibrary = {
  id: PODCAST_LIBRARY_ID,
  name: 'Podcasts',
  mediaType: 'podcast',
  settings: { coverAspectRatio: 1, audiobooksOnly: false }
}

const author = {
  id: 'author-1',
  name: 'Mara Vale',
  numBooks: 2
}

const bookItem = {
  id: 'item-1',
  libraryId: BOOK_LIBRARY_ID,
  mediaType: 'book',
  isMissing: false,
  isInvalid: false,
  numFiles: 1,
  size: 1024 * 1024 * 42,
  addedAt: 1717200000000,
  media: {
    coverPath: null,
    duration: 3720,
    numTracks: 1,
    tracks: [
      {
        index: 1,
        title: 'Chapter One',
        startOffset: 0,
        duration: 3720,
        metadata: { size: 1024 * 1024 * 42 }
      }
    ],
    chapters: [
      { id: 'chapter-1', title: 'Opening Credits', start: 0, end: 60 },
      { id: 'chapter-2', title: 'A Quiet Shelf', start: 60, end: 900 }
    ],
    metadata: {
      title: 'The Quiet Shelf',
      titleIgnorePrefix: 'Quiet Shelf, The',
      subtitle: 'A Bigbookshelf fixture',
      authorName: author.name,
      authorNameLF: 'Vale, Mara',
      authors: [author],
      narrators: ['Jun Park'],
      genres: ['Speculative Fiction'],
      tags: ['Featured'],
      publishedYear: '2026',
      description: 'A focused fixture book used to keep TV navigation and visual regression tests deterministic.',
      series: [{ id: 'series-1', name: 'Shelf Cycle', sequence: '1' }]
    }
  }
}

const secondBookItem = {
  ...bookItem,
  id: 'item-2',
  media: {
    ...bookItem.media,
    metadata: {
      ...bookItem.media.metadata,
      title: 'Remote Control Stories',
      titleIgnorePrefix: 'Remote Control Stories',
      series: [{ id: 'series-1', name: 'Shelf Cycle', sequence: '2' }]
    }
  }
}

const episode = {
  id: 'episode-1',
  libraryItemId: 'podcast-1',
  title: 'A Better Home Screen',
  subtitle: 'Navigation polish in practice',
  description: 'A fixture episode for route crawling and D-pad testing.',
  duration: 1800,
  publishedAt: FIXTURE_NOW - 86400000,
  episode: '1',
  season: '1',
  episodeType: 'full',
  audioFile: { ino: 'audio-episode-1', metadata: { size: 1024 * 1024 * 18 } },
  audioTrack: {
    index: 1,
    title: 'A Better Home Screen',
    duration: 1800,
    mimeType: 'audio/mpeg',
    localFileId: 'file-podcast-1',
    contentUrl: 'capacitor://local-podcast-1.mp3'
  }
}

const podcastItem = {
  id: 'podcast-1',
  libraryId: PODCAST_LIBRARY_ID,
  mediaType: 'podcast',
  isMissing: false,
  isInvalid: false,
  numFiles: 1,
  size: 1024 * 1024 * 18,
  media: {
    coverPath: null,
    duration: 1800,
    numEpisodes: 1,
    episodes: [episode],
    metadata: {
      title: 'Bigbookshelf Radio',
      author: 'Studio Team',
      type: 'episodic',
      description: 'A fixture podcast for TV route coverage.',
      genres: ['Technology'],
      tags: ['Fixture']
    }
  }
}

const series = {
  id: 'series-1',
  name: 'Shelf Cycle',
  libraryId: BOOK_LIBRARY_ID,
  books: [bookItem, secondBookItem]
}

const collection = {
  id: 'collection-1',
  libraryId: BOOK_LIBRARY_ID,
  name: 'Fixture Collection',
  description: 'A deterministic collection used by TV route regression tests.',
  books: [bookItem, secondBookItem]
}

const playlist = {
  id: 'playlist-1',
  libraryId: BOOK_LIBRARY_ID,
  name: 'Fixture Playlist',
  description: 'A deterministic playlist used by TV route regression tests.',
  items: [
    {
      id: 'playlist-item-1',
      libraryItemId: bookItem.id,
      episodeId: null,
      libraryItem: bookItem
    },
    {
      id: 'playlist-item-2',
      libraryItemId: podcastItem.id,
      episodeId: episode.id,
      libraryItem: podcastItem,
      episode
    }
  ]
}

const localFolder = {
  id: 'folder-1',
  name: 'USB Audiobooks',
  mediaType: 'book',
  contentUrl: 'capacitor://usb-audiobooks'
}

const localBookItem = {
  id: 'local-book-1',
  folderId: localFolder.id,
  libraryItemId: bookItem.id,
  serverAddress: SERVER,
  serverUserId: 'user-1',
  serverConnectionConfigId: SERVER_CONFIG_ID,
  mediaType: 'book',
  isLocal: true,
  basePath: '/fixture/The Quiet Shelf',
  localFiles: [
    {
      id: 'file-book-1',
      filename: 'chapter-one.mp3',
      basePath: '/fixture/The Quiet Shelf/chapter-one.mp3',
      contentUrl: 'capacitor://chapter-one.mp3',
      mimeType: 'audio/mpeg',
      size: 1024 * 1024 * 42
    }
  ],
  media: {
    ...bookItem.media,
    tracks: [
      {
        ...bookItem.media.tracks[0],
        localFileId: 'file-book-1',
        contentUrl: 'capacitor://chapter-one.mp3',
        mimeType: 'audio/mpeg'
      }
    ]
  }
}

const DOWNLOAD_MB = 1024 * 1024
const DOWNLOAD_GB = 1024 * DOWNLOAD_MB

const downloadFixtureSeeds = [
  { title: 'Project Hail Mary', author: 'Andy Weir', size: 412 * DOWNLOAD_MB, downloadedAt: Date.UTC(2026, 5, 20), accentColor: '#1a2e4a' },
  { title: 'The Name of the Wind', author: 'Patrick Rothfuss', size: 1.2 * DOWNLOAD_GB, downloadedAt: Date.UTC(2026, 5, 18), accentColor: '#3a2018' },
  { title: 'Dune', author: 'Frank Herbert', size: 484 * DOWNLOAD_MB, downloadedAt: Date.UTC(2026, 5, 17), accentColor: '#43321b' },
  { title: "Ender's Game", author: 'Orson Scott Card', size: 318 * DOWNLOAD_MB, downloadedAt: Date.UTC(2026, 5, 16), accentColor: '#183634' },
  { title: "Hitchhiker's Guide", author: 'Douglas Adams', size: 206 * DOWNLOAD_MB, downloadedAt: Date.UTC(2026, 5, 14), accentColor: '#2f2947' },
  { title: 'Mistborn', author: 'Brandon Sanderson', size: 612 * DOWNLOAD_MB, downloadedAt: Date.UTC(2026, 5, 12), accentColor: '#3f283b' },
  { title: 'Shogun', author: 'James Clavell', size: 497 * DOWNLOAD_MB, downloadedAt: Date.UTC(2026, 5, 11), accentColor: '#213820' },
  { title: 'Ready Player One', author: 'Ernest Cline', size: 492 * DOWNLOAD_MB, downloadedAt: Date.UTC(2026, 5, 10), accentColor: '#40312f' }
]

const extraDownloadTitles = [
  ['Leviathan Wakes', 'James S. A. Corey'],
  ['The Fifth Season', 'N. K. Jemisin'],
  ['Hyperion', 'Dan Simmons'],
  ['The Martian', 'Andy Weir'],
  ['A Memory Called Empire', 'Arkady Martine'],
  ['The Way of Kings', 'Brandon Sanderson'],
  ['Foundation', 'Isaac Asimov'],
  ['Neuromancer', 'William Gibson'],
  ['Children of Time', 'Adrian Tchaikovsky'],
  ['The Left Hand of Darkness', 'Ursula K. Le Guin'],
  ['The Three-Body Problem', 'Cixin Liu'],
  ['Snow Crash', 'Neal Stephenson'],
  ['The Long Way to a Small Angry Planet', 'Becky Chambers'],
  ['The Final Empire', 'Brandon Sanderson'],
  ['Red Rising', 'Pierce Brown'],
  ['The Blade Itself', 'Joe Abercrombie']
]

function slugFixture(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function makeDownloadedLibraryItem(seed, index) {
  const size = Math.round(seed.size)
  const localFileId = `download-file-${index + 1}`
  const titleSlug = slugFixture(seed.title)
  const author = { id: `download-author-${index + 1}`, name: seed.author }

  return {
    id: `download-local-${index + 1}`,
    folderId: localFolder.id,
    libraryItemId: `download-server-${index + 1}`,
    serverAddress: SERVER,
    serverUserId: 'user-1',
    serverConnectionConfigId: SERVER_CONFIG_ID,
    mediaType: 'book',
    isLocal: true,
    basePath: `/fixture/downloads/${titleSlug}`,
    downloadedAt: seed.downloadedAt,
    accentColor: seed.accentColor,
    size,
    localFiles: [
      {
        id: localFileId,
        filename: `${titleSlug}.mp3`,
        basePath: `/fixture/downloads/${titleSlug}/${titleSlug}.mp3`,
        contentUrl: `capacitor://${titleSlug}.mp3`,
        mimeType: 'audio/mpeg',
        size
      }
    ],
    media: {
      ...bookItem.media,
      duration: Math.max(1800, Math.round(size / DOWNLOAD_MB) * 60),
      tracks: [
        {
          ...bookItem.media.tracks[0],
          localFileId,
          contentUrl: `capacitor://${titleSlug}.mp3`,
          mimeType: 'audio/mpeg',
          duration: Math.max(1800, Math.round(size / DOWNLOAD_MB) * 60),
          metadata: { size }
        }
      ],
      metadata: {
        ...bookItem.media.metadata,
        title: seed.title,
        titleIgnorePrefix: seed.title.replace(/^The /, ''),
        authorName: seed.author,
        authorNameLF: seed.author,
        authors: [author],
        narrators: ['Fixture Narrator'],
        genres: ['Speculative Fiction'],
        tags: ['Downloaded'],
        description: `${seed.title} is part of the deterministic Downloads TV fixture.`
      }
    }
  }
}

const downloadedLibraryItemsFixture = Array.from({ length: 24 }, (_, index) => {
  const seed =
    downloadFixtureSeeds[index] ||
    {
      title: extraDownloadTitles[index - downloadFixtureSeeds.length][0],
      author: extraDownloadTitles[index - downloadFixtureSeeds.length][1],
      size: 5 * DOWNLOAD_MB,
      downloadedAt: Date.UTC(2026, 5, Math.max(1, 9 - (index - downloadFixtureSeeds.length))),
      accentColor: ['#1d3340', '#352c43', '#3b3324', '#243b33'][index % 4]
    }

  return makeDownloadedLibraryItem(seed, index)
})

const playbackFixtureChapters = [
  { id: 'phm-chapter-1', title: 'Ch 1 - The Mission', start: 0, end: 5400 },
  { id: 'phm-chapter-2', title: 'Ch 2 - Awake', start: 5400, end: 12600 },
  { id: 'phm-chapter-3', title: 'Ch 3 - Spin Drive', start: 12600, end: 21600 },
  { id: 'phm-chapter-4', title: 'Ch 4 - Rocky', start: 21600, end: 25800 },
  { id: 'phm-chapter-5', title: 'Ch 5', start: 25800, end: 58200 }
]

const playbackFixtureBookItem = {
  ...bookItem,
  id: 'player-item-1',
  media: {
    ...bookItem.media,
    duration: 58200,
    tracks: [
      {
        index: 1,
        title: 'Project Hail Mary',
        startOffset: 0,
        duration: 58200,
        mimeType: 'audio/mpeg',
        metadata: { size: 1024 * 1024 * 128, bitRate: 128000, channels: 2 }
      }
    ],
    chapters: playbackFixtureChapters,
    metadata: {
      ...bookItem.media.metadata,
      title: 'Project Hail Mary',
      titleIgnorePrefix: 'Project Hail Mary',
      authorName: 'Andy Weir',
      authorNameLF: 'Weir, Andy',
      authors: [{ id: 'author-andy-weir', name: 'Andy Weir' }],
      narrators: ['Ray Porter'],
      genres: ['Science Fiction'],
      description: 'Fixture playback item for the Bigbookshelf TV player frame.'
    }
  }
}

const playbackFixtureSession = {
  id: 'playback-session-1',
  libraryItemId: playbackFixtureBookItem.id,
  episodeId: null,
  mediaType: 'book',
  mediaPlayer: 'html5-webos',
  playMethod: 0,
  displayTitle: 'Project Hail Mary',
  displayAuthor: 'Andy Weir',
  currentTime: 21974,
  libraryItem: playbackFixtureBookItem,
  mediaMetadata: playbackFixtureBookItem.media.metadata,
  chapters: playbackFixtureChapters,
  audioTracks: playbackFixtureBookItem.media.tracks
}

const listeningStatsFixtureDays = Object.fromEntries(
  [
    ['2026-06-03', 70],
    ['2026-06-04', 120],
    ['2026-06-05', 54],
    ['2026-06-06', 310],
    ['2026-06-07', 270],
    ['2026-06-08', 190],
    ['2026-06-09', 88],
    ['2026-06-10', 260],
    ['2026-06-11', 245],
    ['2026-06-12', 230],
    ['2026-06-13', 96],
    ['2026-06-14', 150],
    ['2026-06-15', 275],
    ['2026-06-16', 300],
    ['2026-06-17', 120],
    ['2026-06-18', 255],
    ['2026-06-19', 110],
    ['2026-06-20', 165],
    ['2026-06-21', 300],
    ['2026-06-22', 340],
    ['2026-06-23', 270],
    ['2026-06-24', 95],
    ['2026-06-25', 155],
    ['2026-06-26', 245],
    ['2026-06-27', 330],
    ['2026-06-28', 380],
    ['2026-06-29', 255],
    ['2026-06-30', 112],
    ['2026-07-01', 200],
    ['2026-07-02', 245]
  ].map(([date, minutes]) => [date, minutes * 60])
)

const listeningStatsFixtureSessions = [
  ['Project Hail Mary', 'player-item-1', 5040, 2 * 60 * 60 * 1000],
  ['The Name of the Wind', 'item-1', 7560, 24 * 60 * 60 * 1000],
  ['Dune', 'item-2', 2700, 2 * 24 * 60 * 60 * 1000],
  ['Sapiens', 'item-1', 1920, 3 * 24 * 60 * 60 * 1000],
  ['Atomic Habits', 'item-2', 1080, 3 * 24 * 60 * 60 * 1000],
  ["Ender's Game", 'item-1', 6720, 5 * 24 * 60 * 60 * 1000],
  ['The Subtle Art...', 'item-2', 1320, 6 * 24 * 60 * 60 * 1000],
  ['Born a Crime', 'item-1', 2400, 7 * 24 * 60 * 60 * 1000],
  ['Mistborn', 'item-2', 4500, 7 * 24 * 60 * 60 * 1000],
  ['Educated', 'item-1', 3300, 14 * 24 * 60 * 60 * 1000]
].map(([title, libraryItemId, timeListening, age], index) => ({
  id: `stats-session-${index + 1}`,
  libraryItemId,
  episodeId: null,
  updatedAt: FIXTURE_NOW - age,
  timeListening,
  mediaMetadata: { title }
}))

const listeningStatsFixture = {
  itemsFinished: 147,
  totalDays: 23,
  totalMinutes: 8452,
  totalTime: 8452 * 60,
  averageTimePerDay: 36 * 60,
  days: listeningStatsFixtureDays,
  recentSessions: listeningStatsFixtureSessions,
  items: [{ id: bookItem.id, timeListening: 3600, libraryItem: bookItem }]
}

const authPayload = {
  user: {
    id: 'user-1',
    username: 'kenny',
    token: 'legacy-token',
    accessToken: 'access-token',
    refreshToken: 'refresh-token',
    librariesAccessible: [BOOK_LIBRARY_ID, PODCAST_LIBRARY_ID],
    mediaProgress: [
      {
        id: 'progress-1',
        libraryItemId: bookItem.id,
        episodeId: null,
        progress: 0.33,
        currentTime: 1227,
        duration: bookItem.media.duration,
        isFinished: false,
        lastUpdate: FIXTURE_NOW
      }
    ],
    bookmarks: [],
    permissions: { download: true, update: true, delete: true, accessAllLibraries: true },
    type: 'admin'
  },
  userDefaultLibraryId: BOOK_LIBRARY_ID,
  serverSettings: { version: '2.26.0', language: 'en-us', sortingIgnorePrefix: true },
  ereaderDevices: []
}

const transparentPng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=',
  'base64'
)

function paged(results) {
  return { results, total: results.length, limit: 20, page: 0, sortBy: 'name', sortDesc: false }
}

function withPodcastRecentEpisode(item = podcastItem) {
  return {
    ...item,
    recentEpisode: episode
  }
}

function delay(ms) {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms)
    if (timer.unref) timer.unref()
  })
}

function storageSeedData({ libraryId = BOOK_LIBRARY_ID, includeServerConfig = true, includeLocalMedia = true } = {}) {
  return {
    now: FIXTURE_NOW,
    libraryId,
    includeServerConfig,
    includeLocalMedia,
    server: SERVER,
    serverConfigId: SERVER_CONFIG_ID,
    serverSettings: authPayload.serverSettings,
    localFolder,
    localBookItem
  }
}

function seedTvFixtureStorage(data) {
  const now = data.now || Date.now()
  if (data.includeServerConfig) {
    window.localStorage.setItem(
      'device',
      JSON.stringify({
        serverConnectionConfigs: [
          {
            id: data.serverConfigId,
            name: 'Studio',
            address: data.server,
            username: 'kenny',
            userId: 'user-1',
            token: 'saved-token',
            version: '2.26.0',
            customHeaders: {}
          }
        ],
        lastServerConnectionConfigId: data.serverConfigId,
        currentLocalPlaybackSession: null,
        deviceSettings: {
          allowSeekingOnMediaControls: true,
          disableShakeToResetSleepTimer: true,
          jumpForwardTime: 30,
          jumpBackwardsTime: 10
        }
      })
    )
    window.localStorage.setItem(`refresh_token_${data.serverConfigId}`, 'refresh-token')
  }
  window.localStorage.setItem('lastLibraryId', data.libraryId)
  window.localStorage.setItem('serverSettings', JSON.stringify(data.serverSettings))

  if (!data.includeLocalMedia) {
    window.localStorage.setItem('localFolders', JSON.stringify([]))
    window.localStorage.setItem('localLibraryItems', JSON.stringify([]))
    window.localStorage.setItem('localMediaProgress', JSON.stringify([]))
    window.localStorage.setItem('mediaItemHistory', JSON.stringify({}))
    return
  }

  window.localStorage.setItem('localFolders', JSON.stringify([data.localFolder]))
  window.localStorage.setItem('localLibraryItems', JSON.stringify([data.localBookItem]))
  window.localStorage.setItem(
    'localMediaProgress',
    JSON.stringify([
      {
        id: 'local-progress-1',
        localLibraryItemId: data.localBookItem.id,
        libraryItemId: data.localBookItem.libraryItemId,
        progress: 0.2,
        currentTime: 744,
        duration: data.localBookItem.media.duration,
        isFinished: false,
        lastUpdate: now
      }
    ])
  )
  window.localStorage.setItem(
    'mediaItemHistory',
    JSON.stringify({
      [data.localBookItem.id]: {
        id: data.localBookItem.id,
        mediaDisplayTitle: data.localBookItem.media.metadata.title,
        libraryItemId: data.localBookItem.libraryItemId,
        episodeId: null,
        events: [
          { name: 'Play', timestamp: now - 60000, currentTime: 120 },
          { name: 'Save', timestamp: now - 30000, currentTime: 300, serverSyncAttempted: true, serverSyncSuccess: true }
        ]
      }
    })
  )
}

async function mockAudiobookshelf(page, options = {}) {
  const personalizedMode = options.personalizedMode || 'normal'
  const personalizedDelayMs = personalizedMode === 'loading' ? options.personalizedDelayMs ?? 30000 : options.personalizedDelayMs || 0
  const itemMode = options.itemMode || 'normal'
  const itemDelayMs = itemMode === 'loading' ? options.itemDelayMs ?? 30000 : options.itemDelayMs || 0

  await page.route('**/*', async (route) => {
    const request = route.request()
    const url = new URL(request.url())

    if (url.pathname.endsWith('/login')) {
      expect(request.headers()['x-return-tokens']).toBe('true')
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(authPayload) })
      return
    }

    if (url.pathname.endsWith('/auth/refresh')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          user: {
            accessToken: 'access-token-refreshed',
            refreshToken: 'refresh-token-refreshed'
          }
        })
      })
      return
    }

    if (!url.pathname.startsWith('/api/')) {
      await route.continue()
      return
    }

    const ok = (body) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })
    const itemResponse = async (body) => {
      if (itemDelayMs) await delay(itemDelayMs)
      if (itemMode === 'error') {
        await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'Metadata unavailable' }) })
        return
      }
      if (itemMode === 'empty') {
        await route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Not found' }) })
        return
      }
      if (itemMode === 'missing') {
        await ok({ ...body, isMissing: true })
        return
      }
      await ok(body)
    }
    const personalized = async (body) => {
      if (personalizedDelayMs) await delay(personalizedDelayMs)
      if (personalizedMode === 'error') {
        await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'Offline' }) })
        return
      }
      if (personalizedMode === 'empty') {
        await ok([])
        return
      }
      await ok(body)
    }

    if (url.pathname.includes('/cover')) {
      await route.fulfill({ status: 200, contentType: 'image/png', body: transparentPng })
      return
    }

    if (url.pathname === '/api/authorize') {
      await ok({
        ...authPayload,
        user: {
          ...authPayload.user,
          accessToken: undefined,
          refreshToken: undefined
        }
      })
      return
    }

    if (url.pathname === '/api/libraries') {
      await ok({ libraries: [bookLibrary, podcastLibrary] })
      return
    }

    if (url.pathname === `/api/libraries/${BOOK_LIBRARY_ID}` && url.searchParams.get('include') === 'filterdata') {
      await ok({
        library: bookLibrary,
        filterdata: {
          authors: [author],
          genres: ['Speculative Fiction'],
          narrators: ['Jun Park'],
          series: [series],
          tags: ['Featured'],
          languages: [],
          progress: []
        },
        issues: 0,
        numUserPlaylists: 1
      })
      return
    }

    if (url.pathname === `/api/libraries/${PODCAST_LIBRARY_ID}` && url.searchParams.get('include') === 'filterdata') {
      await ok({
        library: podcastLibrary,
        filterdata: { authors: [], genres: ['Technology'], narrators: [], series: [], tags: ['Fixture'], languages: [], progress: [] },
        issues: 0,
        numUserPlaylists: 1
      })
      return
    }

    if (url.pathname === `/api/libraries/${BOOK_LIBRARY_ID}/personalized`) {
      await personalized([{ id: 'home-fixture', label: 'Continue Listening', type: 'book', entities: [bookItem, secondBookItem] }])
      return
    }

    if (url.pathname === `/api/libraries/${PODCAST_LIBRARY_ID}/personalized`) {
      await personalized([{ id: 'podcast-fixture', label: 'Latest Episodes', type: 'episode', entities: [withPodcastRecentEpisode()] }])
      return
    }

    if (url.pathname === `/api/libraries/${BOOK_LIBRARY_ID}/items`) {
      await ok(paged([bookItem, secondBookItem]))
      return
    }

    if (url.pathname === `/api/libraries/${BOOK_LIBRARY_ID}/series`) {
      await ok(paged([series]))
      return
    }

    if (url.pathname === `/api/libraries/${BOOK_LIBRARY_ID}/collections`) {
      await ok(paged([collection]))
      return
    }

    if (url.pathname === `/api/libraries/${BOOK_LIBRARY_ID}/playlists`) {
      await ok(paged([playlist]))
      return
    }

    if (url.pathname === `/api/libraries/${BOOK_LIBRARY_ID}/authors`) {
      await ok({ authors: [author] })
      return
    }

    if (url.pathname === `/api/libraries/${PODCAST_LIBRARY_ID}/items`) {
      await ok(paged([podcastItem]))
      return
    }

    if (url.pathname === `/api/libraries/${PODCAST_LIBRARY_ID}/recent-episodes`) {
      await ok({ episodes: [episode], total: 1 })
      return
    }

    if (url.pathname === `/api/libraries/${BOOK_LIBRARY_ID}/search` || url.pathname === `/api/libraries/${PODCAST_LIBRARY_ID}/search`) {
      await ok({
        book: [{ libraryItem: bookItem }],
        podcast: [{ libraryItem: podcastItem }],
        episodes: [{ libraryItem: withPodcastRecentEpisode() }],
        series: [{ series, books: series.books }],
        authors: [author],
        narrators: [{ name: 'Jun Park' }],
        tags: [{ name: 'Featured' }]
      })
      return
    }

    if (url.pathname === '/api/items/item-1' || url.pathname === '/api/items/item-1/') {
      await itemResponse(bookItem)
      return
    }

    if (url.pathname === '/api/items/item-2' || url.pathname === '/api/items/item-2/') {
      await ok(secondBookItem)
      return
    }

    if (url.pathname === '/api/items/player-item-1' || url.pathname === '/api/items/player-item-1/') {
      await ok(playbackFixtureBookItem)
      return
    }

    if (url.pathname === '/api/items/player-item-1/play') {
      await ok(playbackFixtureSession)
      return
    }

    if (url.pathname === '/api/items/podcast-1' || url.pathname === '/api/items/podcast-1/') {
      await ok(podcastItem)
      return
    }

    if (url.pathname === '/api/series/series-1') {
      await ok(series)
      return
    }

    if (url.pathname === '/api/collections/collection-1') {
      await ok(collection)
      return
    }

    if (url.pathname === '/api/playlists/playlist-1') {
      await ok(playlist)
      return
    }

    if (url.pathname === '/api/me/listening-stats') {
      await ok(listeningStatsFixture)
      return
    }

    if (url.pathname === '/api/search/podcast') {
      await ok([{ id: 'itunes-1', title: 'Bigbookshelf Radio', artistName: 'Studio Team', trackCount: 12, genres: ['Technology'], feedUrl: 'https://example.test/feed.xml' }])
      return
    }

    if (url.pathname === '/api/podcasts/feed') {
      await ok({ podcast: podcastItem.media })
      return
    }

    await ok({})
  })
}

async function seedAuthenticatedSession(page, options = {}) {
  await page.addInitScript(seedTvFixtureStorage, storageSeedData(options))
}

async function markMockSocketConnected(page) {
  await page.evaluate(() => {
    window.$nuxt?.$store?.commit('setSocketConnected', true)
    if (window.$nuxt?.$socket) {
      window.$nuxt.$socket.connected = true
      window.$nuxt.$socket.isAuthenticated = true
    }
  })
}

async function hydrateAuthenticatedSessionStore(page, options = {}) {
  const libraryId = options.libraryId || BOOK_LIBRARY_ID
  await page.evaluate(
    async ({ authPayload, libraryId, serverConfig }) => {
      const nuxt = window.$nuxt
      const store = nuxt?.$store
      if (!store) return false

      store.commit('setServerSettings', authPayload.serverSettings)
      store.commit('libraries/setEReaderDevices', authPayload.ereaderDevices || [])
      store.commit('libraries/setCurrentLibrary', libraryId)
      store.commit('user/setUser', authPayload.user)
      store.commit('user/setAccessToken', serverConfig.token)
      store.commit('user/setServerConnectionConfig', serverConfig)

      await store.dispatch('libraries/load')
      await store.dispatch('libraries/fetch', libraryId)
      nuxt.$eventBus?.$emit('library-changed')
      return true
    },
    {
      authPayload,
      libraryId,
      serverConfig: {
        id: SERVER_CONFIG_ID,
        name: 'Studio',
        address: SERVER,
        username: 'kenny',
        userId: 'user-1',
        token: 'saved-token',
        version: authPayload.serverSettings.version,
        customHeaders: {}
      }
    }
  )
}

async function hydratePlaybackSessionStore(page, options = {}) {
  const fullscreen = options.fullscreen !== false
  const currentTime = options.currentTime ?? playbackFixtureSession.currentTime
  const duration = options.duration ?? playbackFixtureBookItem.media.duration
  const bufferedTime = options.bufferedTime ?? Math.min(duration, currentTime + 3600)
  const isPlaying = options.isPlaying !== false
  const networkConnected = options.networkConnected !== false
  const screensaver = options.screensaver === true
  const screensaverNowIso = options.screensaverNowIso || '2026-06-27T22:42:00-07:00'

  await page.evaluate(
    async ({ playbackFixtureSession, fullscreen, currentTime, duration, bufferedTime, isPlaying, networkConnected, screensaver, screensaverNowIso }) => {
      const findAudioPlayer = (vm, seen = new Set()) => {
        if (!vm || seen.has(vm)) return null
        seen.add(vm)

        if (vm.$refs?.audioPlayer && typeof vm.$refs.audioPlayer.onPlaybackSession === 'function') {
          return vm.$refs.audioPlayer
        }
        if (typeof vm.onPlaybackSession === 'function' && typeof vm.updateTrack === 'function') {
          return vm
        }
        for (const child of vm.$children || []) {
          const found = findAudioPlayer(child, seen)
          if (found) return found
        }
        return null
      }

      const nuxt = window.$nuxt
      const audioPlayer = findAudioPlayer(nuxt)
      if (!audioPlayer) throw new Error('AudioPlayer component not found')
      if (screensaver) {
        window.__ABS_TV_SCREENSAVER_NOW_ISO = screensaverNowIso
      } else {
        delete window.__ABS_TV_SCREENSAVER_NOW_ISO
      }
      nuxt.$store.commit('setNetworkStatus', {
        connected: networkConnected,
        connectionType: networkConnected ? 'wifi' : 'none'
      })

      const session = {
        ...playbackFixtureSession,
        currentTime
      }

      nuxt.$store.commit('setDeviceData', {
        deviceSettings: {
          jumpBackwardsTime: 30,
          jumpForwardTime: 30
        }
      })
      audioPlayer.playerSettings = {
        ...audioPlayer.playerSettings,
        lockUi: false,
        scaleElapsedTimeBySpeed: true,
        useChapterTrack: false,
        useTotalTrack: true
      }
      audioPlayer.onPlaybackSession(session)
      await new Promise((resolve) => audioPlayer.$nextTick(resolve))

      audioPlayer.coverRgb = 'rgb(26, 46, 74)'
      audioPlayer.coverBgIsLight = false
      audioPlayer.currentPlaybackRate = 1
      audioPlayer.totalDuration = duration
      audioPlayer.currentTime = currentTime
      audioPlayer.bufferedTime = bufferedTime
      audioPlayer.isPlaying = isPlaying
      audioPlayer.isLoading = false
      audioPlayer.isCheckingServerProgress = false

      if (fullscreen) audioPlayer.expandToFullscreen()
      else audioPlayer.collapseFullscreen()

      audioPlayer.updateScreenSize()
      await new Promise((resolve) => audioPlayer.$nextTick(resolve))
      audioPlayer.trackWidth = audioPlayer.$refs.track?.clientWidth || 0
      audioPlayer.updateTimestamp()
      audioPlayer.updateTrack()
      audioPlayer.updateReadyTrack()
      if (screensaver && fullscreen) {
        audioPlayer.openScreensaver()
        await new Promise((resolve) => audioPlayer.$nextTick(resolve))
      }
      nuxt.$store.commit('setPlayerPlaying', isPlaying)
      return true
    },
    {
      playbackFixtureSession,
      fullscreen,
      currentTime,
      duration,
      bufferedTime,
      isPlaying,
      networkConnected,
      screensaver,
      screensaverNowIso
    }
  )

  await page.waitForSelector('#streamContainer', { state: 'attached' })
  await page.waitForFunction((isFullscreen) => {
    const player = document.getElementById('streamContainer')
    if (!player) return false
    return isFullscreen ? player.classList.contains('fullscreen') : !player.classList.contains('fullscreen')
  }, fullscreen)
}

async function connectToMockServer(page, options = {}) {
  await mockAudiobookshelf(page)
  await seedAuthenticatedSession(page, { ...options, includeServerConfig: false })
  await page.goto('/#/connect')
  await page.waitForFunction(() => window.$nuxt?.$route?.path === '/connect')
  await page.locator('#connect-address').waitFor({ state: 'visible' })
  await page.locator('#connect-address').fill(SERVER)
  await page.locator('#connect-username').fill('kenny')
  await page.locator('#connect-password').fill('secret')
  await expect(page.locator('#connect-address')).toHaveValue(SERVER)
  await page.locator('.bb-connect-signin-btn').click()
  await page.waitForFunction(() => window.location.hash === '#/bookshelf', null, { timeout: 20000 })
  await markMockSocketConnected(page)
}

async function seedConnectPage(page, servers = connectSavedServersFixture) {
  await page.addInitScript((seedServers) => {
    window.localStorage.setItem(
      'device',
      JSON.stringify({
        serverConnectionConfigs: seedServers,
        lastServerConnectionConfigId: seedServers[0]?.id || null,
        currentLocalPlaybackSession: null,
        deviceSettings: {}
      })
    )
  }, servers)
}

async function seedDownloadsPage(page, items = downloadedLibraryItemsFixture) {
  await page.waitForFunction(() => {
    const findDownloadsPage = (vm, seen = new Set()) => {
      if (!vm || seen.has(vm)) return null
      seen.add(vm)
      if (Array.isArray(vm.localLibraryItems) && typeof vm.getSize === 'function' && typeof vm.newLocalLibraryItem === 'function') return vm
      for (const child of vm.$children || []) {
        const found = findDownloadsPage(child, seen)
        if (found) return found
      }
      return null
    }
    return !!findDownloadsPage(window.$nuxt)
  })

  await page.evaluate(async (seedItems) => {
    const findDownloadsPage = (vm, seen = new Set()) => {
      if (!vm || seen.has(vm)) return null
      seen.add(vm)
      if (Array.isArray(vm.localLibraryItems) && typeof vm.getSize === 'function' && typeof vm.newLocalLibraryItem === 'function') return vm
      for (const child of vm.$children || []) {
        const found = findDownloadsPage(child, seen)
        if (found) return found
      }
      return null
    }

    const downloadsPage = findDownloadsPage(window.$nuxt)
    if (!downloadsPage) throw new Error('Downloads page component not found')

    window.localStorage.setItem('localLibraryItems', JSON.stringify(seedItems))
    downloadsPage.localLibraryItems = seedItems.map((item) => ({
      ...item,
      size: item.size || (item.localFiles || []).reduce((acc, file) => acc + (file.size || 0), 0),
      coverPathSrc: item.coverPathSrc || null
    }))
    await new Promise((resolve) => downloadsPage.$nextTick(resolve))

    const firstRow = document.querySelector('[data-testid="downloads-row-1"]')
    if (firstRow && window.$nuxt?.$tvRemote) window.$nuxt.$tvRemote.setFocus(firstRow)
    else firstRow?.focus()
  }, items)

  await page.waitForSelector('[data-testid="downloads-row-1"]', { state: 'visible' })
}

async function seedLogsPage(page, logs = logsFixture) {
  await page.waitForFunction(() => {
    const findLogsPage = (vm, seen = new Set()) => {
      if (!vm || seen.has(vm)) return null
      seen.add(vm)
      if (Array.isArray(vm.logs) && typeof vm.getLogsString === 'function' && typeof vm.maskLogMessage === 'function') return vm
      for (const child of vm.$children || []) {
        const found = findLogsPage(child, seen)
        if (found) return found
      }
      return null
    }
    return !!findLogsPage(window.$nuxt)
  })

  await page.evaluate(async (seedLogs) => {
    const findLogsPage = (vm, seen = new Set()) => {
      if (!vm || seen.has(vm)) return null
      seen.add(vm)
      if (Array.isArray(vm.logs) && typeof vm.getLogsString === 'function' && typeof vm.maskLogMessage === 'function') return vm
      for (const child of vm.$children || []) {
        const found = findLogsPage(child, seen)
        if (found) return found
      }
      return null
    }

    const logsPage = findLogsPage(window.$nuxt)
    if (!logsPage) throw new Error('Logs page component not found')
    logsPage.logs = seedLogs.map((log) => ({
      ...log,
      maskedMessage: logsPage.maskLogMessage(log.message)
    }))
    logsPage.isLoading = false
    logsPage.hasScrolled = false
    await new Promise((resolve) => logsPage.$nextTick(resolve))
    if (logsPage.$refs.logContainer) logsPage.$refs.logContainer.scrollTop = 0
  }, logs)

  await page.waitForSelector('[data-testid="logs-row-1"]', { state: 'visible' })
}

module.exports = {
  SERVER,
  BOOK_LIBRARY_ID,
  PODCAST_LIBRARY_ID,
  SERVER_CONFIG_ID,
  authPayload,
  connectSavedServersFixture,
  bookItem,
  podcastItem,
  episode,
  series,
  collection,
  playlist,
  localFolder,
  localBookItem,
  downloadedLibraryItemsFixture,
  playbackFixtureBookItem,
  playbackFixtureSession,
  logsFixture,
  mockAudiobookshelf,
  seedAuthenticatedSession,
  markMockSocketConnected,
  hydrateAuthenticatedSessionStore,
  hydratePlaybackSessionStore,
  connectToMockServer,
  seedConnectPage,
  seedDownloadsPage,
  seedLogsPage
}

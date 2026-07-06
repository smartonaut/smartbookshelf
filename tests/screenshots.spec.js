/**
 * Screenshot capture spec — crawls the same route manifest used by D-pad tests.
 * These screenshots are committed as visual evidence for Figma parity reviews.
 */
const { test, expect } = require('@playwright/test')
const path = require('path')
const fs = require('fs')
const ROUTES = require('./routes')
const { activateTV, BOOT_ROUTE, BOOT } = require('./route-boot')
const { bookItem, hydrateAuthenticatedSessionStore, hydratePlaybackSessionStore, markMockSocketConnected, mockAudiobookshelf, seedAuthenticatedSession, seedConnectPage, seedDownloadingPage, seedDownloadsPage, seedLogsPage } = require('./mock-audiobookshelf')

const OUT = path.resolve(__dirname, '../screenshots')
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true })

const ROUTE_OUT = path.join(OUT, 'routes')
if (!fs.existsSync(ROUTE_OUT)) fs.mkdirSync(ROUTE_OUT, { recursive: true })

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

async function shot(page, name, dir = OUT) {
  await page.screenshot({ path: path.join(dir, `${name}.png`), fullPage: true, timeout: 20000 })
}

async function expectRenderableTVPage(page, label) {
  const state = await page.evaluate(() => {
    const text = document.body.innerText || ''
    return {
      textLength: text.trim().length,
      hasNuxtError: !!document.querySelector('.__nuxt-error-page, .nuxt-error-page'),
      hasNativeLoadFailure: /could(n't| not) load page|go back to home/i.test(text),
      hasAppRoot: !!document.querySelector('#__nuxt, #app')
    }
  })

  expect(state, `${label} should render app content`).toEqual(
    expect.objectContaining({
      hasNuxtError: false,
      hasNativeLoadFailure: false,
      hasAppRoot: true
    })
  )
  expect(state.textLength, `${label} should not be blank`).toBeGreaterThan(20)
}

async function measure(page, selectors) {
  return page.evaluate((selectors) => {
    const boxes = {}
    for (const [name, selector] of Object.entries(selectors)) {
      const el = document.querySelector(selector)
      if (!el) {
        boxes[name] = null
        continue
      }
      const rect = el.getBoundingClientRect()
      boxes[name] = {
        x: Math.round(rect.x),
        y: Math.round(rect.y),
        width: Math.round(rect.width),
        height: Math.round(rect.height)
      }
    }
    return boxes
  }, selectors)
}

function expectBoxNear(actual, expected, tolerance = 2) {
  expect(actual).toBeTruthy()
  for (const key of ['x', 'y', 'width', 'height']) {
    expect(Math.abs(actual[key] - expected[key]), `${key} for ${JSON.stringify(actual)}`).toBeLessThanOrEqual(tolerance)
  }
}

function expectBoxInside(actual, container, options = {}) {
  const { minWidth = 0, minHeight = 0, maxInset = 16 } = options
  expect(actual).toBeTruthy()
  expect(container).toBeTruthy()
  expect(actual.x).toBeGreaterThanOrEqual(container.x)
  expect(actual.y).toBeGreaterThanOrEqual(container.y)
  expect(actual.x + actual.width).toBeLessThanOrEqual(container.x + container.width)
  expect(actual.y + actual.height).toBeLessThanOrEqual(container.y + container.height)
  expect(actual.width).toBeGreaterThanOrEqual(minWidth)
  expect(actual.height).toBeGreaterThanOrEqual(minHeight)
  expect(actual.x - container.x).toBeLessThanOrEqual(maxInset)
  expect(container.x + container.width - (actual.x + actual.width)).toBeLessThanOrEqual(maxInset)
}

async function openAddPlaylistModal(page) {
  await page.evaluate((libraryItem) => {
    window.$nuxt.$store.commit('globals/setSelectedPlaylistItems', [{ libraryItem, episode: null }])
    window.$nuxt.$store.commit('globals/setShowPlaylistsAddCreateModal', true)
  }, bookItem)
  await expect(page.locator('[data-testid="add-playlist-modal"]')).toBeVisible()
  await page.evaluate((libraryItem) => {
    const findModal = (vm, seen = new Set()) => {
      if (!vm || seen.has(vm)) return null
      seen.add(vm)
      if (Array.isArray(vm.playlists) && Object.prototype.hasOwnProperty.call(vm, 'showPlaylistNameInput')) return vm
      for (const child of vm.$children || []) {
        const found = findModal(child, seen)
        if (found) return found
      }
      return null
    }
    const modal = findModal(window.$nuxt)
    if (!modal) throw new Error('Add playlist modal component not found')
    modal.playlists = [
      { id: 'road-trip', name: 'Road Trip 2026', items: [] },
      { id: 'workout', name: 'Workout Mix', items: [{ libraryItemId: libraryItem.id, episodeId: null, libraryItem }] },
      { id: 'sleep', name: 'Sleep Sounds', items: [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }] },
      { id: 'best', name: 'Best of 2025', items: new Array(15).fill(null).map((_, index) => ({ id: `item-${index}` })) }
    ]
  }, bookItem)
}

async function bootBookshelfState(page, mockOptions = {}) {
  await activateTV(page)
  await mockAudiobookshelf(page, mockOptions)
  await seedAuthenticatedSession(page, { includeServerConfig: true, includeLocalMedia: false })
  await BOOT(page, '/#/bookshelf')
  await hydrateAuthenticatedSessionStore(page)
  await markMockSocketConnected(page)
}

async function bootBookDetailState(page, mockOptions = {}) {
  await activateTV(page)
  await mockAudiobookshelf(page, mockOptions)
  await seedAuthenticatedSession(page, { includeServerConfig: true, includeLocalMedia: false })
  await BOOT(page, '/#/bookshelf')
  await hydrateAuthenticatedSessionStore(page)
  await markMockSocketConnected(page)
  await BOOT(page, '/#/item/item-1', { spa: true })
}

test.describe('route visual crawl', () => {
  for (const [index, route] of ROUTES.entries()) {
    test(`${route.name} (${route.path}) renders and captures`, async ({ page }) => {
      await activateTV(page)
      if (route.name === 'Connect') await seedConnectPage(page)
      await BOOT_ROUTE(page, route)
      if (route.name === 'Downloads') await seedDownloadsPage(page)
      if (route.name === 'Downloading') await seedDownloadingPage(page)
      if (route.name === 'Logs') await seedLogsPage(page)
      await expectRenderableTVPage(page, route.name)
      await shot(page, `${String(index + 1).padStart(2, '0')}-${slugify(route.name)}`, ROUTE_OUT)
    })
  }
})

test('settings route matches Figma row geometry', async ({ page }) => {
  await activateTV(page)
  await BOOT_ROUTE(page, { path: '/#/settings', name: 'Settings', auth: true, minFocusable: 5 })
  await expectRenderableTVPage(page, 'Settings geometry')

  const boxes = await measure(page, {
    topbar: '#appbar',
    back: '.bb-tv-back-btn',
    breadcrumbTitle: '.bb-tv-breadcrumb-title',
    search: '.bb-tv-topbar-actions [aria-label="Search"]',
    menu: '.bb-tv-icon-btn-primary',
    userHeader: '.bb-tv-settings-section:nth-of-type(1) .bb-tv-settings-section-title',
    userRow: '[data-testid="settings-bookshelf-view-row"]',
    languageRow: '[data-testid="settings-language-row"]',
    themeRow: '[data-testid="settings-theme-row"]',
    playbackHeader: '.bb-tv-settings-section:nth-of-type(2) .bb-tv-settings-section-title',
    jumpBackRow: '[data-testid="settings-jump-back-row"]',
    jumpForwardRow: '[data-testid="settings-jump-forward-row"]',
    allowSeekingSwitch: '[data-testid="settings-media-controls-seeking-row"] .bb-tv-settings-switch',
    sleepHeader: '.bb-tv-settings-section:nth-of-type(3) .bb-tv-settings-section-title',
    sleepRow: '[data-testid="settings-shake-to-reset-row"]'
  })

  expect(boxes.topbar).toEqual({ x: 0, y: 0, width: 1920, height: 64 })
  expect(boxes.back).toEqual({ x: 32, y: 11, width: 92, height: 42 })
  expect(boxes.breadcrumbTitle).toEqual({ x: 161, y: 22, width: 56, height: 20 })
  expect(boxes.search).toEqual({ x: 1636, y: 11, width: 50, height: 42 })
  expect(boxes.menu).toEqual({ x: 1834, y: 11, width: 54, height: 42 })

  expect(boxes.userHeader).toEqual({ x: 64, y: 96, width: 1792, height: 16 })
  expect(boxes.userRow).toEqual({ x: 64, y: 124, width: 1792, height: 56 })
  expect(boxes.languageRow).toEqual({ x: 64, y: 186, width: 1792, height: 56 })
  expect(boxes.themeRow).toEqual({ x: 64, y: 248, width: 1792, height: 56 })
  expect(boxes.playbackHeader).toEqual({ x: 64, y: 332, width: 1792, height: 16 })
  expect(boxes.jumpBackRow).toEqual({ x: 64, y: 360, width: 1792, height: 56 })
  expect(boxes.jumpForwardRow).toEqual({ x: 64, y: 422, width: 1792, height: 56 })
  expect(boxes.allowSeekingSwitch).toEqual({ x: 1779, y: 617, width: 56, height: 32 })
  expect(boxes.sleepHeader).toEqual({ x: 64, y: 694, width: 1792, height: 16 })
  expect(boxes.sleepRow).toEqual({ x: 64, y: 722, width: 1792, height: 56 })
})

test('stats route matches Figma panel geometry', async ({ page }) => {
  await activateTV(page)
  await BOOT_ROUTE(page, { path: '/#/stats', name: 'Stats', auth: true, minFocusable: 1 })
  await expectRenderableTVPage(page, 'Stats geometry')

  const boxes = await measure(page, {
    topbar: '#appbar',
    summary: '[data-testid="stats-summary-panel"]',
    chart: '[data-testid="stats-chart-panel"]',
    sessions: '[data-testid="stats-sessions-panel"]',
    firstSession: '[data-testid="stats-session-row-1"]'
  })

  expect(boxes.topbar).toEqual({ x: 0, y: 0, width: 1920, height: 64 })
  expect(boxes.summary).toEqual({ x: 64, y: 96, width: 1792, height: 140 })
  expect(boxes.chart).toEqual({ x: 64, y: 260, width: 1240, height: 740 })
  expect(boxes.sessions).toEqual({ x: 1336, y: 260, width: 520, height: 740 })
  expect(boxes.firstSession).toEqual({ x: 1364, y: 344, width: 464, height: 51 })
})

test('logs route matches Figma table geometry', async ({ page }) => {
  await activateTV(page)
  await BOOT_ROUTE(page, { path: '/#/logs', name: 'Logs', auth: true, minFocusable: 3 })
  await seedLogsPage(page)
  await expectRenderableTVPage(page, 'Logs geometry')

  const boxes = await measure(page, {
    topbar: '#appbar',
    actionBar: '[data-testid="logs-action-bar"]',
    copy: '[data-testid="logs-copy-button"]',
    share: '[data-testid="logs-share-button"]',
    more: '[data-testid="logs-more-button"]',
    tableShell: '[data-testid="logs-table-shell"]',
    row1: '[data-testid="logs-row-1"]',
    row2: '[data-testid="logs-row-2"]',
    row18: '[data-testid="logs-row-18"]'
  })

  expect(boxes.topbar).toEqual({ x: 0, y: 0, width: 1920, height: 64 })
  expect(boxes.actionBar).toEqual({ x: 0, y: 64, width: 1920, height: 56 })
  expect(boxes.copy).toEqual({ x: 32, y: 72, width: 78, height: 40 })
  expect(boxes.share).toEqual({ x: 122, y: 72, width: 88, height: 40 })
  expect(boxes.more).toEqual({ x: 222, y: 72, width: 58, height: 40 })
  expect(boxes.tableShell).toEqual({ x: 0, y: 201, width: 1920, height: 879 })
  expect(boxes.row1).toEqual({ x: 0, y: 201, width: 1920, height: 46 })
  expect(boxes.row2).toEqual({ x: 0, y: 247, width: 1920, height: 46 })
  expect(boxes.row18).toEqual({ x: 0, y: 983, width: 1920, height: 46 })
})

test('downloads route matches Figma downloaded-list geometry', async ({ page }) => {
  await activateTV(page)
  await BOOT_ROUTE(page, { path: '/#/downloads', name: 'Downloads', auth: true, local: true, minFocusable: 1 })
  await seedDownloadsPage(page)
  await expectRenderableTVPage(page, 'Downloads geometry')

  const boxes = await measure(page, {
    topbar: '#appbar',
    brandDot: '.bb-tv-brand-dot',
    brandText: '.bb-tv-brand-mark span:not(.bb-tv-brand-dot)',
    switcher: '.bb-tv-library-switcher',
    activeLibrary: '.bb-tv-library-chip-active',
    divider: '.bb-tv-library-divider',
    podcastLibrary: '.bb-tv-library-chip:not(.bb-tv-library-chip-active)',
    search: '.bb-tv-topbar-actions [aria-label="Search"]',
    menu: '.bb-tv-icon-btn-primary',
    title: '[data-testid="downloads-header"]',
    list: '[data-testid="downloads-list"]',
    row1: '[data-testid="downloads-row-1"]',
    cover1: '[data-testid="downloads-row-1"] .bb-tv-download-cover',
    meta1: '[data-testid="downloads-row-1"] .bb-tv-download-meta',
    status1: '[data-testid="downloads-row-1"] .bb-tv-download-status',
    row2: '[data-testid="downloads-row-2"]',
    row8: '[data-testid="downloads-row-8"]'
  })

  expect(boxes.topbar).toEqual({ x: 0, y: 0, width: 1920, height: 64 })
  expect(boxes.brandDot).toEqual({ x: 32, y: 14, width: 36, height: 36 })
  expect(boxes.brandText).toEqual({ x: 78, y: 20, width: 117, height: 25 })
  expect(boxes.switcher).toEqual({ x: 800, y: 11, width: 321, height: 42 })
  expect(boxes.activeLibrary).toEqual({ x: 800, y: 13, width: 148, height: 38 })
  expect(boxes.divider).toEqual({ x: 972, y: 16, width: 1, height: 32 })
  expect(boxes.podcastLibrary).toEqual({ x: 997, y: 11, width: 124, height: 42 })
  expect(boxes.search).toEqual({ x: 1636, y: 11, width: 50, height: 42 })
  expect(boxes.menu).toEqual({ x: 1834, y: 11, width: 54, height: 42 })
  expect(boxes.title).toEqual({ x: 64, y: 96, width: 293, height: 23 })
  expect(boxes.list).toEqual({ x: 64, y: 160, width: 1792, height: 790 })
  expect(boxes.row1).toEqual({ x: 64, y: 160, width: 1792, height: 90 })
  expect(boxes.cover1).toEqual({ x: 76, y: 172, width: 60, height: 66 })
  expect(boxes.meta1).toEqual({ x: 1648, y: 185, width: 51, height: 40 })
  expect(boxes.status1).toEqual({ x: 1715, y: 191, width: 121, height: 29 })
  expect(boxes.row2).toEqual({ x: 64, y: 260, width: 1792, height: 90 })
  expect(boxes.row8).toEqual({ x: 64, y: 860, width: 1792, height: 90 })
  await expect(page.locator('[data-testid="downloads-header"]')).toHaveText('Downloaded \u2014 24 items \u00b7 4.2 GB total')
})

test('downloading route matches Figma active-download geometry', async ({ page }) => {
  await activateTV(page)
  await BOOT_ROUTE(page, { path: '/#/downloading', name: 'Downloading', auth: false, local: true, minFocusable: 3 })
  await seedDownloadingPage(page)
  await expectRenderableTVPage(page, 'Downloading geometry')

  const boxes = await measure(page, {
    topbar: '#appbar',
    title: '[data-testid="downloading-header"]',
    list: '[data-testid="downloading-list"]',
    row1: '[data-testid="downloading-row-1"]',
    row2: '[data-testid="downloading-row-2"]',
    row3: '[data-testid="downloading-row-3"]',
    progress1: '[data-testid="downloading-progress-1"]'
  })

  expect(boxes.topbar).toEqual({ x: 0, y: 0, width: 1920, height: 64 })
  expect(boxes.title).toEqual({ x: 64, y: 96, width: 389, height: 23 })
  expect(boxes.list).toEqual({ x: 64, y: 160, width: 1792, height: 440 })
  expect(boxes.row1).toEqual({ x: 64, y: 160, width: 1792, height: 140 })
  expect(boxes.row2).toEqual({ x: 64, y: 310, width: 1792, height: 140 })
  expect(boxes.row3).toEqual({ x: 64, y: 460, width: 1792, height: 140 })
  expect(boxes.progress1).toEqual({ x: 76, y: 186, width: 88, height: 88 })
  await expect(page.locator('[data-testid="downloading-header"]')).toHaveText('Downloading \u2014 3 in progress \u00b7 ~12 min remaining')
  await shot(page, '21-downloading-active')
})

test('local media route matches Figma folder-grid geometry', async ({ page }) => {
  await activateTV(page)
  await BOOT_ROUTE(page, { path: '/#/localMedia/folders', name: 'Local Folders', auth: true, local: true, minFocusable: 1 })
  await expect(page.locator('[data-testid="local-folder-card-1"]')).toBeVisible()
  await expectRenderableTVPage(page, 'Local Media geometry')

  const boxes = await measure(page, {
    topbar: '#appbar',
    brandDot: '.bb-tv-brand-dot',
    brandText: '.bb-tv-brand-mark span:not(.bb-tv-brand-dot)',
    switcher: '.bb-tv-library-switcher',
    activeLibrary: '.bb-tv-library-chip-active',
    search: '.bb-tv-topbar-actions [aria-label="Search"]',
    menu: '.bb-tv-icon-btn-primary',
    title: '[data-testid="local-media-title"]',
    summary: '[data-testid="local-media-summary"]',
    grid: '[data-testid="local-folder-grid"]',
    card1: '[data-testid="local-folder-card-1"]',
    swatch1: '[data-testid="local-folder-card-1"] .bb-tv-local-folder-swatch',
    addCard: '[data-testid="local-folder-add-card"]',
    addSwatch: '[data-testid="local-folder-add-card"] .bb-tv-local-folder-swatch'
  })

  expect(boxes.topbar).toEqual({ x: 0, y: 0, width: 1920, height: 64 })
  expect(boxes.brandDot).toEqual({ x: 32, y: 14, width: 36, height: 36 })
  expect(boxes.brandText).toEqual({ x: 78, y: 20, width: 117, height: 25 })
  expect(boxes.switcher).toEqual({ x: 800, y: 11, width: 321, height: 42 })
  expect(boxes.activeLibrary).toEqual({ x: 800, y: 13, width: 148, height: 38 })
  expect(boxes.search).toEqual({ x: 1636, y: 11, width: 50, height: 42 })
  expect(boxes.menu).toEqual({ x: 1834, y: 11, width: 54, height: 42 })
  expect(boxes.title).toEqual({ x: 48, y: 96, width: 217, height: 30 })
  expect(boxes.summary).toEqual({ x: 48, y: 138, width: 217, height: 18 })
  expect(boxes.grid).toEqual({ x: 48, y: 188, width: 1824, height: 800 })
  expectBoxNear(boxes.card1, { x: 48, y: 188, width: 595, height: 140 })
  expect(boxes.swatch1).toEqual({ x: 72, y: 218, width: 80, height: 80 })
  expectBoxNear(boxes.addCard, { x: 663, y: 188, width: 595, height: 140 })
  expect(boxes.addSwatch).toEqual({ x: 687, y: 218, width: 80, height: 80 })
  await expect(page.locator('[data-testid="local-media-title"]')).toHaveText('Downloaded Folders')
})

test('local folder detail route matches Figma folder-card geometry', async ({ page }) => {
  await activateTV(page)
  await BOOT_ROUTE(page, { path: '/#/localMedia/folders/folder-1', name: 'Local Folder Detail', auth: true, local: true, minFocusable: 1 })
  await expect(page.locator('[data-testid="local-folder-item-card-1"]')).toBeVisible()
  await expectRenderableTVPage(page, 'Local Folder Detail geometry')

  const boxes = await measure(page, {
    topbar: '#appbar',
    back: '.bb-tv-back-btn',
    breadcrumbTitle: '.bb-tv-breadcrumb-title',
    search: '.bb-tv-topbar-actions [aria-label="Search"]',
    menu: '.bb-tv-icon-btn-primary',
    title: '[data-testid="local-folder-title"]',
    summary: '[data-testid="local-folder-summary"]',
    more: '[data-testid="local-folder-more"]',
    grid: '[data-testid="local-folder-item-grid"]',
    card1: '[data-testid="local-folder-item-card-1"]',
    cover1: '[data-testid="local-folder-item-card-1"] .bb-tv-local-library-cover'
  })

  expect(boxes.topbar).toEqual({ x: 0, y: 0, width: 1920, height: 64 })
  expect(boxes.back).toEqual({ x: 32, y: 11, width: 92, height: 42 })
  expect(boxes.breadcrumbTitle).toEqual({ x: 161, y: 22, width: 81, height: 20 })
  expect(boxes.search).toEqual({ x: 1636, y: 11, width: 50, height: 42 })
  expect(boxes.menu).toEqual({ x: 1834, y: 11, width: 54, height: 42 })
  expect(boxes.title).toEqual({ x: 48, y: 96, width: 520, height: 30 })
  expect(boxes.summary).toEqual({ x: 48, y: 138, width: 520, height: 18 })
  expect(boxes.more).toEqual({ x: 1822, y: 96, width: 50, height: 42 })
  expect(boxes.grid).toEqual({ x: 48, y: 188, width: 1824, height: 800 })
  expectBoxNear(boxes.card1, { x: 48, y: 188, width: 595, height: 140 })
  expect(boxes.cover1).toEqual({ x: 72, y: 218, width: 80, height: 80 })
  await expect(page.locator('[data-testid="local-folder-title"]')).toHaveText('USB Audiobooks')
})

test('local media item route matches Figma media-item geometry', async ({ page }) => {
  await activateTV(page)
  await BOOT_ROUTE(page, { path: '/#/localMedia/item/local-book-1', name: 'Local Media Item', auth: true, local: true, minFocusable: 1 })
  await expect(page.locator('[data-testid="local-media-item-card"]')).toBeVisible()
  await expectRenderableTVPage(page, 'Local Media Item geometry')

  const boxes = await measure(page, {
    topbar: '#appbar',
    back: '.bb-tv-back-btn',
    card: '[data-testid="local-media-item-card"]',
    badge: '[data-testid="local-media-item-badge"]',
    title: '[data-testid="local-media-item-title"]',
    meta: '[data-testid="local-media-item-meta"]',
    progressLabel: '[data-testid="local-media-item-progress-label"]',
    progressTrack: '[data-testid="local-media-item-progress-track"]',
    description: '[data-testid="local-media-item-description"]',
    actions: '[data-testid="local-media-item-actions"]',
    play: '[data-testid="local-media-item-play"]',
    more: '[data-testid="local-media-item-more"]',
    fileList: '[data-testid="local-media-item-file-list"]',
    fileRow1: '[data-testid="local-media-item-file-row-1"]'
  })

  expect(boxes.topbar).toEqual({ x: 0, y: 0, width: 1920, height: 64 })
  expect(boxes.back).toEqual({ x: 32, y: 11, width: 92, height: 42 })
  expect(boxes.card).toEqual({ x: 80, y: 96, width: 1760, height: 800 })
  expect(boxes.badge).toEqual({ x: 128, y: 136, width: 101, height: 22 })
  expect(boxes.title).toEqual({ x: 128, y: 182, width: 980, height: 50 })
  expect(boxes.meta).toEqual({ x: 128, y: 256, width: 1664, height: 21 })
  expect(boxes.progressLabel).toEqual({ x: 128, y: 301, width: 1664, height: 15 })
  expect(boxes.progressTrack).toEqual({ x: 128, y: 340, width: 1664, height: 8 })
  expect(boxes.description).toEqual({ x: 128, y: 372, width: 1664, height: 24 })
  expectBoxNear(boxes.actions, { x: 128, y: 420, width: 248, height: 46 })
  expect(boxes.play).toEqual({ x: 128, y: 420, width: 110, height: 46 })
  expect(boxes.more).toEqual({ x: 254, y: 420, width: 122, height: 46 })
  expect(boxes.fileList).toEqual({ x: 128, y: 510, width: 1664, height: 86 })
  expect(boxes.fileRow1).toEqual({ x: 128, y: 540, width: 1664, height: 56 })
  await expect(page.locator('[data-testid="local-media-item-title"]')).toHaveText('The Quiet Shelf')
})

test('episode detail route matches Figma episode geometry', async ({ page }) => {
  await activateTV(page)
  await BOOT_ROUTE(page, { path: '/#/item/podcast-1/episode-1', name: 'Episode Detail', auth: true, libraryId: 'pod-lib', minFocusable: 1 })
  await expect(page.locator('[data-testid="episode-detail-chapter-5"]')).toBeVisible()
  await expectRenderableTVPage(page, 'Episode Detail geometry')

  const boxes = await measure(page, {
    topbar: '#appbar',
    back: '.bb-tv-back-btn',
    art: '[data-testid="episode-detail-art"]',
    content: '[data-testid="episode-detail-content"]',
    podcast: '[data-testid="episode-detail-podcast"]',
    title: '[data-testid="episode-detail-title"]',
    meta: '[data-testid="episode-detail-meta"]',
    chips: '[data-testid="episode-detail-chips"]',
    progressLabel: '[data-testid="episode-detail-progress-label"]',
    progressTrack: '[data-testid="episode-detail-progress-track"]',
    notesHeading: '[data-testid="episode-detail-notes"] h2',
    notesBody: '[data-testid="episode-detail-notes"] .description-container',
    chaptersHeading: '[data-testid="episode-detail-chapters"] h2',
    chapter1: '[data-testid="episode-detail-chapter-1"]',
    chapter2: '[data-testid="episode-detail-chapter-2"]',
    chapter3: '[data-testid="episode-detail-chapter-3"]',
    chapter5: '[data-testid="episode-detail-chapter-5"]',
    actions: '[data-testid="episode-detail-actions"]',
    play: '[data-testid="episode-detail-play-from-here"]',
    queue: '[data-testid="episode-detail-queue"]',
    playlist: '[data-testid="episode-detail-playlist"]',
    share: '[data-testid="episode-detail-share"]'
  })

  expect(boxes.topbar).toEqual({ x: 0, y: 0, width: 1920, height: 64 })
  expect(boxes.back).toEqual({ x: 32, y: 11, width: 92, height: 42 })
  expect(boxes.art).toEqual({ x: 80, y: 120, width: 360, height: 360 })
  expect(boxes.content).toEqual({ x: 480, y: 120, width: 1360, height: 920 })
  expect(boxes.podcast).toEqual({ x: 480, y: 120, width: 1360, height: 20 })
  expect(boxes.title).toEqual({ x: 480, y: 156, width: 1040, height: 45 })
  expect(boxes.meta).toEqual({ x: 480, y: 217, width: 1360, height: 20 })
  expect(boxes.chips).toEqual({ x: 480, y: 253, width: 1360, height: 26 })
  expect(boxes.progressLabel).toEqual({ x: 480, y: 295, width: 1360, height: 16 })
  expect(boxes.progressTrack).toEqual({ x: 480, y: 327, width: 1360, height: 8 })
  expect(boxes.notesHeading).toEqual({ x: 480, y: 351, width: 1360, height: 16 })
  expect(boxes.notesBody).toEqual({ x: 480, y: 383, width: 1360, height: 48 })
  expect(boxes.chaptersHeading).toEqual({ x: 480, y: 447, width: 1360, height: 16 })
  expect(boxes.chapter1).toEqual({ x: 480, y: 479, width: 1360, height: 56 })
  expect(boxes.chapter2).toEqual({ x: 480, y: 551, width: 1360, height: 56 })
  expect(boxes.chapter3).toEqual({ x: 480, y: 623, width: 1360, height: 56 })
  expect(boxes.chapter5).toEqual({ x: 480, y: 767, width: 1360, height: 56 })
  expect(boxes.actions).toEqual({ x: 480, y: 839, width: 780, height: 52 })
  expect(boxes.play).toEqual({ x: 480, y: 839, width: 223, height: 52 })
  expect(boxes.queue).toEqual({ x: 715, y: 839, width: 188, height: 52 })
  expect(boxes.playlist).toEqual({ x: 915, y: 839, width: 206, height: 52 })
  expect(boxes.share).toEqual({ x: 1133, y: 839, width: 127, height: 52 })
  await expect(page.locator('[data-testid="episode-detail-chapter-3"]')).toHaveClass(/webos-focused/)
})

test('authors route matches Figma grid geometry', async ({ page }) => {
  await activateTV(page)
  await BOOT_ROUTE(page, { path: '/#/bookshelf/authors', name: 'Authors', auth: true, minFocusable: 1 })
  await expect(page.locator('[data-testid="authors-card-21"]')).toBeVisible()
  await expectRenderableTVPage(page, 'Authors geometry')

  const boxes = await measure(page, {
    topbar: '#appbar',
    toolbar: '#bookshelf-toolbar',
    sortChip: '#bookshelf-toolbar .bb-tv-toolbar-chip:nth-of-type(1)',
    filterChip: '#bookshelf-toolbar .bb-tv-toolbar-chip:nth-of-type(2)',
    grid: '[data-testid="authors-grid"]',
    card1: '[data-testid="authors-card-1"]',
    card2: '[data-testid="authors-card-2"]',
    card7: '[data-testid="authors-card-7"]',
    card8: '[data-testid="authors-card-8"]',
    card21: '[data-testid="authors-card-21"]'
  })

  expect(boxes.topbar).toEqual({ x: 0, y: 0, width: 1920, height: 64 })
  expect(boxes.toolbar).toEqual({ x: 48, y: 96, width: 364, height: 32 })
  expect(boxes.sortChip).toEqual({ x: 48, y: 96, width: 226, height: 32 })
  expect(boxes.filterChip).toEqual({ x: 286, y: 96, width: 126, height: 32 })
  expect(boxes.grid).toEqual({ x: 48, y: 156, width: 1824, height: 880 })
  expect(boxes.card1).toEqual({ x: 48, y: 156, width: 246, height: 280 })
  expect(boxes.card2).toEqual({ x: 310, y: 156, width: 246, height: 280 })
  expect(boxes.card7).toEqual({ x: 1620, y: 156, width: 246, height: 280 })
  expect(boxes.card8).toEqual({ x: 48, y: 452, width: 246, height: 280 })
  expect(boxes.card21).toEqual({ x: 1620, y: 748, width: 246, height: 280 })
  await expect(page.locator('[data-testid="authors-card-1"] .bb-tv-author-name')).toHaveText('Mara Vale')
  await expect(page.locator('[data-testid="authors-card-21"] .bb-tv-author-count')).toHaveText('6 Books')
  await shot(page, '22-authors-grid')
})

test('collections route matches Figma list geometry', async ({ page }) => {
  await activateTV(page)
  await BOOT_ROUTE(page, { path: '/#/bookshelf/collections', name: 'Collections', auth: true, minFocusable: 5 })
  await expect(page.locator('[data-testid="collections-row-5"]')).toBeVisible()
  await expectRenderableTVPage(page, 'Collections geometry')

  const boxes = await measure(page, {
    topbar: '#appbar',
    label: '[data-testid="collections-count-label"]',
    list: '[data-testid="collections-list"]',
    row1: '[data-testid="collections-row-1"]',
    row2: '[data-testid="collections-row-2"]',
    row5: '[data-testid="collections-row-5"]',
    dot1: '[data-testid="collections-row-1"] .bb-tv-bookshelf-entity-dot',
    badge1: '[data-testid="collections-row-count-1"]',
    chevron1: '[data-testid="collections-row-1"] .bb-tv-bookshelf-entity-chevron'
  })

  expect(boxes.topbar).toEqual({ x: 0, y: 0, width: 1920, height: 64 })
  expect(boxes.label).toEqual({ x: 48, y: 96, width: 107, height: 15 })
  expect(boxes.list).toEqual({ x: 48, y: 130, width: 1824, height: 382 })
  expect(boxes.row1).toEqual({ x: 48, y: 130, width: 1824, height: 70 })
  expect(boxes.row2).toEqual({ x: 48, y: 208, width: 1824, height: 70 })
  expect(boxes.row5).toEqual({ x: 48, y: 442, width: 1824, height: 70 })
  expect(boxes.dot1).toEqual({ x: 64, y: 141, width: 48, height: 48 })
  expect(boxes.badge1).toEqual({ x: 1775, y: 154, width: 33, height: 23 })
  expect(boxes.chevron1).toEqual({ x: 1824, y: 151, width: 24, height: 29 })
  await expect(page.locator('[data-testid="collections-count-label"]')).toHaveText('5 COLLECTIONS')
  await expect(page.locator('[data-testid="collections-row-title-1"]')).toHaveText('Sci-Fi Favorites')
  await shot(page, '23-collections-list')
})

test('series route matches Figma list geometry', async ({ page }) => {
  await activateTV(page)
  await BOOT_ROUTE(page, { path: '/#/bookshelf/series', name: 'Series', auth: true, minFocusable: 6 })
  await expect(page.locator('[data-testid="series-row-6"]')).toBeVisible()
  await expectRenderableTVPage(page, 'Series geometry')

  const boxes = await measure(page, {
    topbar: '#appbar',
    label: '[data-testid="series-count-label"]',
    list: '[data-testid="series-list"]',
    row1: '[data-testid="series-row-1"]',
    row2: '[data-testid="series-row-2"]',
    row6: '[data-testid="series-row-6"]',
    dot1: '[data-testid="series-row-1"] .bb-tv-bookshelf-entity-dot',
    badge1: '[data-testid="series-row-count-1"]',
    badge5: '[data-testid="series-row-count-5"]',
    chevron1: '[data-testid="series-row-1"] .bb-tv-bookshelf-entity-chevron'
  })

  expect(boxes.topbar).toEqual({ x: 0, y: 0, width: 1920, height: 64 })
  expect(boxes.label).toEqual({ x: 48, y: 96, width: 61, height: 15 })
  expect(boxes.list).toEqual({ x: 48, y: 130, width: 1824, height: 460 })
  expect(boxes.row1).toEqual({ x: 48, y: 130, width: 1824, height: 70 })
  expect(boxes.row2).toEqual({ x: 48, y: 208, width: 1824, height: 70 })
  expect(boxes.row6).toEqual({ x: 48, y: 520, width: 1824, height: 70 })
  expect(boxes.dot1).toEqual({ x: 64, y: 141, width: 48, height: 48 })
  expect(boxes.badge1).toEqual({ x: 1781, y: 154, width: 27, height: 23 })
  expect(boxes.badge5).toEqual({ x: 1775, y: 466, width: 33, height: 23 })
  expect(boxes.chevron1).toEqual({ x: 1824, y: 151, width: 24, height: 29 })
  await expect(page.locator('[data-testid="series-count-label"]')).toHaveText('6 SERIES')
  await expect(page.locator('[data-testid="series-row-title-1"]')).toHaveText('The Stormlight Archive')
  await expect(page.locator('[data-testid="series-row-meta-5"]')).toHaveText('14 books by Robert Jordan')
  await shot(page, '25-series-list')
})

test('playlists route matches Figma list geometry', async ({ page }) => {
  await activateTV(page)
  await BOOT_ROUTE(page, { path: '/#/bookshelf/playlists', name: 'Playlists', auth: true, minFocusable: 4 })
  await expect(page.locator('[data-testid="playlists-row-4"]')).toBeVisible()
  await expectRenderableTVPage(page, 'Playlists geometry')

  const boxes = await measure(page, {
    topbar: '#appbar',
    label: '[data-testid="playlists-count-label"]',
    list: '[data-testid="playlists-list"]',
    row1: '[data-testid="playlists-row-1"]',
    row2: '[data-testid="playlists-row-2"]',
    row4: '[data-testid="playlists-row-4"]',
    dot1: '[data-testid="playlists-row-1"] .bb-tv-bookshelf-entity-dot',
    badge1: '[data-testid="playlists-row-count-1"]',
    chevron1: '[data-testid="playlists-row-1"] .bb-tv-bookshelf-entity-chevron'
  })

  expect(boxes.topbar).toEqual({ x: 0, y: 0, width: 1920, height: 64 })
  expect(boxes.label).toEqual({ x: 48, y: 96, width: 85, height: 15 })
  expect(boxes.list).toEqual({ x: 48, y: 130, width: 1824, height: 304 })
  expect(boxes.row1).toEqual({ x: 48, y: 130, width: 1824, height: 70 })
  expect(boxes.row2).toEqual({ x: 48, y: 208, width: 1824, height: 70 })
  expect(boxes.row4).toEqual({ x: 48, y: 364, width: 1824, height: 70 })
  expect(boxes.dot1).toEqual({ x: 64, y: 141, width: 48, height: 48 })
  expect(boxes.badge1).toEqual({ x: 1781, y: 154, width: 27, height: 23 })
  expect(boxes.chevron1).toEqual({ x: 1824, y: 151, width: 24, height: 29 })
  await expect(page.locator('[data-testid="playlists-count-label"]')).toHaveText('4 PLAYLISTS')
  await expect(page.locator('[data-testid="playlists-row-title-1"]')).toHaveText('Weekend Queue')
  await shot(page, '24-playlists-list')
})

test('add podcast route matches Figma search-results geometry', async ({ page }) => {
  await activateTV(page)
  await BOOT_ROUTE(page, { path: '/#/bookshelf/add-podcast', name: 'Add Podcast', auth: true, libraryId: 'pod-lib', minFocusable: 5 })
  await page.locator('[data-testid="add-podcast-search-input"]').click()
  await expect(page.locator('[data-testid="add-podcast-native-input"]')).toBeFocused()
  await page.keyboard.type('the history of rome')
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-testid="add-podcast-result-4"]')).toBeVisible()
  await expect(page.locator('[data-testid="add-podcast-search-input"]')).toBeFocused()
  await expectRenderableTVPage(page, 'Add Podcast geometry')

  const boxes = await measure(page, {
    topbar: '#appbar',
    back: '.bb-tv-back-btn',
    breadcrumbTitle: '.bb-tv-breadcrumb-title',
    card: '[data-testid="add-podcast-card"]',
    header: '[data-testid="add-podcast-header"]',
    title: '[data-testid="add-podcast-title"]',
    meta: '[data-testid="add-podcast-meta"]',
    searchLabel: '[data-testid="add-podcast-search-label"]',
    search: '[data-testid="add-podcast-search-row"]',
    input: '[data-testid="add-podcast-search-input"]',
    label: '[data-testid="add-podcast-results-label"]',
    list: '[data-testid="add-podcast-results-list"]',
    row1: '[data-testid="add-podcast-result-1"]',
    row2: '[data-testid="add-podcast-result-2"]',
    row3: '[data-testid="add-podcast-result-3"]',
    row4: '[data-testid="add-podcast-result-4"]',
    cover1: '[data-testid="add-podcast-result-1"] .bb-tv-add-podcast-cover'
  })

  expect(boxes.topbar).toEqual({ x: 0, y: 0, width: 1920, height: 64 })
  expect(boxes.back).toEqual({ x: 32, y: 11, width: 92, height: 42 })
  expect(boxes.breadcrumbTitle).toEqual({ x: 161, y: 22, width: 85, height: 20 })
  expect(boxes.card).toEqual({ x: 160, y: 96, width: 1600, height: 920 })
  expect(boxes.header).toEqual({ x: 208, y: 136, width: 1504, height: 109 })
  expect(boxes.title).toEqual({ x: 208, y: 136, width: 217, height: 45 })
  expect(boxes.meta).toEqual({ x: 208, y: 205, width: 525, height: 20 })
  expect(boxes.searchLabel).toEqual({ x: 208, y: 249, width: 215, height: 16 })
  expect(boxes.search).toEqual({ x: 208, y: 279, width: 1504, height: 56 })
  expect(boxes.input).toEqual({ x: 208, y: 279, width: 1504, height: 56 })
  expect(boxes.label).toEqual({ x: 208, y: 359, width: 220, height: 16 })
  expect(boxes.list).toEqual({ x: 208, y: 399, width: 1504, height: 112 })
  expect(boxes.row1).toEqual({ x: 208, y: 399, width: 112, height: 112 })
  expect(boxes.row2).toEqual({ x: 336, y: 399, width: 112, height: 112 })
  expect(boxes.row3).toEqual({ x: 464, y: 399, width: 112, height: 112 })
  expect(boxes.row4).toEqual({ x: 592, y: 399, width: 112, height: 112 })
  expect(boxes.cover1).toEqual({ x: 224, y: 415, width: 80, height: 80 })
  await expect(page.locator('[data-testid="add-podcast-title"]')).toHaveText('Add a Podcast')
  await expect(page.locator('[data-testid="add-podcast-results-label"]')).toHaveText('Search Results  ·  4 Matches')
  await expect(page.locator('[data-testid="add-podcast-native-input"]')).toHaveValue('the history of rome')
  await shot(page, '28-add-podcast')
})

test('collection detail route matches Figma shelf-band geometry', async ({ page }) => {
  await activateTV(page)
  await BOOT_ROUTE(page, { path: '/#/collection/collection-1', name: 'Collection Detail', auth: true, minFocusable: 12 })
  await expect(page.locator('[data-testid="collection-cover-12"]')).toBeVisible()
  await expectRenderableTVPage(page, 'Collection Detail geometry')

  const boxes = await measure(page, {
    topbar: '#appbar',
    header: '[data-testid="collection-detail-header"]',
    title: '[data-testid="collection-detail-title"]',
    meta: '[data-testid="collection-detail-meta"]',
    shelf1: '[data-testid="collection-shelf-1"]',
    shelf2: '[data-testid="collection-shelf-2"]',
    cover1: '[data-testid="collection-cover-1"]',
    cover2: '[data-testid="collection-cover-2"]',
    cover8: '[data-testid="collection-cover-8"]',
    cover9: '[data-testid="collection-cover-9"]',
    cover12: '[data-testid="collection-cover-12"]',
    label1: '[data-testid="collection-shelf-label-1"]',
    label2: '[data-testid="collection-shelf-label-2"]'
  })

  expect(boxes.topbar).toEqual({ x: 0, y: 0, width: 1920, height: 64 })
  expect(boxes.header).toEqual({ x: 48, y: 96, width: 1824, height: 80 })
  expect(boxes.title).toEqual({ x: 48, y: 96, width: 208, height: 40 })
  expect(boxes.meta).toEqual({ x: 48, y: 144, width: 201, height: 20 })
  expect(boxes.shelf1).toEqual({ x: 48, y: 200, width: 1824, height: 340 })
  expect(boxes.shelf2).toEqual({ x: 48, y: 580, width: 1824, height: 340 })
  expect(boxes.cover1).toEqual({ x: 64, y: 224, width: 140, height: 220 })
  expect(boxes.cover2).toEqual({ x: 284, y: 224, width: 140, height: 220 })
  expect(boxes.cover8).toEqual({ x: 1604, y: 224, width: 140, height: 220 })
  expect(boxes.cover9).toEqual({ x: 64, y: 604, width: 140, height: 220 })
  expect(boxes.cover12).toEqual({ x: 724, y: 604, width: 140, height: 220 })
  expect(boxes.label1).toEqual({ x: 60, y: 512, width: 175, height: 22 })
  expect(boxes.label2).toEqual({ x: 60, y: 892, width: 142, height: 22 })
  await expect(page.locator('[data-testid="collection-detail-title"]')).toHaveText('Sci-Fi Favorites')
  await expect(page.locator('[data-testid="collection-detail-meta"]')).toHaveText('12 books · Updated 3 days ago')
  await expect(page.locator('[data-testid="collection-cover-2"] .bb-tv-collection-cover-title')).toHaveText('Dune')
  await shot(page, '27-collection-detail')
})

test('playlist detail route matches Figma compact list geometry', async ({ page }) => {
  await activateTV(page)
  await BOOT_ROUTE(page, { path: '/#/playlist/playlist-2', name: 'Playlist Detail', auth: true, minFocusable: 8 })
  await expect(page.locator('[data-testid="playlist-detail-row-8"]')).toBeVisible()
  await expectRenderableTVPage(page, 'Playlist Detail geometry')

  const boxes = await measure(page, {
    topbar: '#appbar',
    title: '[data-testid="playlist-detail-title"]',
    meta: '[data-testid="playlist-detail-meta"]',
    list: '[data-testid="playlist-detail-list"]',
    row1: '[data-testid="playlist-detail-row-1"]',
    row2: '[data-testid="playlist-detail-row-2"]',
    row8: '[data-testid="playlist-detail-row-8"]',
    rank1: '[data-testid="playlist-detail-rank-1"]',
    play2: '[data-testid="playlist-detail-row-2"] .bb-tv-playlist-detail-play',
    title1: '[data-testid="playlist-detail-row-title-1"]',
    author1: '[data-testid="playlist-detail-row-author-1"]',
    duration1: '[data-testid="playlist-detail-row-duration-1"]'
  })

  expect(boxes.topbar).toEqual({ x: 0, y: 0, width: 1920, height: 64 })
  expect(boxes.title).toEqual({ x: 48, y: 96, width: 209, height: 40 })
  expect(boxes.meta).toEqual({ x: 48, y: 144, width: 288, height: 20 })
  expect(boxes.list).toEqual({ x: 48, y: 200, width: 1824, height: 508 })
  expect(boxes.row1).toEqual({ x: 48, y: 200, width: 1824, height: 60 })
  expect(boxes.row2).toEqual({ x: 48, y: 264, width: 1824, height: 60 })
  expect(boxes.row8).toEqual({ x: 48, y: 648, width: 1824, height: 60 })
  expect(boxes.rank1).toEqual({ x: 68, y: 218, width: 30, height: 24 })
  expect(boxes.play2).toEqual({ x: 122, y: 283, width: 18, height: 22 })
  expect(boxes.title1).toEqual({ x: 164, y: 219, width: 440, height: 22 })
  expect(boxes.author1).toEqual({ x: 628, y: 220, width: 380, height: 20 })
  expect(boxes.duration1).toEqual({ x: 1798, y: 221, width: 54, height: 19 })
  await expect(page.locator('[data-testid="playlist-detail-title"]')).toHaveText('Road Trip 2026')
  await expect(page.locator('[data-testid="playlist-detail-meta"]')).toHaveText('8 items · 47 hrs 12 min · Created Jun 1, 2026')
  await expect(page.locator('[data-testid="playlist-detail-row-title-2"]')).toHaveText('The Name of the Wind')
  await expect(page.locator('[data-testid="playlist-detail-row-duration-8"]')).toHaveText('12h 23m')
  await shot(page, '26-playlist-detail')
})

test('account route matches Figma dashboard geometry', async ({ page }) => {
  await activateTV(page)
  await BOOT_ROUTE(page, { path: '/#/account', name: 'Account', auth: true, minFocusable: 5 })
  await expectRenderableTVPage(page, 'Account geometry')
  await expect(page.locator('[data-testid="account-hours-listened"] .bb-tv-account-stat-value')).toHaveText('2,341')

  const boxes = await measure(page, {
    topbar: '#appbar',
    profile: '[data-testid="account-profile-card"]',
    avatar: '[data-testid="account-avatar"]',
    name: '[data-testid="account-display-name"]',
    email: '[data-testid="account-email"]',
    badge: '[data-testid="account-admin-badge"]',
    edit: '[data-testid="account-edit-profile"]',
    stats: '[data-testid="account-stats"]',
    books: '[data-testid="account-books-finished"]',
    hours: '[data-testid="account-hours-listened"]',
    days: '[data-testid="account-days-listened"]',
    quickLabel: '[data-testid="account-quick-actions-label"]',
    actions: '[data-testid="account-quick-actions"]',
    actionLibrary: '[data-testid="account-action-library"]',
    actionStats: '[data-testid="account-action-stats"]',
    actionSettings: '[data-testid="account-action-settings"]',
    permissions: '[data-testid="account-permissions"]',
    signout: '[data-testid="account-sign-out"]',
    permissionLibrary: '[data-testid="account-permission-library"]',
    permissionDownloads: '[data-testid="account-permission-downloads"]',
    permissionServer: '[data-testid="account-permission-server"]'
  })

  expect(boxes.topbar).toEqual({ x: 0, y: 0, width: 1920, height: 64 })
  expect(boxes.profile).toEqual({ x: 64, y: 96, width: 1792, height: 200 })
  expect(boxes.avatar).toEqual({ x: 104, y: 126, width: 140, height: 140 })
  expect(boxes.name).toEqual({ x: 282, y: 153, width: 197, height: 40 })
  expect(boxes.email).toEqual({ x: 282, y: 202, width: 153, height: 22 })
  expect(boxes.badge).toEqual({ x: 282, y: 234, width: 56, height: 23 })
  expect(boxes.edit).toEqual({ x: 1686, y: 176, width: 130, height: 40 })
  expect(boxes.stats).toEqual({ x: 64, y: 336, width: 1792, height: 160 })
  expect(boxes.books).toEqual({ x: 64, y: 336, width: 581, height: 160 })
  expect(boxes.hours).toEqual({ x: 669, y: 336, width: 581, height: 160 })
  expect(boxes.days).toEqual({ x: 1275, y: 336, width: 581, height: 160 })
  expect(boxes.quickLabel).toEqual({ x: 64, y: 528, width: 1792, height: 16 })
  expect(boxes.actions).toEqual({ x: 64, y: 564, width: 1792, height: 80 })
  expect(boxes.actionLibrary).toEqual({ x: 64, y: 564, width: 597, height: 80 })
  expect(boxes.actionStats).toEqual({ x: 661, y: 564, width: 597, height: 80 })
  expect(boxes.actionSettings).toEqual({ x: 1259, y: 564, width: 597, height: 80 })
  expect(boxes.permissions).toEqual({ x: 64, y: 676, width: 1792, height: 273 })
  expect(boxes.signout).toEqual({ x: 1692, y: 716, width: 124, height: 46 })
  expect(boxes.permissionLibrary).toEqual({ x: 96, y: 790, width: 1728, height: 48 })
  expect(boxes.permissionDownloads).toEqual({ x: 96, y: 838, width: 1728, height: 48 })
  expect(boxes.permissionServer).toEqual({ x: 96, y: 886, width: 1728, height: 48 })
  await expect(page.locator('[data-testid="account-display-name"]')).toHaveText('Kenny Smith')
  await expect(page.locator('[data-testid="account-email"]')).toHaveText('kenny@example.com')
  await expect(page.locator('[data-testid="account-books-finished"] .bb-tv-account-stat-value')).toHaveText('147')
  await expect(page.locator('[data-testid="account-days-listened"] .bb-tv-account-stat-value')).toHaveText('47')
})

test('search route matches Figma results geometry', async ({ page }) => {
  await activateTV(page)
  await BOOT_ROUTE(page, { path: '/#/search', name: 'Search', auth: true, minFocusable: 1 })
  await page.evaluate(async () => {
    const findSearchPage = (vm, seen = new Set()) => {
      if (!vm || seen.has(vm)) return null
      seen.add(vm)
      if (typeof vm.runSearch === 'function' && Array.isArray(vm.bookResults)) return vm
      for (const child of vm.$children || []) {
        const found = findSearchPage(child, seen)
        if (found) return found
      }
      return null
    }
    const searchPage = findSearchPage(window.$nuxt)
    if (!searchPage) throw new Error('Search page component not found')
    searchPage.search = '1'
    await searchPage.runSearch('1')
    await new Promise((resolve) => searchPage.$nextTick(resolve))
  })
  await expect(page.locator('[data-testid="search-book-row-2"]')).toBeVisible()
  await expectRenderableTVPage(page, 'Search geometry')

  const boxes = await measure(page, {
    topbar: '#appbar',
    searchAction: '.bb-tv-topbar-actions [aria-label="Search"]',
    input: '[data-testid="search-input-control"]',
    booksLabel: '[data-testid="search-label-books"]',
    bookRow1: '[data-testid="search-book-row-1"]',
    bookRow2: '[data-testid="search-book-row-2"]',
    authorsLabel: '[data-testid="search-label-authors"]',
    authorRow1: '[data-testid="search-author-row-1"]',
    seriesLabel: '[data-testid="search-label-series"]',
    seriesRow1: '[data-testid="search-series-row-1"]',
    narratorsLabel: '[data-testid="search-label-narrators"]',
    narratorRow1: '[data-testid="search-narrator-row-1"]'
  })

  expect(boxes.topbar).toEqual({ x: 0, y: 0, width: 1920, height: 64 })
  expect(boxes.searchAction).toEqual({ x: 1636, y: 11, width: 50, height: 42 })
  expect(boxes.input).toEqual({ x: 48, y: 110, width: 1824, height: 60 })
  expect(boxes.booksLabel).toEqual({ x: 48, y: 200, width: 50, height: 16 })
  expect(boxes.bookRow1).toEqual({ x: 48, y: 234, width: 1824, height: 72 })
  expect(boxes.bookRow2).toEqual({ x: 48, y: 314, width: 1824, height: 72 })
  expect(boxes.authorsLabel).toEqual({ x: 48, y: 410, width: 69, height: 16 })
  expect(boxes.authorRow1).toEqual({ x: 48, y: 444, width: 1824, height: 72 })
  expect(boxes.seriesLabel).toEqual({ x: 48, y: 532, width: 52, height: 16 })
  expect(boxes.seriesRow1).toEqual({ x: 48, y: 566, width: 1824, height: 72 })
  expect(boxes.narratorsLabel).toEqual({ x: 48, y: 654, width: 86, height: 16 })
  expect(boxes.narratorRow1).toEqual({ x: 48, y: 688, width: 1824, height: 72 })
  await expect(page.locator('[data-testid="search-input-control"]')).toContainText('1')
  await expect(page.locator('[data-testid="search-label-books"]')).toHaveText('Books')
  await expect(page.locator('[data-testid="search-label-authors"]')).toHaveText('Authors')
  await shot(page, '20-search-results')
})

test('appbar focus ring', async ({ page }) => {
  await activateTV(page)
  await BOOT(page, '/#/bookshelf')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await expectRenderableTVPage(page, 'appbar focus ring')
  await shot(page, '04-appbar-focus')
})

test('connect page — form focused', async ({ page }) => {
  await activateTV(page)
  await seedConnectPage(page)
  await BOOT(page, '/#/connect')
  await page.evaluate(() => {
    const address = document.querySelector('[data-testid="connect-address-control"]')
    if (address && window.$nuxt?.$tvRemote) window.$nuxt.$tvRemote.setFocus(address)
    else address?.focus()
  })
  await page.evaluate(() => document.fonts?.ready)
  const boxes = await measure(page, {
    center: '[data-testid="connect-center"]',
    logo: '[data-testid="connect-logo"]',
    servers: '[data-testid="connect-saved-servers-card"]',
    server1: '[data-testid="connect-server-row-connect-home"]',
    server2: '[data-testid="connect-server-row-connect-vps"]',
    server3: '[data-testid="connect-server-row-connect-work"]',
    add: '[data-testid="connect-add-server"]',
    signin: '[data-testid="connect-signin-card"]',
    address: '[data-testid="connect-address-control"]',
    username: '[data-testid="connect-username-control"]',
    password: '[data-testid="connect-password-control"]',
    footer: '[data-testid="connect-form-footer"]',
    save: '[data-testid="connect-save-toggle"]',
    submit: '[data-testid="connect-signin-button"]',
    version: '[data-testid="connect-footer"]'
  })

  expect(boxes.center).toEqual({ x: 480, y: 80, width: 960, height: 920 })
  expect(boxes.logo).toEqual({ x: 900, y: 80, width: 120, height: 120 })
  expect(boxes.servers).toEqual({ x: 600, y: 345, width: 720, height: 290 })
  expect(boxes.server1).toEqual({ x: 632, y: 396, width: 656, height: 48 })
  expect(boxes.server2).toEqual({ x: 632, y: 456, width: 656, height: 48 })
  expect(boxes.server3).toEqual({ x: 632, y: 516, width: 656, height: 48 })
  expect(boxes.add).toEqual({ x: 632, y: 576, width: 656, height: 48 })
  expect(boxes.signin).toEqual({ x: 600, y: 675, width: 720, height: 320 })
  expect(boxes.address).toEqual({ x: 632, y: 766, width: 656, height: 50 })
  expect(boxes.username).toEqual({ x: 632, y: 862, width: 320, height: 50 })
  expect(boxes.password).toEqual({ x: 968, y: 862, width: 320, height: 50 })
  expect(boxes.footer).toEqual({ x: 632, y: 928, width: 656, height: 43 })
  expect(boxes.save).toEqual({ x: 632, y: 928, width: 128, height: 43 })
  expect(boxes.submit).toEqual({ x: 1157, y: 927, width: 131, height: 46 })
  expect(boxes.version).toEqual({ x: 820, y: 1020, width: 280, height: 16 })
  await expect(page.locator('[data-testid="connect-address-input"]')).toHaveValue('http://192.168.1.100:13378')
  await expect(page.locator('[data-testid="connect-username-input"]')).toHaveValue('admin')
  await expect(page.locator('[data-testid="connect-password-input"]')).toHaveValue('supersecret')
  await expect(page.locator('[data-testid="connect-save-toggle"]')).toContainText('Remember me')
  await expectRenderableTVPage(page, 'connect focused')
  await shot(page, '05-connect-focused')
})

test('native TV text input activation', async ({ page }) => {
  await activateTV(page)
  await BOOT(page, '/#/connect')
  await page.locator('[aria-label="Edit server address"]').click()

  await expect(page.locator('[data-testid="tv-keyboard-modal"]')).toHaveCount(0)
  await expect(page.locator('[data-testid="connect-address-input"]')).toBeFocused()
  await page.keyboard.type('http://192.168.1.')
  await expect(page.locator('[data-testid="connect-address-input"]')).toHaveValue('http://192.168.1.')

  const boxes = await measure(page, {
    center: '[data-testid="connect-center"]',
    signin: '[data-testid="connect-signin-card"]',
    addressControl: '[data-testid="connect-address-control"]',
    addressInput: '[data-testid="connect-address-input"]'
  })

  expect(boxes.center).toEqual({ x: 480, y: 80, width: 960, height: 920 })
  expect(boxes.signin).toEqual({ x: 600, y: 675, width: 720, height: 320 })
  expect(boxes.addressControl).toEqual({ x: 632, y: 766, width: 656, height: 50 })
  expectBoxInside(boxes.addressInput, boxes.addressControl, { minWidth: 620, minHeight: 48, maxInset: 16 })

  await page.keyboard.press('Escape')
  await expect(page.locator('[data-testid="connect-address-input"]')).not.toBeFocused()
  expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('connect-address-control')

  await expectRenderableTVPage(page, 'native TV text input')
  await shot(page, '18-native-text-input')
})

test('side drawer open', async ({ page }) => {
  await activateTV(page)
  await BOOT_ROUTE(page, { path: '/#/bookshelf', name: 'Bookshelf (drawer open)', auth: true })
  await page.locator('[aria-label="Toggle navigation"]').click()
  const drawer = page.locator('#side-drawer-panel')
  await expect(drawer).toHaveClass(/bb-tv-sidebar-expanded/)
  await page.waitForFunction(() => {
    const drawer = document.getElementById('side-drawer-panel')
    if (!drawer) return false
    const rect = drawer.getBoundingClientRect()
    return Math.abs(rect.left - (window.innerWidth - 384)) < 1
  })
  const drawerBox = await drawer.boundingBox()
  expect(drawerBox.x).toBeCloseTo(1536, 0)
  expect(drawerBox.width).toBe(384)
  await expectRenderableTVPage(page, 'side drawer open')
  await shot(page, '07-side-drawer-open')
})

test('sign out confirm modal', async ({ page }) => {
  await activateTV(page)
  await BOOT_ROUTE(page, { path: '/#/bookshelf', name: 'Bookshelf (sign out confirm)', auth: true })
  await page.locator('[aria-label="Toggle navigation"]').click()
  await page.locator('#side-drawer-panel').getByRole('button', { name: 'Sign Out' }).click()

  const modal = page.locator('[data-testid="confirm-modal"]')
  await expect(modal).toBeVisible()
  await page.waitForFunction(() => {
    const drawer = document.getElementById('side-drawer-panel')
    if (!drawer) return false
    return drawer.getBoundingClientRect().left >= window.innerWidth - 1
  })
  await expect(page.getByRole('heading', { name: 'Sign Out?' })).toBeVisible()
  await expect(page.getByText("You'll need to reconnect to Studio to use Bigbookshelf again. Your local downloads will be kept.")).toBeVisible()

  const modalBox = await modal.boundingBox()
  expect(modalBox.x).toBeCloseTo(680, 0)
  expect(modalBox.y).toBeCloseTo(400, 0)
  expect(modalBox.width).toBe(560)
  expect(modalBox.height).toBe(280)

  await expectRenderableTVPage(page, 'sign out confirm modal')
  await shot(page, '08-sign-out-confirm')
})

test('home loading state', async ({ page }) => {
  await bootBookshelfState(page, { personalizedMode: 'loading', personalizedDelayMs: 60000 })

  await expect(page.locator('[data-testid="home-loading-state"]')).toBeVisible()
  const boxes = await measure(page, {
    state: '[data-testid="home-loading-state"]',
    hero: '[data-testid="home-loading-hero"]',
    shelf0: '[data-testid="home-loading-shelf-0"]',
    cover0: '[data-testid="home-loading-cover-0-0"]',
    shelf1: '[data-testid="home-loading-shelf-1"]',
    cover1: '[data-testid="home-loading-cover-1-0"]'
  })

  expect(boxes.state).toEqual({ x: 0, y: 120, width: 1920, height: 960 })
  expect(boxes.hero).toEqual({ x: 0, y: 140, width: 1920, height: 240 })
  expect(boxes.shelf0).toEqual({ x: 32, y: 500, width: 1856, height: 320 })
  expect(boxes.cover0).toEqual({ x: 48, y: 510, width: 200, height: 300 })
  expect(boxes.shelf1).toEqual({ x: 32, y: 880, width: 1856, height: 320 })
  expect(boxes.cover1).toEqual({ x: 48, y: 890, width: 200, height: 300 })

  await shot(page, '11-home-loading')
})

test('home empty state', async ({ page }) => {
  await bootBookshelfState(page, { personalizedMode: 'empty' })

  await expect(page.locator('[data-testid="home-empty-state"]')).toBeVisible()
  const boxes = await measure(page, {
    state: '[data-testid="home-empty-state"]',
    body: '[data-testid="home-empty-body"]'
  })

  expect(boxes.state).toEqual({ x: 0, y: 120, width: 1920, height: 960 })
  expect(boxes.body).toEqual({ x: 0, y: 120, width: 1920, height: 800 })

  await expectRenderableTVPage(page, 'home empty state')
  await shot(page, '12-home-empty')
})

test('home error state', async ({ page }) => {
  await bootBookshelfState(page, { personalizedMode: 'error' })

  await expect(page.locator('[data-testid="home-error-state"]')).toBeVisible()
  await expect(page.getByText(/Offline . content unavailable/).first()).toBeVisible()
  const boxes = await measure(page, {
    state: '[data-testid="home-error-state"]',
    banner: '[data-testid="home-error-banner"]',
    panel0: '[data-testid="home-error-panel-0"]',
    panel1: '[data-testid="home-error-panel-1"]'
  })

  expect(boxes.state).toEqual({ x: 0, y: 120, width: 1920, height: 960 })
  expect(boxes.banner).toEqual({ x: 32, y: 140, width: 1856, height: 80 })
  expect(boxes.panel0).toEqual({ x: 32, y: 250, width: 1856, height: 320 })
  expect(boxes.panel1).toEqual({ x: 32, y: 630, width: 1856, height: 320 })

  await expectRenderableTVPage(page, 'home error state')
  await shot(page, '13-home-error')
})

test('book detail empty state', async ({ page }) => {
  await bootBookDetailState(page, { itemMode: 'empty' })

  await expect(page.locator('[data-testid="book-detail-empty-state"]')).toBeVisible()
  await expect(page.getByText('Book details unavailable')).toBeVisible()
  const boxes = await measure(page, {
    state: '[data-testid="book-detail-empty-state"]',
    body: '[data-testid="book-detail-empty-body"]',
    icon: '.bb-book-detail-empty-icon',
    title: '.bb-book-detail-empty-body h1',
    copy: '.bb-book-detail-empty-body p',
    actions: '[data-testid="book-detail-empty-actions"]',
    home: '[data-testid="book-detail-empty-home"]',
    search: '[data-testid="book-detail-empty-search"]'
  })

  expect(boxes.state).toEqual({ x: 0, y: 64, width: 1920, height: 1016 })
  expect(boxes.body).toEqual({ x: 0, y: 200, width: 1920, height: 800 })
  expect(boxes.icon).toEqual({ x: 900, y: 475, width: 120, height: 144 })
  expect(boxes.title).toEqual({ x: 787, y: 643, width: 346, height: 40 })
  expect(boxes.copy).toEqual({ x: 649, y: 707, width: 622, height: 23 })
  expect(boxes.actions).toEqual({ x: 775, y: 754, width: 370, height: 52 })
  expect(boxes.home).toEqual({ x: 775, y: 754, width: 208, height: 52 })
  expect(boxes.search).toEqual({ x: 999, y: 754, width: 146, height: 52 })

  await expectRenderableTVPage(page, 'book detail empty state')
  await shot(page, '14-book-detail-empty')
})

test('book detail error state', async ({ page }) => {
  await bootBookDetailState(page, { itemMode: 'error' })

  await expect(page.locator('[data-testid="book-detail-error-state"]')).toBeVisible()
  await expect(page.getByText('Could not load book metadata')).toBeVisible()
  const boxes = await measure(page, {
    state: '[data-testid="book-detail-error-state"]',
    banner: '[data-testid="book-detail-error-banner"]',
    retry: '[data-testid="book-detail-error-retry"]',
    cover: '[data-testid="book-detail-error-cover"]',
    info: '[data-testid="book-detail-error-info"]',
    actions: '[data-testid="book-detail-error-actions"]'
  })

  expect(boxes.state).toEqual({ x: 0, y: 64, width: 1920, height: 1016 })
  expect(boxes.banner).toEqual({ x: 64, y: 96, width: 1792, height: 80 })
  expect(boxes.retry).toEqual({ x: 1733, y: 117, width: 99, height: 39 })
  expect(boxes.cover).toEqual({ x: 80, y: 220, width: 340, height: 510 })
  expect(boxes.info).toEqual({ x: 480, y: 220, width: 1360, height: 510 })
  expect(boxes.actions).toEqual({ x: 480, y: 386, width: 639, height: 52 })

  await expectRenderableTVPage(page, 'book detail error state')
  await shot(page, '15-book-detail-error')
})

test('player fullscreen overlay', async ({ page }) => {
  await activateTV(page)
  await BOOT_ROUTE(page, { path: '/#/bookshelf', name: 'Bookshelf (player fullscreen)', auth: true })
  await hydratePlaybackSessionStore(page, { fullscreen: true })

  await expect(page.locator('#streamContainer')).toHaveClass(/fullscreen/)
  await expect(page.locator('.title-author-texts .title-text')).toHaveText('Project Hail Mary')
  await expect(page.locator('.title-author-texts .author-text')).toHaveText('by Andy Weir / Narrated by Ray Porter')

  const boxes = await measure(page, {
    topbar: '.tv-player-topbar',
    minimize: '.tv-player-topbar-minimize',
    more: '.tv-player-topbar-more',
    cover: '.cover-wrapper',
    title: '.title-author-texts',
    actions: '.player-action-bar',
    track: '#playerTrack',
    controls: '#playerControls',
    play: '#playerControls .play-btn'
  })

  expect(boxes.topbar).toEqual({ x: 0, y: 0, width: 1920, height: 80 })
  expect(boxes.minimize).toEqual({ x: 40, y: 15, width: 128, height: 50 })
  expectBoxNear(boxes.more, { x: 1824, y: 14, width: 56, height: 53 })
  expect(boxes.cover).toEqual({ x: 750, y: 180, width: 420, height: 420 })
  expect(boxes.title).toEqual({ x: 660, y: 628, width: 600, height: 78 })
  expect(boxes.actions).toEqual({ x: 660, y: 724, width: 600, height: 100 })
  expect(boxes.track).toEqual({ x: 180, y: 840, width: 1560, height: 56 })
  expect(boxes.controls).toEqual({ x: 660, y: 920, width: 600, height: 104 })
  expect(boxes.play).toEqual({ x: 908, y: 920, width: 104, height: 104 })

  await expectRenderableTVPage(page, 'player fullscreen overlay')
  await shot(page, '09-player-fullscreen')
})

test('sleep timer modal', async ({ page }) => {
  await activateTV(page)
  await BOOT_ROUTE(page, { path: '/#/bookshelf', name: 'Bookshelf (sleep timer modal)', auth: true })
  await hydratePlaybackSessionStore(page, { fullscreen: true })

  await page.locator('.tv-player-action-card').filter({ hasText: 'SLEEP' }).click()
  await expect(page.locator('[data-testid="sleep-timer-modal"]')).toBeVisible()
  await expect(page.getByText('STOP PLAYBACK AFTER')).toBeVisible()

  const boxes = await measure(page, {
    panel: '[data-testid="sleep-timer-modal"]',
    header: '[data-testid="sleep-timer-header"]',
    icon: '.bb-tv-sleep-icon',
    title: '.bb-tv-sleep-header h2',
    body: '[data-testid="sleep-timer-body"]',
    eyebrow: '[data-testid="sleep-timer-eyebrow"]',
    option5: '[data-testid="sleep-timer-option-5"]',
    option90: '[data-testid="sleep-timer-option-90"]',
    footer: '[data-testid="sleep-timer-footer"]',
    copy: '.bb-tv-sleep-footer p',
    done: '[data-testid="sleep-timer-done"]'
  })

  expect(boxes.panel).toEqual({ x: 600, y: 250, width: 720, height: 580 })
  expect(boxes.header).toEqual({ x: 600, y: 250, width: 720, height: 80 })
  expect(boxes.icon).toEqual({ x: 632, y: 273, width: 28, height: 34 })
  expect(boxes.title).toEqual({ x: 1177, y: 275, width: 127, height: 30 })
  expect(boxes.body).toEqual({ x: 600, y: 330, width: 720, height: 420 })
  expect(boxes.eyebrow).toEqual({ x: 624, y: 338, width: 158, height: 15 })
  expect(boxes.option5).toEqual({ x: 624, y: 357, width: 672, height: 48 })
  expect(boxes.option90).toEqual({ x: 624, y: 669, width: 672, height: 48 })
  expect(boxes.footer).toEqual({ x: 600, y: 750, width: 720, height: 80 })
  expect(boxes.copy).toEqual({ x: 632, y: 782, width: 200, height: 16 })
  expect(boxes.done).toEqual({ x: 1141, y: 769, width: 147, height: 42 })

  await expectRenderableTVPage(page, 'sleep timer modal')
  await shot(page, '19-sleep-timer')
})

test('speed picker modal', async ({ page }) => {
  await activateTV(page)
  await BOOT_ROUTE(page, { path: '/#/bookshelf', name: 'Bookshelf (speed picker modal)', auth: true })
  await hydratePlaybackSessionStore(page, { fullscreen: true })

  await page.locator('.tv-player-action-card').filter({ hasText: 'SPEED' }).click()
  await expect(page.locator('[data-testid="speed-picker-modal"]')).toBeVisible()
  await expect(page.locator('[data-testid="speed-picker-value"]')).toHaveText('1.00×')

  const boxes = await measure(page, {
    panel: '[data-testid="speed-picker-modal"]',
    header: '[data-testid="speed-picker-header"]',
    title: '.bb-tv-speed-title',
    close: '.bb-tv-speed-close',
    current: '[data-testid="speed-picker-current"]',
    value: '[data-testid="speed-picker-value"]',
    caption: '.bb-tv-speed-caption',
    slider: '[data-testid="speed-picker-slider"]',
    track: '.bb-tv-speed-slider-track',
    fill: '.bb-tv-speed-slider-fill',
    knob: '.bb-tv-speed-slider-knob',
    presets: '[data-testid="speed-picker-presets"]',
    preset05: '[data-testid="speed-picker-preset-0.5"]',
    preset3: '[data-testid="speed-picker-preset-3"]',
    footer: '[data-testid="speed-picker-footer"]',
    reset: '[data-testid="speed-picker-reset"]',
    done: '[data-testid="speed-picker-done"]'
  })

  expect(boxes.panel).toEqual({ x: 680, y: 230, width: 560, height: 620 })
  expect(boxes.header).toEqual({ x: 680, y: 230, width: 560, height: 80 })
  expect(boxes.title).toEqual({ x: 712, y: 253, width: 208, height: 34 })
  expect(boxes.close).toEqual({ x: 1129, y: 247, width: 95, height: 46 })
  expect(boxes.current).toEqual({ x: 680, y: 310, width: 560, height: 160 })
  expect(boxes.value).toEqual({ x: 873, y: 342, width: 174, height: 91 })
  expect(boxes.caption).toEqual({ x: 919, y: 441, width: 82, height: 18 })
  expect(boxes.slider).toEqual({ x: 680, y: 470, width: 480, height: 32 })
  expect(boxes.track).toEqual({ x: 680, y: 483, width: 480, height: 6 })
  expect(boxes.fill).toEqual({ x: 680, y: 483, width: 240, height: 6 })
  expect(boxes.knob).toEqual({ x: 908, y: 474, width: 24, height: 24 })
  expect(boxes.presets).toEqual({ x: 680, y: 534, width: 560, height: 80 })
  expect(boxes.preset05).toEqual({ x: 712, y: 550, width: 53, height: 32 })
  expect(boxes.preset3).toEqual({ x: 773, y: 582, width: 53, height: 32 })
  expect(boxes.footer).toEqual({ x: 680, y: 614, width: 560, height: 70 })
  expect(boxes.reset).toEqual({ x: 712, y: 630, width: 146, height: 39 })
  expect(boxes.done).toEqual({ x: 1113, y: 628, width: 95, height: 42 })

  await expectRenderableTVPage(page, 'speed picker modal')
  await shot(page, '20-speed-picker')
})

test('add to playlist modal', async ({ page }) => {
  await activateTV(page)
  await BOOT_ROUTE(page, { path: '/#/bookshelf', name: 'Bookshelf (add to playlist modal)', auth: true })
  await openAddPlaylistModal(page)

  await expect(page.locator('[data-testid="add-playlist-modal"]')).toBeVisible()
  await expect(page.getByText('YOUR PLAYLISTS')).toBeVisible()

  const boxes = await measure(page, {
    panel: '[data-testid="add-playlist-modal"]',
    header: '[data-testid="add-playlist-header"]',
    title: '.bb-tv-add-playlist-title',
    close: '.bb-tv-add-playlist-close',
    summary: '[data-testid="add-playlist-summary"]',
    cover: '.bb-tv-add-cover',
    body: '[data-testid="add-playlist-body"]',
    eyebrow: '.bb-tv-add-playlist-eyebrow',
    firstRow: '[data-testid="add-playlist-row-road-trip"]',
    selectedRow: '[data-testid="add-playlist-row-workout"]',
    create: '[data-testid="add-playlist-create"]',
    footer: '[data-testid="add-playlist-footer"]',
    cancel: '[data-testid="add-playlist-cancel"]',
    confirm: '[data-testid="add-playlist-confirm"]'
  })

  expect(boxes.panel).toEqual({ x: 600, y: 240, width: 720, height: 600 })
  expect(boxes.header).toEqual({ x: 600, y: 240, width: 720, height: 70 })
  expect(boxes.title).toEqual({ x: 632, y: 261, width: 176, height: 29 })
  expect(boxes.close).toEqual({ x: 1266, y: 254, width: 38, height: 42 })
  expect(boxes.summary).toEqual({ x: 600, y: 310, width: 720, height: 80 })
  expect(boxes.cover).toEqual({ x: 632, y: 326, width: 48, height: 48 })
  expect(boxes.body).toEqual({ x: 600, y: 390, width: 720, height: 350 })
  expect(boxes.eyebrow).toEqual({ x: 624, y: 406, width: 114, height: 15 })
  expect(boxes.firstRow).toEqual({ x: 624, y: 425, width: 672, height: 56 })
  expect(boxes.selectedRow).toEqual({ x: 624, y: 485, width: 672, height: 56 })
  expect(boxes.create).toEqual({ x: 624, y: 665, width: 672, height: 50 })
  expect(boxes.footer).toEqual({ x: 600, y: 740, width: 720, height: 70 })
  expect(boxes.cancel).toEqual({ x: 960, y: 754, width: 102, height: 42 })
  expect(boxes.confirm).toEqual({ x: 1074, y: 752, width: 214, height: 46 })

  await expectRenderableTVPage(page, 'add to playlist modal')
  await shot(page, '21-add-to-playlist')
})

test('sort and filter sheet', async ({ page }) => {
  await activateTV(page)
  await BOOT_ROUTE(page, { path: '/#/bookshelf', name: 'Bookshelf (sort filter sheet)', auth: true })
  await page.evaluate(async () => {
    await window.$nuxt.$store.dispatch('user/updateUserSettings', {
      mobileOrderBy: 'media.metadata.title',
      mobileOrderDesc: true,
      mobileFilterBy: 'all'
    })
  })

  await page.locator('.bb-tv-toolbar-chip').first().click()
  await expect(page.locator('[data-testid="sort-filter-sheet"]')).toBeVisible()
  await expect(page.getByText('Sort & Filter')).toBeVisible()

  const boxes = await measure(page, {
    panel: '[data-testid="sort-filter-sheet"]',
    handle: '[data-testid="sort-filter-handle"]',
    header: '[data-testid="sort-filter-header"]',
    title: '.bb-tv-sort-header h2',
    close: '[data-testid="sort-filter-close"]',
    sortColumn: '[data-testid="sort-filter-sort-column"]',
    filterColumn: '[data-testid="sort-filter-filter-column"]',
    recent: '[data-testid="sort-filter-sort-recently-added"]',
    titleDesc: '[data-testid="sort-filter-sort-title-desc"]',
    duration: '[data-testid="sort-filter-sort-duration"]',
    all: '[data-testid="sort-filter-filter-all"]',
    podcasts: '[data-testid="sort-filter-filter-podcasts"]'
  })

  expect(boxes.panel).toEqual({ x: 0, y: 360, width: 1920, height: 720 })
  expect(boxes.handle).toEqual({ x: 930, y: 376, width: 60, height: 4 })
  expect(boxes.header).toEqual({ x: 0, y: 396, width: 1920, height: 70 })
  expect(boxes.title).toEqual({ x: 64, y: 414, width: 150, height: 35 })
  expect(boxes.close).toEqual({ x: 1763, y: 409, width: 93, height: 44 })
  expect(boxes.sortColumn).toEqual({ x: 64, y: 466, width: 420, height: 363 })
  expect(boxes.filterColumn).toEqual({ x: 532, y: 466, width: 420, height: 421 })
  expect(boxes.recent).toEqual({ x: 64, y: 490, width: 420, height: 50 })
  expect(boxes.titleDesc).toEqual({ x: 64, y: 606, width: 420, height: 50 })
  expect(boxes.duration).toEqual({ x: 64, y: 780, width: 420, height: 50 })
  expect(boxes.all).toEqual({ x: 532, y: 490, width: 420, height: 50 })
  expect(boxes.podcasts).toEqual({ x: 532, y: 838, width: 420, height: 50 })

  await expectRenderableTVPage(page, 'sort and filter sheet')
  await shot(page, '22-sort-filter')
})

test('mini player overlay', async ({ page }) => {
  await activateTV(page)
  await BOOT_ROUTE(page, { path: '/#/bookshelf', name: 'Bookshelf (mini player)', auth: true })
  await hydratePlaybackSessionStore(page, { fullscreen: false })

  await expect(page.locator('#streamContainer')).not.toHaveClass(/fullscreen/)
  await expect(page.locator('.title-author-texts .title-text')).toHaveText('Project Hail Mary')
  await expect(page.locator('.title-author-texts .author-text')).toHaveText('Ch 4 - Rocky / Andy Weir')

  const boxes = await measure(page, {
    bar: '#playerContent',
    cover: '.cover-wrapper',
    title: '.title-author-texts',
    track: '#playerTrack',
    controls: '#playerControls',
    play: '#playerControls .play-btn'
  })

  expect(boxes.bar).toEqual({ x: 0, y: 960, width: 1920, height: 120 })
  expect(boxes.cover).toEqual({ x: 24, y: 980, width: 80, height: 80 })
  expect(boxes.title).toEqual({ x: 124, y: 997, width: 178, height: 46 })
  expect(boxes.track).toEqual({ x: 322, y: 999, width: 1271, height: 40 })
  expect(boxes.controls).toEqual({ x: 1624, y: 984, width: 272, height: 72 })
  expect(boxes.play).toEqual({ x: 1724, y: 984, width: 72, height: 72 })

  await expectRenderableTVPage(page, 'mini player overlay')
  await shot(page, '10-mini-player')
})

test('player network lost state', async ({ page }) => {
  await activateTV(page)
  await BOOT_ROUTE(page, { path: '/#/bookshelf', name: 'Bookshelf (player network lost)', auth: true })
  await hydratePlaybackSessionStore(page, { fullscreen: true, networkConnected: false })

  await expect(page.locator('#streamContainer')).toHaveClass(/fullscreen/)
  await expect(page.locator('[data-testid="player-network-lost-state"]')).toBeVisible()
  await expect(page.getByText('Connection lost')).toBeVisible()
  const boxes = await measure(page, {
    topbar: '.tv-player-topbar',
    minimize: '.tv-player-topbar-minimize',
    more: '.tv-player-topbar-more',
    panel: '[data-testid="player-network-lost-state"]',
    icon: '.tv-player-network-lost-icon',
    title: '.tv-player-network-lost h1',
    copy: '.tv-player-network-lost p',
    reconnect: '[data-testid="player-network-reconnect"]'
  })

  expect(boxes.topbar).toEqual({ x: 0, y: 0, width: 1920, height: 80 })
  expect(boxes.minimize).toEqual({ x: 40, y: 15, width: 128, height: 50 })
  expectBoxNear(boxes.more, { x: 1824, y: 14, width: 56, height: 53 })
  expect(boxes.panel).toEqual({ x: 360, y: 250, width: 1200, height: 320 })
  expect(boxes.icon).toEqual({ x: 920, y: 285, width: 80, height: 96 })
  expect(boxes.title).toEqual({ x: 850, y: 397, width: 221, height: 40 })
  expect(boxes.copy).toEqual({ x: 715, y: 453, width: 490, height: 20 })
  expect(boxes.reconnect).toEqual({ x: 881, y: 489, width: 158, height: 46 })

  await expectRenderableTVPage(page, 'player network lost state')
  await shot(page, '16-player-network-lost')
})

test('player screensaver state', async ({ page }) => {
  await activateTV(page)
  await BOOT_ROUTE(page, { path: '/#/bookshelf', name: 'Bookshelf (player screensaver)', auth: true })
  await hydratePlaybackSessionStore(page, { fullscreen: true, screensaver: true, screensaverNowIso: '2026-06-27T22:42:00' })

  await expect(page.locator('#streamContainer')).toHaveClass(/fullscreen/)
  await expect(page.locator('[data-testid="player-screensaver-state"]')).toBeVisible()
  await expect(page.locator('[data-testid="screensaver-time"]')).toHaveText('10:42 PM')
  await expect(page.locator('[data-testid="screensaver-date"]')).toHaveText('Saturday, June 27')
  await expect(page.locator('[data-testid="screensaver-cover-image"]')).toBeVisible()
  await expect
    .poll(() =>
      page.locator('[data-testid="screensaver-cover-image"]').evaluate((img) => ({
        complete: img.complete,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight
      }))
    )
    .toEqual({ complete: true, naturalWidth: 360, naturalHeight: 360 })
  const boxes = await measure(page, {
    state: '[data-testid="player-screensaver-state"]',
    time: '[data-testid="screensaver-time"]',
    date: '[data-testid="screensaver-date"]',
    cover: '[data-testid="screensaver-cover"]',
    title: '[data-testid="screensaver-title"]',
    byline: '[data-testid="screensaver-byline"]',
    eyebrow: '[data-testid="screensaver-eyebrow"]',
    nowPlaying: '[data-testid="screensaver-now-playing"]',
    dismiss: '[data-testid="screensaver-dismiss"]'
  })

  expect(boxes.state).toEqual({ x: 0, y: 0, width: 1920, height: 1080 })
  expect(boxes.time).toEqual({ x: 0, y: 60, width: 1920, height: 112 })
  expect(boxes.date).toEqual({ x: 0, y: 170, width: 1920, height: 28 })
  expect(boxes.cover).toEqual({ x: 780, y: 260, width: 360, height: 360 })
  expect(boxes.title).toEqual({ x: 680, y: 660, width: 560, height: 56 })
  expect(boxes.byline).toEqual({ x: 680, y: 728, width: 560, height: 28 })
  expect(boxes.eyebrow).toEqual({ x: 0, y: 800, width: 1920, height: 16 })
  expect(boxes.nowPlaying).toEqual({ x: 0, y: 826, width: 1920, height: 24 })
  expect(boxes.dismiss).toEqual({ x: 0, y: 980, width: 1920, height: 18 })

  await expectRenderableTVPage(page, 'player screensaver state')
  await shot(page, '17-player-screensaver')
})

test('root redirect', async ({ page }) => {
  await activateTV(page)
  await BOOT(page, '/')
  await expectRenderableTVPage(page, 'root redirect')
  await shot(page, '06-root')
})

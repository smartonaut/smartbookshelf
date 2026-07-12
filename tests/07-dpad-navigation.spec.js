/**
 * D-pad navigation readiness suite.
 *
 * Two tiers:
 *  1. Structural invariants — deterministic, no server required. They drive the
 *     REAL shipped TVRemoteHandler against an injected, controlled DOM so the
 *     spatial-navigation rules (move, row-edge bottom-out, hold-to-appbar) are
 *     verified without depending on live content.
 *  2. Per-route focusability audit — iterates tests/routes.js and asserts that
 *     no visible clickable region is unreachable by the remote. Self-expanding:
 *     new pages are covered by adding one line to the manifest.
 */
const { test, expect } = require('@playwright/test')
const { connectToServer, SERVER_CONFIGS } = require('./helpers')
const ROUTES = require('./routes')
const nav = require('./nav-helpers')
const { BOOT, BOOT_ROUTE } = require('./route-boot')
const { bookItem, hydrateAuthenticatedSessionStore, hydratePlaybackSessionStore, markMockSocketConnected, mockAudiobookshelf, seedAuthenticatedSession, seedConnectPage, seedDownloadingPage, seedDownloadsPage, seedLogsPage } = require('./mock-audiobookshelf')

// ── Tier 1: structural invariants (no server) ──────────────────────────────

test.describe('D-pad spatial navigation (controlled DOM)', () => {
  test.beforeEach(async ({ page }) => {
    await BOOT(page, '/#/bookshelf')
    // Ensure the handler is present before we drive it.
    const ready = await page.evaluate(() => !!window.$nuxt?.$tvRemote)
    expect(ready, 'TVRemoteHandler should be injected as $nuxt.$tvRemote').toBe(true)
  })

  test('arrow keys move focus to the correct spatial neighbor', async ({ page }) => {
    await nav.injectFocusGrid(page, { rows: 3, cols: 3 })
    await nav.focusTile(page, 1, 1) // center

    await nav.pressKey(page, 'ArrowRight')
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('tile-r1-c2')

    await nav.pressKey(page, 'ArrowDown')
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('tile-r2-c2')

    await nav.pressKey(page, 'ArrowLeft')
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('tile-r2-c1')

    await nav.pressKey(page, 'ArrowUp')
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('tile-r1-c1')

    await nav.removeFocusGrid(page)
  })

  test('right at the row edge bottoms out (no wrap to a different row)', async ({ page }) => {
    await nav.injectFocusGrid(page, { rows: 3, cols: 3 })
    await nav.focusTile(page, 1, 2) // rightmost in middle row

    await nav.pressKey(page, 'ArrowRight')
    // Must NOT jump to tile-r0-c0 or any other row — focus stays put.
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('tile-r1-c2')

    await nav.removeFocusGrid(page)
  })

  test('left at the row edge bottoms out', async ({ page }) => {
    await nav.injectFocusGrid(page, { rows: 3, cols: 3 })
    await nav.focusTile(page, 2, 0) // leftmost in last row

    await nav.pressKey(page, 'ArrowLeft')
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('tile-r2-c0')

    await nav.removeFocusGrid(page)
  })

  test('focused element receives the webos-focused class (visible focus state)', async ({ page }) => {
    await nav.injectFocusGrid(page, { rows: 2, cols: 2 })
    await nav.focusTile(page, 0, 0)
    const focused = await nav.getFocused(page)
    expect(focused).not.toBeNull()
    expect(focused.hasFocusedClass).toBe(true)
    await nav.removeFocusGrid(page)
  })
})

// ── Tier 1b: the audit's own contract (guards the heuristic) ───────────────

test.describe('Focusability audit self-check', () => {
  test('flags a clickable element with no focusable self/ancestor/descendant', async ({ page }) => {
    await BOOT(page, '/#/bookshelf')
    await page.evaluate(() => {
      const d = document.createElement('div')
      d.id = 'orphan-clickable'
      d.className = 'cursor-pointer'
      d.textContent = 'orphan'
      d.style.cssText = 'position:fixed;top:300px;left:300px;width:100px;height:40px;z-index:99999;'
      document.body.appendChild(d)
    })
    const orphans = await nav.findUnreachableClickables(page)
    expect(orphans.some((o) => o.text === 'orphan')).toBe(true)
    await page.evaluate(() => document.getElementById('orphan-clickable')?.remove())
  })

  test('does NOT flag a clickable element that is itself focusable', async ({ page }) => {
    await BOOT(page, '/#/bookshelf')
    await page.evaluate(() => {
      const d = document.createElement('div')
      d.id = 'ok-clickable'
      d.className = 'cursor-pointer'
      d.setAttribute('data-focusable', '')
      d.textContent = 'reachable'
      d.style.cssText = 'position:fixed;top:340px;left:300px;width:100px;height:40px;z-index:99999;'
      document.body.appendChild(d)
    })
    const orphans = await nav.findUnreachableClickables(page)
    expect(orphans.some((o) => o.text === 'reachable')).toBe(false)
    await page.evaluate(() => document.getElementById('ok-clickable')?.remove())
  })
})

// ── Tier 1c: reusable Figma focus component contracts ─────────────────────

test.describe('Figma focus component contracts', () => {
  async function focusSelector(page, selector) {
    await page.evaluate((focusSelector) => {
      const el = document.querySelector(focusSelector)
      if (!el) throw new Error(`Missing focus target: ${focusSelector}`)
      if (window.$nuxt?.$tvRemote) window.$nuxt.$tvRemote.setFocus(el)
      else el.focus()
    }, selector)
    await page.waitForTimeout(80)
  }

  test('book card focus uses the Figma TV ring and scale contract', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/bookshelf', name: 'Bookshelf (book card focus)', auth: true })
    await expect(page.locator('[id^="book-card-"]').first()).toBeVisible()

    await focusSelector(page, '[id^="book-card-"]')
    await page.waitForTimeout(260)
    const focusStyle = await page.locator('[id^="book-card-"]').first().evaluate((el) => {
      const style = window.getComputedStyle(el)
      const scale = style.transform.match(/^matrix\(([^,]+)/)?.[1] || '1'
      return {
        width: el.offsetWidth,
        height: el.offsetHeight,
        boxShadow: style.boxShadow,
        scale: Number(scale),
        transitionDuration: style.transitionDuration
      }
    })

    expect(focusStyle.width).toBe(200)
    expect(focusStyle.height).toBe(300)
    expect(focusStyle.boxShadow).toContain('4px')
    expect(focusStyle.boxShadow).toContain('10px')
    expect(focusStyle.scale).toBeCloseTo(1.05, 2)
    expect(focusStyle.transitionDuration).toContain('0.2s')
  })

  test('square cover variants use the Figma TV dimensions', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/bookshelf', name: 'Bookshelf (square cover variant)', auth: true, libraryId: 'pod-lib' })
    const card = page.locator('[id^="book-card-"]').first()
    await expect(card).toBeVisible()

    const cardBox = await card.evaluate((el) => {
      const rect = el.getBoundingClientRect()
      return {
        width: Math.round(rect.width),
        height: Math.round(rect.height)
      }
    })

    expect(cardBox).toEqual({ width: 200, height: 200 })
  })

  test('settings switch rows are the D-pad focus target and toggle on OK', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/settings', name: 'Settings (toggle focus)', auth: true, minFocusable: 5 })
    const row = page.locator('[data-testid="settings-bookshelf-view-row"]')
    await expect(row).toBeVisible()

    await focusSelector(page, '[data-testid="settings-bookshelf-view-row"]')
    const before = await row.getAttribute('aria-checked')
    const focusStyle = await row.evaluate((el) => {
      const rect = el.getBoundingClientRect()
      const style = window.getComputedStyle(el)
      return {
        x: Math.round(rect.x),
        y: Math.round(rect.y),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
        backgroundColor: style.backgroundColor,
        borderColor: style.borderColor,
        boxShadow: style.boxShadow,
        role: el.getAttribute('role'),
        transform: style.transform
      }
    })

    expect(focusStyle.x).toBe(64)
    expect(focusStyle.y).toBe(124)
    expect(focusStyle.width).toBe(1792)
    expect(focusStyle.height).toBe(56)
    expect(focusStyle.role).toBe('switch')
    expect(focusStyle.backgroundColor).toBe('rgb(56, 56, 56)')
    expect(focusStyle.borderColor).toBe('rgb(26, 214, 145)')
    expect(focusStyle.boxShadow).toContain('inset')
    expect(focusStyle.transform).toBe('none')

    await nav.pressKey(page, 'Enter')
    await expect(row).toHaveAttribute('aria-checked', before === 'true' ? 'false' : 'true')
  })

  test('local media grid cards move focus with the D-pad', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/localMedia/folders', name: 'Local Folders (grid focus)', auth: true, local: true })
    const folderCard = page.locator('[data-testid="local-folder-card-1"]')
    const addCard = page.locator('[data-testid="local-folder-add-card"]')
    await expect(folderCard).toBeVisible()
    await expect(addCard).toBeVisible()

    await focusSelector(page, '[data-testid="local-folder-card-1"]')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('local-folder-card-1')

    await nav.pressKey(page, 'ArrowRight')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('local-folder-add-card')

    await nav.pressKey(page, 'ArrowLeft')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('local-folder-card-1')
  })

  test('button and list row primitives use the Figma component library focus states', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/bookshelf', name: 'Bookshelf (component primitives)', auth: true })

    await page.evaluate((libraryItem) => {
      window.$nuxt.$store.commit('globals/setSelectedPlaylistItems', [{ libraryItem, episode: null }])
      window.$nuxt.$store.commit('globals/setShowPlaylistsAddCreateModal', true)
    }, bookItem)
    await expect(page.locator('[data-testid="add-playlist-modal"]')).toBeVisible()

    const row = page.locator('[data-testid="add-playlist-row-playlist-1"]')
    await expect(row).toBeVisible()
    await focusSelector(page, '[data-testid="add-playlist-row-playlist-1"]')
    await page.waitForTimeout(220)

    const rowState = await row.evaluate((el) => {
      const style = window.getComputedStyle(el)
      return {
        ariaSelected: el.getAttribute('aria-selected'),
        borderColor: style.borderColor,
        boxShadow: style.boxShadow,
        classes: Array.from(el.classList),
        transform: style.transform
      }
    })

    expect(rowState.classes).toContain('bb-tv-list-row')
    expect(rowState.classes).toContain('bb-tv-list-row-selected')
    expect(rowState.classes).toContain('bb-tv-add-playlist-row-selected')
    expect(rowState.ariaSelected).toBe('true')
    expect(rowState.borderColor).toBe('rgb(26, 214, 145)')
    expect(rowState.boxShadow).toContain('inset')
    expect(rowState.boxShadow).toContain('3px')
    expect(rowState.transform).toBe('none')

    const cancel = page.locator('[data-testid="add-playlist-cancel"]')
    const confirm = page.locator('[data-testid="add-playlist-confirm"]')
    await expect(cancel).toHaveClass(/bb-tv-button-secondary/)
    await expect(confirm).toHaveClass(/bb-tv-button-primary/)

    await focusSelector(page, '[data-testid="add-playlist-confirm"]')
    await page.waitForTimeout(220)
    const confirmState = await confirm.evaluate((el) => {
      const style = window.getComputedStyle(el)
      return {
        backgroundColor: style.backgroundColor,
        boxShadow: style.boxShadow,
        classes: Array.from(el.classList),
        transform: style.transform
      }
    })

    expect(confirmState.classes).toContain('bb-tv-button')
    expect(confirmState.classes).toContain('bb-tv-button-primary')
    expect(confirmState.backgroundColor).toBe('rgb(26, 214, 145)')
    expect(confirmState.boxShadow).toContain('3px')
    expect(confirmState.transform).toBe('none')
  })

  test('toast notifications use the Figma TV component library shell', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/bookshelf', name: 'Bookshelf (toast primitives)', auth: true })

    await page.evaluate(() => {
      window.$nuxt.$toast.clear()
      window.$nuxt.$toast.success('Added to Fixture Playlist', { timeout: false })
      window.$nuxt.$toast.info('Sleep timer set for 30 minutes', { timeout: false })
      window.$nuxt.$toast.error('Could not connect to Home Server', { timeout: false })
    })

    const toasts = page.locator('.Vue-Toastification__toast.bb-tv-toast')
    await expect(toasts).toHaveCount(3)
    await expect(page.locator('.Vue-Toastification__toast--success.bb-tv-toast')).toHaveCount(1)
    await expect(page.locator('.Vue-Toastification__toast--info.bb-tv-toast')).toHaveCount(1)
    await expect(page.locator('.Vue-Toastification__toast--error.bb-tv-toast')).toHaveCount(1)

    const toastStyle = await toasts.first().evaluate((el) => {
      const rect = el.getBoundingClientRect()
      const style = window.getComputedStyle(el)
      return {
        backgroundColor: style.backgroundColor,
        borderRadius: style.borderRadius,
        borderWidth: style.borderWidth,
        boxShadow: style.boxShadow,
        height: Math.round(rect.height),
        minHeight: style.minHeight
      }
    })

    expect(toastStyle.height).toBeGreaterThanOrEqual(64)
    expect(toastStyle.minHeight).toBe('64px')
    expect(toastStyle.borderRadius).toBe('8px')
    expect(toastStyle.borderWidth).toBe('2px')
    expect(toastStyle.backgroundColor).toBe('rgb(56, 56, 56)')
    expect(toastStyle.boxShadow).toContain('32px')
  })
})

// ── Tier 2: per-route focusability audit (best-effort server) ──────────────

test.describe('Per-route focusability audit', () => {
  async function seedLoadedRouteState(page, route) {
    if (route.name === 'Downloads') await seedDownloadsPage(page)
    if (route.name === 'Downloading') await seedDownloadingPage(page)
    if (route.name === 'Logs') await seedLogsPage(page)
  }

  for (const route of ROUTES) {
    test(`${route.name} (${route.path}) — every clickable region is remote-reachable`, async ({ page }) => {
      await BOOT_ROUTE(page, route)
      await seedLoadedRouteState(page, route)

      const orphans = await nav.findUnreachableClickables(page)
      expect(
        orphans,
        `Unreachable clickable regions on ${route.path}:\n` +
          orphans.map((o) => `  <${o.tag} class="${o.classes}"> "${o.text}"`).join('\n')
      ).toEqual([])
    })

    test(`${route.name} (${route.path}) — has focusable content and sets initial focus`, async ({ page }) => {
      await BOOT_ROUTE(page, route)
      await seedLoadedRouteState(page, route)

      const count = await nav.countFocusable(page)
      expect(count).toBeGreaterThanOrEqual(route.minFocusable ?? 1)

      if ((route.minFocusable ?? 1) > 0) {
        // The plugin's router.afterEach should have placed focus on visible content.
        await page
          .waitForFunction(() => {
            const active = document.activeElement
            return !!active && active !== document.body && active !== document.documentElement
          }, null, { timeout: 2500 })
          .catch(() => {})
        const focused = await nav.getFocused(page)
        expect(focused, 'an element should be focused after load').not.toBeNull()
        expect(focused.inViewport, 'initial focus must be on a visible element').toBe(true)
      }
    })
  }
})

test.describe('Stats TV navigation', () => {
  test('recent listening sessions are D-pad rows and open their item page', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/stats', name: 'Stats', auth: true, minFocusable: 1 })
    await expect(page.locator('[data-testid="stats-session-row-1"]')).toBeVisible()

    await page.waitForFunction(() => document.activeElement?.dataset?.testid === 'stats-session-row-1')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('stats-session-row-1')

    await nav.pressKey(page, 'ArrowDown')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('stats-session-row-2')

    await nav.pressKey(page, 'Enter')
    await expect(page).toHaveURL(/#\/item\/item-1/)
  })
})

test.describe('Logs TV navigation', () => {
  test('action bar moves by D-pad and opens the log actions dialog', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/logs', name: 'Logs', auth: true, minFocusable: 3 })
    await seedLogsPage(page)
    await expect(page.locator('[data-testid="logs-row-18"]')).toBeVisible()

    await page.waitForFunction(() => document.activeElement?.dataset?.testid === 'logs-copy-button')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('logs-copy-button')

    await nav.pressKey(page, 'ArrowRight')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('logs-share-button')

    await nav.pressKey(page, 'ArrowRight')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('logs-more-button')

    await nav.pressKey(page, 'Enter')
    await expect(page.locator('.modal-bg, .modal-card, [role="dialog"]').first()).toBeVisible()

    const orphans = await nav.findUnreachableClickables(page)
    expect(
      orphans,
      `Unreachable clickable regions with logs action dialog open:\n` +
        orphans.map((o) => `  <${o.tag} class="${o.classes}"> "${o.text}"`).join('\n')
    ).toEqual([])
  })
})

test.describe('Downloads TV navigation', () => {
  test('downloaded media rows move by D-pad and open local media', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/downloads', name: 'Downloads', auth: true, local: true, minFocusable: 1 })
    await seedDownloadsPage(page)
    await expect(page.locator('[data-testid="downloads-row-8"]')).toBeVisible()

    await page.waitForFunction(() => document.activeElement?.dataset?.testid === 'downloads-row-1')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('downloads-row-1')

    await nav.pressKey(page, 'ArrowDown')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('downloads-row-2')

    await nav.pressKey(page, 'Enter')
    await expect(page).toHaveURL(/#\/localMedia\/item\/download-local-2/)
  })
})

test.describe('Downloading TV navigation', () => {
  test('active download rows move by D-pad and open their server item', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/downloading', name: 'Downloading', auth: true, local: true, minFocusable: 3 })
    await seedDownloadingPage(page)
    await expect(page.locator('[data-testid="downloading-row-3"]')).toBeVisible()

    await page.waitForFunction(() => document.activeElement?.dataset?.testid === 'downloading-row-1')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('downloading-row-1')

    await page.keyboard.press('ArrowDown')
    await page.waitForFunction(() => document.activeElement?.dataset?.testid === 'downloading-row-2')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('downloading-row-2')

    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/#\/item\/item-2/)
  })
})

test.describe('Authors TV navigation', () => {
  test('toolbar moves into the author grid and opens an author filter', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/bookshelf/authors', name: 'Authors', auth: true, minFocusable: 3 })
    await expect(page.locator('[data-testid="authors-card-21"]')).toBeVisible()

    await page.evaluate(() => {
      const sort = document.querySelector('#bookshelf-toolbar .bb-tv-toolbar-chip:nth-of-type(1)')
      if (!sort) throw new Error('Missing authors sort chip')
      window.$nuxt?.$tvRemote?.setFocus(sort)
      if (!window.$nuxt?.$tvRemote) sort.focus()
    })
    await page.waitForFunction(() => document.activeElement?.textContent?.includes('Sort:'))

    await nav.pressKey(page, 'ArrowDown')
    await page.waitForFunction(() => document.activeElement?.dataset?.testid === 'authors-card-1')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('authors-card-1')

    await nav.pressKey(page, 'ArrowRight')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('authors-card-2')

    await nav.pressKey(page, 'ArrowDown')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('authors-card-9')

    await nav.pressKey(page, 'Enter')
    await expect(page).toHaveURL(/#\/bookshelf\/library\?filter=authors\.YXV0aG9yLTk%3D/)
  })
})

test.describe('Bookshelf entity-list TV navigation', () => {
  async function focusByTestId(page, testId) {
    await page.evaluate((id) => {
      const el = document.querySelector(`[data-testid="${id}"]`)
      if (!el) throw new Error(`Missing focus target: ${id}`)
      window.$nuxt?.$tvRemote?.setFocus(el)
      if (!window.$nuxt?.$tvRemote) el.focus()
    }, testId)
    await page.waitForTimeout(80)
  }

  test('collection rows move by D-pad and open collection detail', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/bookshelf/collections', name: 'Collections', auth: true, minFocusable: 5 })
    await expect(page.locator('[data-testid="collections-row-5"]')).toBeVisible()

    await focusByTestId(page, 'collections-row-1')
    await nav.pressKey(page, 'ArrowDown')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('collections-row-2')

    await nav.pressKey(page, 'Enter')
    await expect(page).toHaveURL(/#\/collection\/collection-2/)
  })

  test('playlist rows move by D-pad and open playlist detail', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/bookshelf/playlists', name: 'Playlists', auth: true, minFocusable: 4 })
    await expect(page.locator('[data-testid="playlists-row-4"]')).toBeVisible()

    await focusByTestId(page, 'playlists-row-1')
    await nav.pressKey(page, 'ArrowDown')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('playlists-row-2')

    await nav.pressKey(page, 'Enter')
    await expect(page).toHaveURL(/#\/playlist\/playlist-2/)
  })

  test('series rows move by D-pad and open series detail', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/bookshelf/series', name: 'Series', auth: true, minFocusable: 6 })
    await expect(page.locator('[data-testid="series-row-6"]')).toBeVisible()

    await focusByTestId(page, 'series-row-1')
    await nav.pressKey(page, 'ArrowDown')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('series-row-2')

    await nav.pressKey(page, 'Enter')
    await expect(page).toHaveURL(/#\/bookshelf\/series\/series-2/)
  })
})

test.describe('Playlist Detail TV navigation', () => {
  test('active playlist row receives initial focus and opens its item', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/playlist/playlist-2', name: 'Playlist Detail', auth: true, minFocusable: 8 })
    await expect(page.locator('[data-testid="playlist-detail-row-8"]')).toBeVisible()
    await page.waitForFunction(() => document.activeElement?.dataset?.testid === 'playlist-detail-row-2')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('playlist-detail-row-2')

    await nav.pressKey(page, 'ArrowDown')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('playlist-detail-row-3')

    await nav.pressKey(page, 'ArrowUp')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('playlist-detail-row-2')

    await nav.pressKey(page, 'Enter')
    await expect(page).toHaveURL(/#\/item\/road-trip-2/)
  })
})

test.describe('Collection Detail TV navigation', () => {
  test('collection covers move across shelves and open the selected book', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/collection/collection-1', name: 'Collection Detail', auth: true, minFocusable: 12 })
    await expect(page.locator('[data-testid="collection-cover-12"]')).toBeVisible()
    await page.waitForFunction(() => document.activeElement?.dataset?.testid === 'collection-cover-1')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('collection-cover-1')

    await nav.pressKey(page, 'ArrowRight')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('collection-cover-2')

    await nav.pressKey(page, 'ArrowDown')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('collection-cover-10')

    await nav.pressKey(page, 'Enter')
    await expect(page).toHaveURL(/#\/item\/collection-book-10/)
  })
})

test.describe('Add Podcast TV navigation', () => {
  async function focusByTestId(page, testId) {
    await page.evaluate((id) => {
      const el = document.querySelector(`[data-testid="${id}"]`)
      if (!el) throw new Error(`Missing focus target: ${id}`)
      window.$nuxt?.$tvRemote?.setFocus(el)
      if (!window.$nuxt?.$tvRemote) el.focus()
    }, testId)
    await page.waitForTimeout(80)
  }

  test('search results and review flow are remote-reachable without keyboard-on-focus', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/bookshelf/add-podcast', name: 'Add Podcast', auth: true, libraryId: 'pod-lib', minFocusable: 5 })
    await expect(page.locator('[data-testid="add-podcast-result-3"]')).toBeVisible()

    await page.waitForFunction(() => document.activeElement?.dataset?.testid === 'add-podcast-search-input')
    await expect(page.locator('[data-testid="tv-keyboard-modal"]')).toHaveCount(0)

    await nav.pressKey(page, 'ArrowDown')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('add-podcast-result-1')
    await expect(page.locator('[data-testid="tv-keyboard-modal"]')).toHaveCount(0)

    await nav.pressKey(page, 'ArrowRight')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('add-podcast-result-2')

    await nav.pressKey(page, 'Enter')
    await expect(page.locator('[data-testid="add-podcast-review-panel"]')).toBeVisible()
    await expect(page.locator('[data-testid="add-podcast-review-name"]')).toHaveText('Chapter Markers')
    await page.waitForFunction(() => document.activeElement?.dataset?.testid === 'add-podcast-submit')

    await focusByTestId(page, 'add-podcast-auto-download-row')
    await nav.pressKey(page, 'Enter')
    await expect(page.locator('[data-testid="add-podcast-auto-download-row"]')).toHaveAttribute('aria-checked', 'true')

    await focusByTestId(page, 'add-podcast-submit')
    await nav.pressKey(page, 'Enter')
    await expect(page).toHaveURL(/#\/item\/podcast-1/)
  })

  test('OK focuses the native input from the search field', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/bookshelf/add-podcast', name: 'Add Podcast', auth: true, libraryId: 'pod-lib', minFocusable: 5 })
    await expect(page.locator('[data-testid="add-podcast-result-3"]')).toBeVisible()

    await focusByTestId(page, 'add-podcast-search-input')
    await expect(page.locator('[data-testid="tv-keyboard-modal"]')).toHaveCount(0)

    await nav.pressKey(page, 'Enter')
    await expect(page.locator('[data-testid="tv-keyboard-modal"]')).toHaveCount(0)
    await expect(page.locator('[data-testid="add-podcast-native-input"]')).toBeFocused()

    await page.keyboard.type('history')
    await expect(page.locator('[data-testid="add-podcast-search-input"]')).toContainText('history')

    await page.keyboard.press('Escape')
    await expect(page.locator('[data-testid="tv-keyboard-modal"]')).toHaveCount(0)
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('add-podcast-search-input')
  })
})

test.describe('Account TV navigation', () => {
  async function focusByTestId(page, testId) {
    await page.evaluate((id) => {
      const el = document.querySelector(`[data-testid="${id}"]`)
      if (!el) throw new Error(`Missing focus target: ${id}`)
      window.$nuxt?.$tvRemote?.setFocus(el)
      if (!window.$nuxt?.$tvRemote) el.focus()
    }, testId)
    await page.waitForTimeout(80)
  }

  test('quick actions move horizontally and open their routes', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/account', name: 'Account', auth: true, minFocusable: 5 })
    await expect(page.locator('[data-testid="account-action-library"]')).toBeVisible()

    await focusByTestId(page, 'account-action-library')
    await nav.pressKey(page, 'ArrowRight')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('account-action-stats')

    await nav.pressKey(page, 'ArrowRight')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('account-action-settings')

    await nav.pressKey(page, 'Enter')
    await expect(page).toHaveURL(/#\/settings/)
  })

  test('sign out remains reachable below quick actions and returns to Connect', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/account', name: 'Account', auth: true, minFocusable: 5 })
    await expect(page.locator('[data-testid="account-sign-out"]')).toBeVisible()

    await focusByTestId(page, 'account-action-settings')
    await nav.pressKey(page, 'ArrowDown')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('account-sign-out')

    await nav.pressKey(page, 'Enter')
    await expect(page).toHaveURL(/#\/connect/)
    await expect(page.locator('[data-testid="connect-center"]')).toBeVisible()
  })
})

// ── Tier 2b: drawer modal behavior ────────────────────────────────────────

test.describe('Side drawer sign-out confirmation', () => {
  test('Back closes the drawer and restores focus to the menu button', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/bookshelf', name: 'Bookshelf (drawer back)', auth: true })

    await page.evaluate(() => {
      const toggle = document.querySelector('[aria-label="Toggle navigation"]')
      if (!toggle) throw new Error('Missing navigation toggle')
      window.$nuxt?.$tvRemote?.setFocus(toggle)
      if (!window.$nuxt?.$tvRemote) toggle.focus()
    })

    await nav.pressKey(page, 'Enter')
    await expect(page.locator('#side-drawer-panel')).toHaveClass(/bb-tv-sidebar-expanded/)
    await page.waitForFunction(() => !!document.activeElement?.closest?.('#side-drawer-panel'))

    await nav.pressKey(page, 'Back')
    await expect(page.locator('#side-drawer-panel')).not.toHaveClass(/bb-tv-sidebar-expanded/)
    await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Toggle navigation')
  })

  test('opens a remote-safe confirm modal and clears saved tokens only after confirm', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/bookshelf', name: 'Bookshelf (sign out confirm)', auth: true })
    await page.locator('[aria-label="Toggle navigation"]').click()
    await page.locator('#side-drawer-panel').getByRole('button', { name: 'Sign Out' }).click()

    const modal = page.locator('[data-testid="confirm-modal"]')
    await expect(modal).toBeVisible()
    await expect(page.locator('#side-drawer-panel')).not.toHaveClass(/bb-tv-sidebar-expanded/)

    let focused = await nav.getFocused(page)
    expect(focused.classes).toContain('bb-confirm-button-secondary')

    await nav.pressKey(page, 'Escape')
    await expect(modal).toBeHidden()
    await expect(page).toHaveURL(/#\/bookshelf/)

    await page.locator('[aria-label="Toggle navigation"]').click()
    await page.locator('#side-drawer-panel').getByRole('button', { name: 'Sign Out' }).click()
    await expect(modal).toBeVisible()

    await nav.pressKey(page, 'ArrowRight')
    focused = await nav.getFocused(page)
    expect(focused.classes).toContain('bb-confirm-button-danger')

    await nav.pressKey(page, 'Enter')
    await expect(page).toHaveURL(/#\/connect/, { timeout: 12000 })
    await expect(modal).toBeHidden()

    const savedSession = await page.evaluate(() => {
      const device = JSON.parse(window.localStorage.getItem('device'))
      const config = device.serverConnectionConfigs.find((server) => server.id === 'server-a')
      return {
        token: config?.token || null,
        refreshToken: window.localStorage.getItem('refresh_token_server-a')
      }
    })
    expect(savedSession).toEqual({ token: null, refreshToken: null })
  })
})

test.describe('TV Back stack', () => {
  test('back from a direct-loaded non-root route returns to the bookshelf root', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/search', name: 'Search (back stack)', auth: true, minFocusable: 1 })
    await page.evaluate(() => {
      window.__tvBackEvents = 0
      window.addEventListener('webos-media-key', (event) => {
        if (event.detail?.action === 'back') window.__tvBackEvents += 1
      })
    })

    await nav.pressKey(page, 'Back')
    await expect(page).toHaveURL(/#\/bookshelf/)
    expect(await page.evaluate(() => window.__tvBackEvents)).toBe(0)
  })

  test('back on the bookshelf root emits the app-exit signal', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/bookshelf', name: 'Bookshelf (root back)', auth: true })
    await page.evaluate(() => {
      window.__tvBackEvents = 0
      window.addEventListener('webos-media-key', (event) => {
        if (event.detail?.action === 'back') window.__tvBackEvents += 1
      })
    })

    await nav.pressKey(page, 'Back')
    await expect(page).toHaveURL(/#\/bookshelf/)
    expect(await page.evaluate(() => window.__tvBackEvents)).toBe(1)
  })

  test('back walks route history one step at a time before exiting from root', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/bookshelf', name: 'Bookshelf (deep back stack)', auth: true })
    await page.evaluate(() => {
      window.__tvBackEvents = 0
      window.addEventListener('webos-media-key', (event) => {
        if (event.detail?.action === 'back') window.__tvBackEvents += 1
      })
    })

    await page.evaluate(() => window.$nuxt.$router.push('/search'))
    await expect(page).toHaveURL(/#\/search/)
    await page.evaluate(() => window.$nuxt.$router.push('/item/item-1'))
    await expect(page).toHaveURL(/#\/item\/item-1/)

    await nav.pressKey(page, 'Back')
    await expect(page).toHaveURL(/#\/search/)
    expect(await page.evaluate(() => window.__tvBackEvents)).toBe(0)

    await nav.pressKey(page, 'Back')
    await expect(page).toHaveURL(/#\/bookshelf/)
    expect(await page.evaluate(() => window.__tvBackEvents)).toBe(0)

    await nav.pressKey(page, 'Back')
    await expect(page).toHaveURL(/#\/bookshelf/)
    expect(await page.evaluate(() => window.__tvBackEvents)).toBe(1)
  })
})

// ── Tier 2c: connect native text input behavior ───────────────────────────

test.describe('Connect native text input', () => {
  test('saved server rows move into sign-in controls without native input focus', async ({ page }) => {
    await seedConnectPage(page)
    await BOOT_ROUTE(page, { path: '/#/connect', name: 'Connect (saved servers)', auth: false })

    await expect(page.locator('[data-testid="connect-server-row-connect-home"]')).toBeVisible()
    await expect(page.locator('[data-testid="connect-server-row-connect-home"]')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('#connect-address')).toHaveValue('http://192.168.1.100:13378')
    await page.waitForFunction(() => document.activeElement?.dataset?.testid === 'connect-server-row-connect-home')

    await page.keyboard.press('ArrowDown')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('connect-server-row-connect-vps')
    await expect(page.locator('#connect-address')).toHaveValue('https://abs.example.com')

    await page.keyboard.press('ArrowDown')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('connect-server-row-connect-work')
    await expect(page.locator('#connect-address')).toHaveValue('http://10.0.1.50:13378')

    await page.keyboard.press('ArrowDown')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('connect-add-server')

    await page.keyboard.press('ArrowDown')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('connect-address-control')
    await expect(page.locator('[data-testid="tv-keyboard-modal"]')).toHaveCount(0)
    await expect(page.locator('#connect-address')).not.toBeFocused()

    await page.keyboard.press('Enter')
    await expect(page.locator('[data-testid="tv-keyboard-modal"]')).toHaveCount(0)
    await expect(page.locator('#connect-address')).toBeFocused()
  })

  test('focuses only on explicit edit and writes through the native input', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/connect', name: 'Connect (native input)', auth: false })

    const modal = page.locator('[data-testid="tv-keyboard-modal"]')
    await nav.pressKey(page, 'ArrowDown')
    await expect(modal).toHaveCount(0)

    let active = await page.evaluate(() => ({
      tag: document.activeElement?.tagName,
      proxyFocused: document.activeElement?.matches('[data-tv-input-control]') || false
    }))
    expect(active).toEqual({ tag: 'DIV', proxyFocused: true })

    await nav.pressKey(page, 'Enter')
    await expect(modal).toHaveCount(0)
    await expect(page.locator('#connect-address')).toBeFocused()

    await page.keyboard.type('12')
    await expect(page.locator('#connect-address')).toHaveValue('12')

    await page.keyboard.press('Escape')
    await expect(modal).toHaveCount(0)
    active = await page.evaluate(() => ({
      tag: document.activeElement?.tagName,
      proxyFocused: document.activeElement?.matches('[data-tv-input-control]') || false
    }))
    expect(active).toEqual({ tag: 'DIV', proxyFocused: true })
  })
})

// ── Tier 2d: search native text input behavior ────────────────────────────

test.describe('Search native text input', () => {
  test('uses native input focus only after explicit edit', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/search', name: 'Search (native input)', auth: true, minFocusable: 1 })

    const modal = page.locator('[data-testid="tv-keyboard-modal"]')
    await expect(modal).toHaveCount(0)
    await page.waitForFunction(() => document.activeElement?.dataset?.testid === 'search-input-control')

    let active = await page.evaluate(() => ({
      tag: document.activeElement?.tagName,
      proxyFocused: document.activeElement?.matches('[data-tv-input-control]') || false
    }))
    expect(active).toEqual({ tag: 'DIV', proxyFocused: true })

    await nav.pressKey(page, 'ArrowDown')
    await expect(modal).toHaveCount(0)
    active = await page.evaluate(() => ({
      tag: document.activeElement?.tagName,
      proxyFocused: document.activeElement?.matches('[data-tv-input-control]') || false
    }))
    expect(active.tag).not.toBe('INPUT')

    await nav.pressKey(page, 'Enter')
    await expect(modal).toHaveCount(0)
    await expect(page.locator('[data-testid="search-native-input"]')).toBeFocused()

    await page.keyboard.type('1')
    await expect(page.locator('[data-testid="search-input-control"]')).toContainText('1')

    await page.keyboard.press('Escape')
    await expect(modal).toHaveCount(0)
    await expect(page.locator('a[href="#/item/item-1"]')).toBeVisible({ timeout: 3000 })
    active = await page.evaluate(() => ({
      tag: document.activeElement?.tagName,
      proxyFocused: document.activeElement?.matches('[data-tv-input-control]') || false
    }))
    expect(active).toEqual({ tag: 'DIV', proxyFocused: true })
  })
})

// ── Tier 2d: redesigned Figma modal focus safety ──────────────────────────

test.describe('TV Figma modals', () => {
  test('add to playlist modal keeps D-pad focus inside playlist actions', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/bookshelf', name: 'Bookshelf (add to playlist modal)', auth: true })

    await page.evaluate((libraryItem) => {
      window.$nuxt.$store.commit('globals/setSelectedPlaylistItems', [{ libraryItem, episode: null }])
      window.$nuxt.$store.commit('globals/setShowPlaylistsAddCreateModal', true)
    }, bookItem)
    await expect(page.locator('[data-testid="add-playlist-modal"]')).toBeVisible()
    await expect(page.locator('[data-testid="add-playlist-row-playlist-1"]')).toBeVisible()
    await page.waitForTimeout(80)

    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('add-playlist-row-playlist-1')
    await nav.pressKey(page, 'ArrowDown')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('add-playlist-row-playlist-2')
    await nav.pressKey(page, 'ArrowDown')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('add-playlist-row-playlist-3')
    await nav.pressKey(page, 'ArrowDown')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('add-playlist-row-playlist-4')
    await nav.pressKey(page, 'ArrowDown')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('add-playlist-create')

    await nav.pressKey(page, 'Escape')
    await expect(page.locator('[data-testid="add-playlist-modal"]')).toHaveCount(0)
  })

  test('sort and filter sheet moves between columns and updates filter settings', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/bookshelf', name: 'Bookshelf (sort filter sheet)', auth: true })

    await page.locator('.bb-tv-toolbar-chip').first().click()
    await expect(page.locator('[data-testid="sort-filter-sheet"]')).toBeVisible()
    await page.waitForTimeout(80)

    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('sort-filter-sort-recently-added')
    await nav.pressKey(page, 'ArrowRight')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('sort-filter-filter-all')

    await nav.pressKey(page, 'ArrowDown')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('sort-filter-filter-downloaded')
    await nav.pressKey(page, 'Enter')

    const filterBy = await page.evaluate(() => window.$nuxt.$store.state.user.settings.mobileFilterBy)
    expect(filterBy).toBe('downloaded')

    await nav.pressKey(page, 'Escape')
    await expect(page.locator('[data-testid="sort-filter-sheet"]')).toHaveCount(0)
  })

  test('item options and details modals use reusable TV focus primitives', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/item/item-1', name: 'Book Detail (item options modal)', auth: true })
    await expect(page.locator('[data-testid="item-more-button"]')).toBeVisible()

    await page.locator('[data-testid="item-more-button"]').click()
    await expect(page.locator('[data-testid="item-more-menu-modal"]')).toBeVisible()
    await page.waitForTimeout(120)

    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('item-more-option-history')
    await nav.pressKey(page, 'ArrowDown')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('item-more-option-markFinished')

    let orphans = await nav.findUnreachableClickables(page)
    expect(
      orphans,
      `Unreachable clickable regions with item options open:\n` +
        orphans.map((o) => `  <${o.tag} class="${o.classes}"> "${o.text}"`).join('\n')
    ).toEqual([])

    await page.locator('[data-testid="item-more-option-details"]').click()
    await expect(page.locator('[data-testid="item-more-menu-modal"]')).toHaveCount(0)
    await expect(page.locator('[data-testid="item-details-modal"]')).toBeVisible()
    await page.waitForTimeout(120)

    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('item-details-close')
    orphans = await nav.findUnreachableClickables(page)
    expect(
      orphans,
      `Unreachable clickable regions with item details open:\n` +
        orphans.map((o) => `  <${o.tag} class="${o.classes}"> "${o.text}"`).join('\n')
    ).toEqual([])

    await nav.pressKey(page, 'Escape')
    await expect(page.locator('[data-testid="item-details-modal"]')).toHaveCount(0)
  })
})

// ── Tier 2e: legacy modal focus safety ───────────────────────────────────

test.describe('Legacy modal focus safety', () => {
  async function waitForSettingsReady(page) {
    await page.waitForFunction(() => {
      const findSettingsVm = (vm, seen = new Set()) => {
        if (!vm || seen.has(vm)) return null
        seen.add(vm)
        if (typeof vm.showSleepTimerOptions === 'function' && typeof vm.showAutoSleepTimerRewindOptions === 'function') return vm
        for (const child of vm.$children || []) {
          const found = findSettingsVm(child, seen)
          if (found) return found
        }
        return null
      }

      const settings = findSettingsVm(window.$nuxt)
      return !!settings && settings.loading === false
    })
  }

  async function openSettingsModal(page, methodName) {
    await BOOT_ROUTE(page, { path: '/#/settings', name: `Settings (${methodName})`, auth: true, minFocusable: 5 })
    await waitForSettingsReady(page)

    await page.evaluate(async (method) => {
      const findSettingsVm = (vm, seen = new Set()) => {
        if (!vm || seen.has(vm)) return null
        seen.add(vm)
        if (typeof vm.showSleepTimerOptions === 'function' && typeof vm.showAutoSleepTimerRewindOptions === 'function') return vm
        for (const child of vm.$children || []) {
          const found = findSettingsVm(child, seen)
          if (found) return found
        }
        return null
      }

      const settings = findSettingsVm(window.$nuxt)
      if (!settings) throw new Error('Settings component not found')
      settings.settings.autoSleepTimer = true
      settings.settings.autoSleepTimerAutoRewind = true
      await new Promise((resolve) => settings.$nextTick(resolve))
      settings[method]()
    }, methodName)

    await expect(page.locator('.modal, .bb-tv-modal-shell')).toBeVisible()
    await page.waitForTimeout(120)
  }

  async function expectNoUnreachableClickables(page, label) {
    const orphans = await nav.findUnreachableClickables(page)
    expect(
      orphans,
      `Unreachable clickable regions with ${label} open:\n` +
      orphans.map((o) => `  <${o.tag} class="${o.classes}"> "${o.text}"`).join('\n')
    ).toEqual([])
  }

  async function waitForFocusedOptionText(page, text) {
    await page.waitForFunction(
      (expectedText) => {
        const active = document.activeElement
        return active?.getAttribute('role') === 'option' && (active.textContent || '').includes(expectedText)
      },
      text,
      { timeout: 6000 }
    )
  }

  test('settings sleep timer length modal starts on the first timer option', async ({ page }) => {
    await openSettingsModal(page, 'showSleepTimerOptions')

    await expect(page.locator('[data-testid="sleep-timer-length-option-5"]')).toBeVisible()
    await waitForFocusedOptionText(page, '5 min')
    expect(await page.evaluate(() => document.activeElement?.textContent || '')).toContain('5 min')
    await expectNoUnreachableClickables(page, 'sleep timer length modal')

    await nav.pressKey(page, 'ArrowDown')
    await waitForFocusedOptionText(page, '10 min')
    expect(await page.evaluate(() => document.activeElement?.textContent || '')).toContain('10 min')

    await nav.pressKey(page, 'Escape')
    await expect(page.locator('[data-testid="sleep-timer-length-option-5"]')).toHaveCount(0)
  })

  test('settings auto rewind length modal exposes every row to remote focus', async ({ page }) => {
    await openSettingsModal(page, 'showAutoSleepTimerRewindOptions')

    await expect(page.locator('[data-testid="auto-sleep-rewind-option-5"]')).toBeVisible()
    await waitForFocusedOptionText(page, '5 min')
    expect(await page.evaluate(() => document.activeElement?.textContent || '')).toContain('5 min')
    await expectNoUnreachableClickables(page, 'auto sleep rewind length modal')

    await nav.pressKey(page, 'ArrowDown')
    await waitForFocusedOptionText(page, '10 min')
    expect(await page.evaluate(() => document.activeElement?.textContent || '')).toContain('10 min')

    await nav.pressKey(page, 'Escape')
    await expect(page.locator('[data-testid="auto-sleep-rewind-option-5"]')).toHaveCount(0)
  })

  test('settings generic option dialog focuses option rows instead of chrome', async ({ page }) => {
    await openSettingsModal(page, 'showThemeOptions')

    await expect(page.getByRole('option', { name: /Black/ })).toBeVisible()
    await waitForFocusedOptionText(page, 'Black')
    expect(await page.evaluate(() => document.activeElement?.getAttribute('role'))).toBe('option')
    expect(await page.evaluate(() => document.activeElement?.textContent || '')).toContain('Black')
    await expectNoUnreachableClickables(page, 'theme option dialog')

    await nav.pressKey(page, 'ArrowDown')
    await waitForFocusedOptionText(page, 'Dark')
    expect(await page.evaluate(() => document.activeElement?.textContent || '')).toContain('Dark')

    await nav.pressKey(page, 'Escape')
    await expect(page.getByRole('option', { name: /Black/ })).toHaveCount(0)
  })

  test('generic option dialog moves sequentially and restores focus to the opener', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/settings', name: 'Settings (theme dialog opener restore)', auth: true, minFocusable: 5 })
    await waitForSettingsReady(page)

    await page.evaluate(() => {
      const row = document.querySelector('[data-testid="settings-theme-row"]')
      if (!row) throw new Error('Missing theme settings row')
      window.$nuxt?.$tvRemote?.setFocus(row)
      if (!window.$nuxt?.$tvRemote) row.focus()
    })
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('settings-theme-row')

    await nav.pressKey(page, 'Enter')
    await expect(page.getByRole('option', { name: /Black/ })).toBeVisible()
    await waitForFocusedOptionText(page, 'Black')

    await nav.pressKey(page, 'ArrowDown')
    await waitForFocusedOptionText(page, 'Dark')
    await nav.pressKey(page, 'ArrowDown')
    await waitForFocusedOptionText(page, 'Light')
    await nav.pressKey(page, 'ArrowUp')
    await waitForFocusedOptionText(page, 'Dark')

    await nav.pressKey(page, 'Back')
    await expect(page.getByRole('option', { name: /Black/ })).toHaveCount(0)
    await page.waitForFunction(() => document.activeElement?.dataset?.testid === 'settings-theme-row')
  })

  test('appbar library chips switch directly without opening a redundant picker overlay', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/bookshelf', name: 'Bookshelf (library chip switch)', auth: true })

    // Default seeded library is the single "book" library, so the Audiobooks chip starts active.
    await expect(page.locator('.bb-tv-library-chip').first()).toHaveClass(/bb-tv-library-chip-active/)

    // Clicking the Podcasts chip should switch directly (only one podcast library exists)
    // instead of opening the legacy library-list overlay on top of an already-surfaced selector.
    await page.locator('.bb-tv-library-chip').nth(1).click()
    await page.waitForFunction(() => window.$nuxt?.$store?.state.libraries.currentLibraryId === 'pod-lib')

    await expect(page.getByRole('option', { name: /Podcasts/ })).toHaveCount(0)
    await expect(page.locator('.bb-tv-library-chip').nth(1)).toHaveClass(/bb-tv-library-chip-active/)
    await expect(page.locator('.bb-tv-library-chip').first()).not.toHaveClass(/bb-tv-library-chip-active/)

    // Switching back to Audiobooks should likewise be a direct switch, no overlay.
    await page.locator('.bb-tv-library-chip').first().click()
    await page.waitForFunction(() => window.$nuxt?.$store?.state.libraries.currentLibraryId === 'lib-1')
    await expect(page.getByRole('option', { name: /Audiobooks/ })).toHaveCount(0)
    await expect(page.locator('.bb-tv-library-chip').first()).toHaveClass(/bb-tv-library-chip-active/)
  })

  test('player chapters modal focuses chapter rows instead of the close icon', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/bookshelf', name: 'Bookshelf (chapters modal)', auth: true })
    await hydratePlaybackSessionStore(page, { fullscreen: true, currentTime: 120 })

    await page.locator('.tv-player-action-card').filter({ hasText: 'CHAPTERS' }).click()
    await expect(page.locator('[data-testid="chapter-row-phm-chapter-1"]')).toBeVisible()
    await page.waitForTimeout(120)

    await waitForFocusedOptionText(page, 'Ch 1 - The Mission')
    expect(await page.evaluate(() => document.activeElement?.textContent || '')).toContain('Ch 1 - The Mission')
    await expectNoUnreachableClickables(page, 'chapters modal')

    await nav.pressKey(page, 'ArrowDown')
    await waitForFocusedOptionText(page, 'Ch 2 - Awake')
    expect(await page.evaluate(() => document.activeElement?.textContent || '')).toContain('Ch 2 - Awake')

    await nav.pressKey(page, 'Escape')
    await expect(page.locator('[data-testid="chapter-row-phm-chapter-1"]')).toHaveCount(0)
  })

  test('select local folder modal focuses folder options for remote navigation', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/bookshelf', name: 'Bookshelf (local folder picker)', auth: true })

    await page.evaluate(() => {
      window.localStorage.setItem(
        'localFolders',
        JSON.stringify([
          {
            id: 'folder-1',
            name: 'USB Audiobooks',
            mediaType: 'book',
            contentUrl: 'capacitor://usb-audiobooks'
          }
        ])
      )
      window.$nuxt.$store.commit('globals/showSelectLocalFolderModal', {
        mediaType: 'book',
        callback: () => {}
      })
    })
    await expect(page.locator('[data-testid="local-folder-option-folder-1"]')).toBeVisible()
    await page.waitForTimeout(320)

    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('local-folder-option-folder-1')
    await expectNoUnreachableClickables(page, 'local folder picker modal')

    await nav.pressKey(page, 'ArrowDown')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('local-folder-option-internal-book')

    await nav.pressKey(page, 'Escape')
    await expect(page.locator('[data-testid="local-folder-option-folder-1"]')).toHaveCount(0)
  })
})

// ── Tier 2e: home state focus safety ───────────────────────────────────────

test.describe('Home Figma states', () => {
  async function bootBookshelfState(page, mockOptions = {}) {
    await mockAudiobookshelf(page, mockOptions)
    await seedAuthenticatedSession(page, { includeServerConfig: true, includeLocalMedia: false })
    await BOOT(page, '/#/bookshelf')
    await hydrateAuthenticatedSessionStore(page)
    await markMockSocketConnected(page)
  }

  for (const state of [
    { name: 'loading', mockOptions: { personalizedMode: 'loading', personalizedDelayMs: 60000 } },
    { name: 'empty', mockOptions: { personalizedMode: 'empty' } },
    { name: 'error', mockOptions: { personalizedMode: 'error' } }
  ]) {
    test(`${state.name} state has no remote-unreachable click targets`, async ({ page }) => {
      await bootBookshelfState(page, state.mockOptions)
      await expect(page.locator(`[data-testid="home-${state.name}-state"]`)).toBeVisible()

      const orphans = await nav.findUnreachableClickables(page)
      expect(
        orphans,
        `Unreachable clickable regions in home ${state.name} state:\n` +
          orphans.map((o) => `  <${o.tag} class="${o.classes}"> "${o.text}"`).join('\n')
      ).toEqual([])
    })
  }
})

// ── Tier 2e: book detail state focus safety ────────────────────────────────

test.describe('Book Detail Figma states', () => {
  async function bootBookDetailState(page, mockOptions = {}) {
    await mockAudiobookshelf(page, mockOptions)
    await seedAuthenticatedSession(page, { includeServerConfig: true, includeLocalMedia: false })
    await BOOT(page, '/#/bookshelf')
    await hydrateAuthenticatedSessionStore(page)
    await markMockSocketConnected(page)
    await BOOT(page, '/#/item/item-1', { spa: true })
  }

  async function focusByTestId(page, testId) {
    await page.evaluate((testId) => {
      const el = document.querySelector(`[data-testid="${testId}"]`)
      if (!el) throw new Error(`Missing focus target: ${testId}`)
      window.$nuxt?.$tvRemote?.setFocus(el)
      if (!window.$nuxt?.$tvRemote) el.focus()
    }, testId)
    await page.waitForTimeout(80)
  }

  for (const state of [
    { name: 'empty', mockOptions: { itemMode: 'empty' } },
    { name: 'error', mockOptions: { itemMode: 'error' } }
  ]) {
    test(`${state.name} state has no remote-unreachable click targets`, async ({ page }) => {
      await bootBookDetailState(page, state.mockOptions)
      await expect(page.locator(`[data-testid="book-detail-${state.name}-state"]`)).toBeVisible()

      const orphans = await nav.findUnreachableClickables(page)
      expect(
        orphans,
        `Unreachable clickable regions in book detail ${state.name} state:\n` +
          orphans.map((o) => `  <${o.tag} class="${o.classes}"> "${o.text}"`).join('\n')
      ).toEqual([])
    })
  }

  test('empty state action row moves left and right by D-pad', async ({ page }) => {
    await bootBookDetailState(page, { itemMode: 'empty' })
    await expect(page.locator('[data-testid="book-detail-empty-state"]')).toBeVisible()

    await focusByTestId(page, 'book-detail-empty-home')
    await nav.pressKey(page, 'ArrowRight')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('book-detail-empty-search')

    await nav.pressKey(page, 'ArrowLeft')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('book-detail-empty-home')
  })

  test('error state retry remains the recovery focus target', async ({ page }) => {
    await bootBookDetailState(page, { itemMode: 'error' })
    await expect(page.locator('[data-testid="book-detail-error-state"]')).toBeVisible()

    await focusByTestId(page, 'book-detail-error-retry')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('book-detail-error-retry')
  })
})

// ── Tier 2f: playback overlays ─────────────────────────────────────────────

test.describe('Audio player Figma playback states', () => {
  async function focusPlayerControl(page, selector) {
    await page.evaluate((selector) => {
      const el = document.querySelector(selector)
      if (!el) throw new Error(`Missing player control: ${selector}`)
      window.$nuxt?.$tvRemote?.setFocus(el)
      if (!window.$nuxt?.$tvRemote) el.focus()
    }, selector)
    await page.waitForTimeout(80)
  }

  test('fullscreen transport is remote-reachable and Back collapses to mini player', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/bookshelf', name: 'Bookshelf (player fullscreen)', auth: true })
    await hydratePlaybackSessionStore(page, { fullscreen: true })

    await focusPlayerControl(page, '#playerControls .play-btn')
    let focused = await nav.getFocused(page)
    expect(focused.classes).toContain('play-btn')

    await nav.pressKey(page, 'ArrowLeft')
    focused = await nav.getFocused(page)
    expect(focused.classes).toContain('jump-icon')

    await nav.pressKey(page, 'ArrowRight')
    focused = await nav.getFocused(page)
    expect(focused.classes).toContain('play-btn')

    await nav.pressKey(page, 'Escape')
    await expect(page.locator('#streamContainer')).not.toHaveClass(/fullscreen/)
    await expect(page).toHaveURL(/#\/bookshelf/)
  })

  test('mini player exposes the full TV transport to the D-pad', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/bookshelf', name: 'Bookshelf (mini player)', auth: true })
    await hydratePlaybackSessionStore(page, { fullscreen: false })

    const orphans = await nav.findUnreachableClickables(page)
    expect(
      orphans,
      `Unreachable clickable regions with mini player open:\n` +
        orphans.map((o) => `  <${o.tag} class="${o.classes}"> "${o.text}"`).join('\n')
    ).toEqual([])

    const visibleControls = await page.locator('#playerControls [data-focusable]:visible').count()
    expect(visibleControls).toBe(5)

    await focusPlayerControl(page, '#playerControls .play-btn')
    await nav.pressKey(page, 'ArrowRight')
    let focused = await nav.getFocused(page)
    expect(focused.classes).toContain('jump-icon')

    await nav.pressKey(page, 'ArrowRight')
    focused = await nav.getFocused(page)
    expect(focused.classes).toContain('next-icon')
  })

  test('network lost recovery is remote-reachable without stale transport targets', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/bookshelf', name: 'Bookshelf (player network lost)', auth: true })
    await hydratePlaybackSessionStore(page, { fullscreen: true, networkConnected: false })

    await expect(page.locator('[data-testid="player-network-lost-state"]')).toBeVisible()
    await expect(page.locator('#playerControls')).toHaveCount(0)

    const orphans = await nav.findUnreachableClickables(page)
    expect(
      orphans,
      `Unreachable clickable regions with player network lost:\n` +
        orphans.map((o) => `  <${o.tag} class="${o.classes}"> "${o.text}"`).join('\n')
    ).toEqual([])

    await focusPlayerControl(page, '[data-testid="player-network-reconnect"]')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('player-network-reconnect')
  })

  test('screensaver dismisses on remote input before underlying controls move', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/bookshelf', name: 'Bookshelf (player screensaver)', auth: true })
    await hydratePlaybackSessionStore(page, { fullscreen: true, screensaver: true, screensaverNowIso: '2026-06-27T22:42:00' })

    await expect(page.locator('[data-testid="player-screensaver-state"]')).toBeVisible()
    await expect(page.locator('#playerControls')).toHaveCount(0)

    const orphans = await nav.findUnreachableClickables(page)
    expect(
      orphans,
      `Unreachable clickable regions with player screensaver:\n` +
        orphans.map((o) => `  <${o.tag} class="${o.classes}"> "${o.text}"`).join('\n')
    ).toEqual([])

    await nav.pressKey(page, 'ArrowRight')
    await expect(page.locator('[data-testid="player-screensaver-state"]')).toHaveCount(0)
    await expect(page.locator('#playerControls')).toBeVisible()
    const focused = await nav.getFocused(page)
    expect(focused.classes || []).not.toContain('jump-icon')
    expect(focused.classes || []).not.toContain('next-icon')
  })

  test('bookmarks modal starts on the create action instead of modal chrome', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/bookshelf', name: 'Bookshelf (bookmarks modal)', auth: true })
    await hydratePlaybackSessionStore(page, { fullscreen: true, currentTime: 120 })
    await page.evaluate(() => {
      const findAudioPlayerContainer = (vm, seen = new Set()) => {
        if (!vm || seen.has(vm)) return null
        seen.add(vm)
        if (vm.$refs?.audioPlayer && typeof vm.showBookmarks === 'function') return vm
        for (const child of vm.$children || []) {
          const found = findAudioPlayerContainer(child, seen)
          if (found) return found
        }
        return null
      }
      const container = findAudioPlayerContainer(window.$nuxt)
      if (!container) throw new Error('AudioPlayerContainer component not found')
      container.serverLibraryItemId = 'player-item-1'
    })

    await page.locator('.tv-player-action-card').filter({ hasText: 'BOOKMARKS' }).click()
    await expect(page.locator('[data-testid="bookmark-create"]')).toBeVisible()
    await page.waitForTimeout(120)

    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('bookmark-create')
    const orphans = await nav.findUnreachableClickables(page)
    expect(
      orphans,
      `Unreachable clickable regions with bookmarks modal open:\n` +
        orphans.map((o) => `  <${o.tag} class="${o.classes}"> "${o.text}"`).join('\n')
    ).toEqual([])

    await nav.pressKey(page, 'Back')
    await expect(page.locator('[data-testid="bookmark-create"]')).toHaveCount(0)
    await expect(page.locator('#streamContainer')).toHaveClass(/fullscreen/)
  })

  test('sleep timer modal exposes timer choices to D-pad focus', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/bookshelf', name: 'Bookshelf (sleep timer modal)', auth: true })
    await hydratePlaybackSessionStore(page, { fullscreen: true })

    await page.locator('.tv-player-action-card').filter({ hasText: 'SLEEP' }).click()
    await expect(page.locator('[data-testid="sleep-timer-modal"]')).toBeVisible()
    await page.waitForTimeout(80)

    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('sleep-timer-option-5')
    await nav.pressKey(page, 'ArrowDown')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('sleep-timer-option-10')

    await nav.pressKey(page, 'Escape')
    await expect(page.locator('[data-testid="sleep-timer-modal"]')).toHaveCount(0)
  })

  test('speed picker modal updates selected speed through D-pad focus', async ({ page }) => {
    await BOOT_ROUTE(page, { path: '/#/bookshelf', name: 'Bookshelf (speed picker modal)', auth: true })
    await hydratePlaybackSessionStore(page, { fullscreen: true })

    await page.locator('.tv-player-action-card').filter({ hasText: 'SPEED' }).click()
    await expect(page.locator('[data-testid="speed-picker-modal"]')).toBeVisible()
    await page.waitForTimeout(80)

    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('speed-picker-preset-1')
    await nav.pressKey(page, 'ArrowRight')
    expect(await page.evaluate(() => document.activeElement?.dataset?.testid)).toBe('speed-picker-preset-1.25')

    await nav.pressKey(page, 'Enter')
    await expect(page.locator('[data-testid="speed-picker-value"]')).toHaveText('1.25×')

    await nav.pressKey(page, 'Escape')
    await expect(page.locator('[data-testid="speed-picker-modal"]')).toHaveCount(0)
  })
})

// ── Tier 3: multi-server audit (all configured servers) ───────────────────
// Exercises the focusability audit against every server in SERVER_CONFIGS so
// collection / series / ebook-bearing screens are checked on each. Configs
// that aren't reachable from the runner are skipped, not failed. When no
// servers are configured (CI with no secrets) the loop body never executes.

const KEY_AUTH_ROUTES = [
  { path: '/#/bookshelf/library', name: 'Library' },
  { path: '/#/bookshelf/collections', name: 'Collections' },
  { path: '/#/bookshelf/series', name: 'Series' }
]

for (const config of SERVER_CONFIGS) {
  test.describe(`Multi-server audit — ${config.name}`, () => {
    let connected = false

    test.beforeAll(async ({ browser }) => {
      const page = await browser.newPage()
      connected = await nav.tryConnect(page, (p) => connectToServer(p, config))
      await page.close()
    })

    for (const route of KEY_AUTH_ROUTES) {
      test(`${route.name} (${route.path}) — every clickable region is remote-reachable`, async ({ page }) => {
        if (!connected) test.skip(true, `Server ${config.name} not reachable`)
        const ok = await nav.tryConnect(page, (p) => connectToServer(p, config))
        if (!ok) test.skip(true, `Server ${config.name} connection failed in this test instance`)

        await BOOT(page, route.path)

        const orphans = await nav.findUnreachableClickables(page)
        expect(
          orphans,
          `Unreachable clickable regions on ${route.path} @ ${config.name}:\n` +
            orphans.map((o) => `  <${o.tag} class="${o.classes}"> "${o.text}"`).join('\n')
        ).toEqual([])
      })
    }
  })
}

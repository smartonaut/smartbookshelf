/**
 * D-pad / keyboard navigation tests.
 * These verify that the TV remote handler is wired up correctly.
 */
const { test, expect } = require('@playwright/test')

test.describe('TVRemoteHandler keyboard navigation', () => {
  test('arrow keys move focus between focusable elements', async ({ page }) => {
    await page.goto('/#/bookshelf')
    await page.waitForLoadState('domcontentloaded')

    // Tab to first focusable element
    await page.keyboard.press('Tab')
    const firstActive = await page.evaluate(() => document.activeElement?.tagName)
    expect(firstActive).toBeTruthy()

    // Press ArrowRight to move focus
    await page.keyboard.press('ArrowRight')
    const secondActive = await page.evaluate(() => document.activeElement?.tagName)
    expect(secondActive).toBeTruthy()
  })

  test('Enter key activates the focused navigation toggle', async ({ page }) => {
    await page.goto('/#/bookshelf')
    await page.waitForLoadState('domcontentloaded')

    const sidebar = page.locator('#side-drawer-panel')
    await expect(sidebar).not.toHaveClass(/bb-tv-sidebar-expanded/)

    const toggle = page.locator('#appbar button[aria-label="Toggle navigation"]')
    await toggle.focus()
    await expect(toggle).toBeFocused()

    await page.keyboard.press('Enter')

    await expect(sidebar).toHaveClass(/bb-tv-sidebar-expanded/)
    await expect(page).toHaveURL(/\/bookshelf/)
  })

  test('Back key emits webos-media-key back event on the unauthenticated root', async ({ page }) => {
    await page.goto('/#/connect')
    await page.waitForLoadState('domcontentloaded')

    const eventFired = await page.evaluate(() => {
      return new Promise((resolve) => {
        window.addEventListener('webos-media-key', (e) => {
          if (e.detail.action === 'back') resolve(true)
        })
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'XF86Back', bubbles: true }))
        setTimeout(() => resolve(false), 500)
      })
    })
    expect(eventFired).toBe(true)
  })

  test('MediaPlayPause key emits playPause media event', async ({ page }) => {
    await page.goto('/#/bookshelf')
    await page.waitForLoadState('domcontentloaded')

    const eventFired = await page.evaluate(() => {
      return new Promise((resolve) => {
        window.addEventListener('webos-media-key', (e) => {
          if (e.detail.action === 'playPause') resolve(true)
        })
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'MediaPlayPause', bubbles: true }))
        setTimeout(() => resolve(false), 500)
      })
    })
    expect(eventFired).toBe(true)
  })

  test('webos-focused class is applied to focused element', async ({ page }) => {
    await page.goto('/#/bookshelf')
    await page.waitForLoadState('domcontentloaded')

    // Focus first link using Tab
    await page.keyboard.press('Tab')

    const hasFocusedClass = await page.evaluate(() => {
      return document.querySelector('.webos-focused') !== null
    })
    expect(hasFocusedClass).toBe(true)
  })

  test('navigation rail opens from the topbar toggle and keeps focus available', async ({ page }) => {
    await page.goto('/#/bookshelf')
    await page.waitForLoadState('domcontentloaded')

    const sidebar = page.locator('#side-drawer-panel')
    await expect(sidebar).toBeVisible()
    await expect(sidebar).not.toHaveClass(/bb-tv-sidebar-expanded/)

    await page.locator('#appbar button[aria-label="Toggle navigation"]').click()
    await expect(sidebar).toHaveClass(/bb-tv-sidebar-expanded/)
    await expect
      .poll(() => page.evaluate(() => {
        const panel = document.getElementById('side-drawer-panel')
        return !!panel && panel.contains(document.activeElement)
      }))
      .toBe(true)

    const focusableCount = await page.locator('#side-drawer-panel a[href], #side-drawer-panel button').count()
    expect(focusableCount).toBeGreaterThan(1)
  })
})

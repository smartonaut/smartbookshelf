const { hydrateAuthenticatedSessionStore, markMockSocketConnected, mockAudiobookshelf, seedAuthenticatedSession } = require('./mock-audiobookshelf')

const toNuxtPath = (hashPath) => hashPath.replace(/^\/#/, '') || '/'

async function activateTV(page) {
  await page.addInitScript(() => {
    document.documentElement.setAttribute('data-platform', 'webos')
  })
  await page.evaluate(() => {
    document.documentElement.setAttribute('data-platform', 'webos')
  }).catch(() => {})
}

async function BOOT(page, path, { spa = false } = {}) {
  if (spa) {
    const nuxtPath = toNuxtPath(path)
    await page.evaluate((target) => window.$nuxt.$router.push(target), nuxtPath)
    await page.waitForFunction((target) => window.location.hash === `#${target}`, nuxtPath)
  } else {
    await page.goto(path)
  }
  await page.waitForLoadState('domcontentloaded')
  await activateTV(page)
  // Let the TVRemoteHandler plugin initialize and run its initial-focus pass.
  await page.waitForTimeout(450)
}

async function BOOT_ROUTE(page, route) {
  if (route.auth) {
    await mockAudiobookshelf(page)
    await seedAuthenticatedSession(page, { libraryId: route.libraryId, includeServerConfig: true })
    await BOOT(page, '/#/bookshelf')
    await hydrateAuthenticatedSessionStore(page, { libraryId: route.libraryId })
    await page.waitForFunction(
      (libraryId) => {
        const store = window.$nuxt?.$store
        return !!store?.state.user?.user && (!libraryId || store.state.libraries.currentLibraryId === libraryId)
      },
      route.libraryId || null
    )
    await markMockSocketConnected(page)
    await BOOT(page, route.path, { spa: true })
  } else if (route.local) {
    await mockAudiobookshelf(page)
    await seedAuthenticatedSession(page, { libraryId: route.libraryId, includeServerConfig: false })
    await BOOT(page, route.path)
  } else {
    await BOOT(page, route.path)
  }
}

module.exports = {
  activateTV,
  BOOT,
  BOOT_ROUTE,
  toNuxtPath
}

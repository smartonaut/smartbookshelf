const { test, expect } = require('@playwright/test')
const fs = require('fs')
const path = require('path')
const ROUTES = require('./routes')
const { FIGMA_FILE, FIGMA_FRAMES } = require('./figma-frame-map')

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(dir, entry.name)
    return entry.isDirectory() ? walk(fullPath) : [fullPath]
  })
}

function pageRouteParts(filePath) {
  const rel = path.relative('pages', filePath).replace(/\\/g, '/').replace(/\.vue$/, '')
  return rel
    .split('/')
    .filter((part) => part !== 'index')
    .map((part) => (part.startsWith('_') ? '*' : part))
}

function manifestRouteParts(routePath) {
  if (routePath === '/') return []
  const hashPath = routePath.replace(/^\/#/, '').replace(/^#/, '').split('?')[0]
  if (!hashPath || hashPath === '/') return []
  return hashPath
    .replace(/^\//, '')
    .split('/')
    .map((part) => (/^(item|podcast|episode|series|collection|playlist|folder|local-book|media)-/.test(part) ? '*' : part))
}

function routePartsMatch(pageParts, routeParts) {
  if (pageParts.length !== routeParts.length) return false
  return pageParts.every((part, index) => part === '*' || routeParts[index] === '*' || part === routeParts[index])
}

test.describe('Figma frame coverage map', () => {
  test('tracks the Bigbookshelf Figma file snapshot used for implementation', () => {
    expect(FIGMA_FILE.key).toBe('Kc9RYvOKHuuiKmajmaGFLn')
    expect(FIGMA_FILE.version).toBeTruthy()
    expect(FIGMA_FILE.url).toContain(FIGMA_FILE.key)
  })

  test('every known Figma frame has an explicit regression coverage decision', () => {
    const incomplete = FIGMA_FRAMES.filter((frame) => {
      return !frame.page || !frame.nodeId || !frame.name || !frame.kind || !frame.status
    })

    expect(incomplete).toEqual([])
  })

  test('Figma node IDs are unique', () => {
    const nodeIds = FIGMA_FRAMES.map((frame) => frame.nodeId)
    expect(new Set(nodeIds).size).toBe(nodeIds.length)
  })

  test('route-covered Figma frames map to registered app routes', () => {
    const routeNames = new Set(ROUTES.map((route) => route.name))
    const broken = FIGMA_FRAMES.filter((frame) => frame.kind === 'route' && !routeNames.has(frame.routeName))

    expect(broken).toEqual([])
  })

  test('every Nuxt page has a shared route-crawl representative', () => {
    const manifestRoutes = ROUTES.map((route) => ({ ...route, parts: manifestRouteParts(route.path) }))
    const pages = walk('pages').filter((filePath) => filePath.endsWith('.vue'))
    const uncovered = pages
      .map((filePath) => ({ filePath, parts: pageRouteParts(filePath) }))
      .filter((page) => !manifestRoutes.some((route) => routePartsMatch(page.parts, route.parts)))
      .map((page) => page.filePath)

    expect(uncovered).toEqual([])
  })

  test('all Figma coverage gaps are deliberately labelled', () => {
    const unlabeledGaps = FIGMA_FRAMES.filter((frame) => {
      return ['partial', 'planned'].includes(frame.status) && !frame.gap && !frame.evidence
    })

    expect(unlabeledGaps).toEqual([])
  })

  test('covered Figma frames include regression or implementation evidence', () => {
    const missingEvidence = FIGMA_FRAMES.filter((frame) => frame.status === 'covered' && !frame.evidence)

    expect(missingEvidence).toEqual([])
  })
})

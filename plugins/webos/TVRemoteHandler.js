class TVRemoteHandler {
  constructor() {
    this.handlers = new Map()
    this.focusedElement = null
    this.focusTrapStack = []
    this.enabled = true
    this.DEBUG = false
    // Key-hold tracking (event.repeat not reliable on webOS 3 / Chromium 38)
    this._heldKeys = new Set()
    this._heldSince = {}
    this._upHoldTimer = null
    this._initialFocusTimer = null
    this._tizenKeysRegistered = false
    this.routeHistory = []
    this._suppressNextRouteRecord = false
    this.focusRestoreStack = []
  }

  log(...args) {
    if (this.DEBUG) console.log('[TVRemote]', ...args)
  }

  init() {
    this.registerTizenRemoteKeys()
    this._keydownHandler = this.handleKeydown.bind(this)
    this._keyupHandler = this.handleKeyup.bind(this)
    this._focusinHandler = this.handleFocusin.bind(this)
    this._clickHandler = this.handleClick.bind(this)
    document.addEventListener('keydown', this._keydownHandler)
    document.addEventListener('keyup', this._keyupHandler)
    document.addEventListener('focusin', this._focusinHandler)
    // Magic Remote / mouse pointer clicks (e.g. a webOS Magic Remote's cursor mode)
    // fire a click without ever moving document.activeElement — several tv-* controls
    // even call preventDefault() on mousedown to suppress native focus-follows-click.
    // Without this, D-pad navigation loses its anchor after any pointer interaction.
    document.addEventListener('click', this._clickHandler, true)
    // Ein verpasstes keyup (z. B. wenn ein Dialog mitten im Tastendruck aufgeht) darf
    // die Navigation nicht dauerhaft blockieren -> beim Fokusverlust Tastenstatus leeren.
    window.addEventListener('blur', () => this._clearHeldKeys())
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this._clearHeldKeys()
    })
    this.log('Initialized')
  }

  _hasOverlayOpen() {
    if (this._getOpenModalRoot()) return true
    const store = window.$nuxt?.$store
    return !!(store?.state?.showSideDrawer)
  }

  _clearHeldKeys() {
    this._heldKeys.clear()
    this._heldSince = {}
    if (this._upHoldTimer) {
      clearTimeout(this._upHoldTimer)
      this._upHoldTimer = null
    }
  }

  registerTizenRemoteKeys() {
    if (this._tizenKeysRegistered || typeof window === 'undefined') return
    const inputDevice = window.tizen?.tvinputdevice
    if (!inputDevice) return

    const keys = [
      'MediaPlayPause',
      'MediaPlay',
      'MediaPause',
      'MediaStop',
      'MediaFastForward',
      'MediaRewind',
      'MediaTrackNext',
      'MediaTrackPrevious',
      'ColorF0Red',
      'ColorF1Green',
      'ColorF2Yellow',
      'ColorF3Blue',
      'ChannelUp',
      'ChannelDown'
    ]

    try {
      if (typeof inputDevice.registerKeyBatch === 'function') {
        inputDevice.registerKeyBatch(keys)
      } else if (typeof inputDevice.registerKey === 'function') {
        keys.forEach((keyName) => inputDevice.registerKey(keyName))
      }
      this._tizenKeysRegistered = true
    } catch (error) {
      console.warn('[TVRemote] Failed to register Tizen remote keys', error)
    }
  }

  destroy() {
    document.removeEventListener('keydown', this._keydownHandler)
    document.removeEventListener('keyup', this._keyupHandler)
    document.removeEventListener('focusin', this._focusinHandler)
    document.removeEventListener('click', this._clickHandler, true)
    if (this._initialFocusTimer) {
      clearTimeout(this._initialFocusTimer)
      this._initialFocusTimer = null
    }
    this.handlers.clear()
  }

  handleFocusin(event) {
    const el = event.target
    if (!el || el === this.focusedElement) return
    // Keep webos-focused in sync with native browser focus
    el.classList.add('webos-focused')
    document.querySelectorAll('.webos-focused').forEach((prev) => {
      if (prev !== el) prev.classList.remove('webos-focused')
    })
    this.focusedElement = el
  }

  // Runs on every click regardless of input device. A Magic Remote pointer click
  // (or any mouse click) never moves document.activeElement on its own for
  // [data-focusable] divs/spans, and several tv-* controls explicitly block the
  // browser's default focus-follows-mousedown behavior. Re-asserting focus here
  // keeps document.activeElement (and this.focusedElement) pointed at whatever was
  // last clicked, so D-pad navigation always has a valid anchor to resume from.
  handleClick(event) {
    if (!this.enabled) return
    const target = event.target
    if (!target || typeof target.closest !== 'function') return
    const candidate = target.closest('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [data-focusable], [tabindex]')
    if (!candidate || candidate === document.activeElement) return
    this.setFocus(candidate)
  }

  handleKeydown(event) {
    if (!this.enabled) return
    let key = event.key && event.key !== 'Unidentified' ? event.key : event.keyCode
    // webOS liefert die Zurueck-Taste je nach Geraet als key 'GoBack'/'Back' oder nur
    // ueber den keyCode 461/10009 — immer als 'Back' behandeln.
    const kcode = event.keyCode || event.which
    if (kcode === 461 || kcode === 10009) key = 'Back'

    this.log('Keydown:', key)

    if (this._isTextEditingTarget(event.target || document.activeElement)) {
      if (this._isBackKey(key) || key === 'Enter' || key === 13) {
        event.preventDefault()
        this._returnFocusFromInput(event.target || document.activeElement)
      }
      return
    }

    const isRepeat = event.repeat === true
    let isHeld = isRepeat || this._heldKeys.has(key)
    if (isHeld && !isRepeat) {
      const since = this._heldSince[key] || 0
      // Aelter als 1.5 s ohne keyup: der keyup ist verloren gegangen -> neuer Druck
      if (!since || Date.now() - since > 1500) {
        this._heldKeys.delete(key)
        delete this._heldSince[key]
        isHeld = false
      }
    }

    // In Dialogen / im Seitenmenue gibt es nichts zu scrollen: gehaltene Pfeiltasten
    // MUESSEN weiter durch die Eintraege springen (sonst wirkt der Dialog tot).
    const inOverlay = this._hasOverlayOpen()
    switch (key) {
      case 'ArrowUp':
      case 'Up':
      case 38:
        event.preventDefault()
        if (!isHeld) {
          this._heldKeys.add(key)
          this._heldSince[key] = Date.now()
          if (!inOverlay) {
            // 3-second hold on Up → jump to the appbar toolbar
            this._upHoldTimer = setTimeout(() => {
              this._upHoldTimer = null
              this._focusAppbar()
            }, 3000)
          }
          this.navigateFocus('up')
        } else if (inOverlay) {
          this.navigateFocus('up')
        } else {
          // Key held down: scroll content instead of jumping between elements
          this._scrollInDirection('up')
        }
        break
      case 'ArrowDown':
      case 'Down':
      case 40:
        event.preventDefault()
        if (!isHeld) {
          this._heldKeys.add(key)
          this._heldSince[key] = Date.now()
          this.navigateFocus('down')
        } else if (inOverlay) {
          this.navigateFocus('down')
        } else {
          this._scrollInDirection('down')
        }
        break
      case 'ArrowLeft':
      case 'Left':
      case 37:
        event.preventDefault()
        if (this._cycleCollapsedDropdown(-1)) break
        this.navigateFocus('left')
        break
      case 'ArrowRight':
      case 'Right':
      case 39:
        event.preventDefault()
        if (this._cycleCollapsedDropdown(1)) break
        this.navigateFocus('right')
        break
      case 'Enter':
      case 13:
        event.preventDefault()
        this.activateFocused()
        break
      case 'Escape':
      case 'Back':
      case 'GoBack':
      case 'BrowserBack':
      case 'Backspace':
      case 'XF86Back':
      case 8:
      case 461:
      case 10009:
        event.preventDefault()
        this.handleBack()
        break
      case 'MediaPlayPause':
      case 'PlayPause':
      case 10252:
        event.preventDefault()
        this.emitMediaKey('playPause')
        break
      case 'MediaTrackNext':
      case 'MediaFastForward':
      case 'XF86AudioNext':
      case 417:
      case 10233:
        event.preventDefault()
        this.emitMediaKey('next')
        break
      case 'MediaTrackPrevious':
      case 'MediaRewind':
      case 'XF86AudioPrev':
      case 412:
      case 10232:
        event.preventDefault()
        this.emitMediaKey('previous')
        break
      case 'ColorRed':
      case 'Red':
      case 'ColorF0Red':
      case 403:
        this.emitColorKey('red')
        break
      case 'ColorGreen':
      case 'Green':
      case 'ColorF1Green':
      case 404:
        this.emitColorKey('green')
        break
      case 'ColorYellow':
      case 'Yellow':
      case 'ColorF2Yellow':
      case 405:
        this.emitColorKey('yellow')
        break
      case 'ColorBlue':
      case 'Blue':
      case 'ColorF3Blue':
      case 406:
        this.emitColorKey('blue')
        break
      case 'ChannelUp':
      case 427:
        event.preventDefault()
        this.emitMediaKey('seekForward')
        break
      case 'ChannelDown':
      case 428:
        event.preventDefault()
        this.emitMediaKey('seekBackward')
        break
      case 'Play':
      case 'MediaPlay':
      case 415:
        event.preventDefault()
        this.emitMediaKey('playPause')
        break
      case 'Pause':
      case 'MediaPause':
      case 19:
        event.preventDefault()
        this.emitMediaKey('pause')
        break
      case 'Stop':
      case 'MediaStop':
      case 413:
        event.preventDefault()
        this.emitMediaKey('stop')
        break
    }
  }

  handleKeyup(event) {
    const key = event.key && event.key !== 'Unidentified' ? event.key : event.keyCode
    this._heldKeys.delete(key)
    if (this._heldSince) delete this._heldSince[key]
    if (key === 'ArrowUp' || key === 'Up' || key === 38) {
      if (this._upHoldTimer) {
        clearTimeout(this._upHoldTimer)
        this._upHoldTimer = null
      }
    }
  }

  navigateFocus(direction) {
    const store = window.$nuxt?.$store
    const drawerOpen = store?.state.showSideDrawer
    const current = this.getFocusedElement()
    const modalRoot = this._getOpenModalRoot()
    const playerRoot = this._getActivePlayerRoot()

    // The redesign uses a right-side navigation drawer. While expanded,
    // pressing Left exits the drawer and restores focus to the page content.
    if (drawerOpen && direction === 'left') {
      store.commit('setShowSideDrawer', false)
      return
    }

    // Focus trap: while a modal/drawer is open only navigate among its elements.
    // While the fullscreen player is open, keep navigation inside the overlay.
    // Die Mini-Player-Leiste ist KEIN Fokus-Kaefig: von dort muss man mit den
    // Pfeiltasten wieder in die Liste/Seite kommen koennen.
    let root = modalRoot || (drawerOpen ? document.getElementById('side-drawer-panel') : null)
    if (!root && playerRoot && playerRoot.classList.contains('fullscreen')) {
      root = playerRoot
    }

    const onScreen = this.getFocusableElements(root)
    if (modalRoot && current && !modalRoot.contains(current)) {
      if (onScreen.length) this.setFocus(onScreen[0])
      return
    }
    if (drawerOpen && root && current && !root.contains(current)) {
      if (onScreen.length) this.setFocus(onScreen[0])
      return
    }
    if (playerRoot && root === playerRoot && current && !playerRoot.contains(current)) {
      const preferred = playerRoot.querySelector('#playerControls .play-btn') || onScreen[0]
      if (preferred) this.setFocus(preferred)
      return
    }
    if (!current) {
      const preferred = playerRoot && root === playerRoot ? playerRoot.querySelector('#playerControls .play-btn') : null
      if (preferred) this.setFocus(preferred)
      else if (onScreen.length) this.setFocus(onScreen[0])
      else if (drawerOpen) store.commit('setShowSideDrawer', false)
      return
    }

    const sequentialTarget = this._getSequentialTarget(current, direction, root)
    if (sequentialTarget) {
      this.setFocus(sequentialTarget)
      return
    }

    const directedTarget = this._getDirectedTarget(current, direction, root)
    if (directedTarget) {
      this.setFocus(directedTarget)
      return
    }

    const appbar = document.getElementById('appbar')
    const currentInAppbar = appbar && appbar.contains(current)
    // On a single Up press, don't jump from content into the appbar while there
    // is still scroll room above — let Up scroll first and reach the appbar only
    // once the content is topped out.
    const blockAppbar = (el) => {
      if (currentInAppbar || direction !== 'up' || !appbar || !appbar.contains(el)) return false
      const scrollable = this._findScrollableParent(current) || document.scrollingElement || document.documentElement
      return scrollable && scrollable.scrollTop > 0
    }
    // Der Mini-Player liegt als Leiste ueber dem unteren Bildrand. Ohne Sonderfall
    // gewinnt er bei Pfeil runter gegen die naechste (noch nicht sichtbare) Reihe,
    // weil der Abstand 0 ist -> Fokus springt aus der Cover-Reihe in die Player-Leiste.
    // Deshalb: erst Inhalt (auch ausserhalb des Viewports), Player-Leiste nur als Fallback
    // und wenn der Fokus schon im Player steht.
    const playerEl = this._getActivePlayerRoot()
    const currentInPlayer = !!(playerEl && current && playerEl.contains(current))
    const basePool = (pool) => pool.filter((el) => el !== current && !blockAppbar(el))
    const contentPool = (pool) => basePool(pool).filter((el) => currentInPlayer || !playerEl || !playerEl.contains(el))

    let best = this._pickInDirection(current, direction, contentPool(onScreen))
    if (!best) {
      // Nothing on-screen in this direction — consider items just outside the
      // viewport so focus MOVES to the next item (which setFocus then pulls fully
      // into view) instead of blindly scrolling the whole container. Restrict
      // this to the SAME lane (aligned row/column) so we continue along a list or
      // shelf but never wrap to an unrelated row when a row simply ends.
      const offScreen = this.getFocusableElements(root, true)
      best = this._pickInDirection(current, direction, contentPool(offScreen))
    }
    if (!best && playerEl && !currentInPlayer) {
      // Nichts mehr im Inhalt -> jetzt darf die Player-Leiste dran sein.
      best = this._pickInDirection(current, direction, basePool(onScreen)) || this._pickInDirection(current, direction, basePool(this.getFocusableElements(root, true)))
    }

    if (best) this.setFocus(best)
    else if (direction === 'left' || direction === 'right') this.setFocus(current)
    else this._scrollInDirection(direction)
  }

  _getDirectedTarget(current, direction, root = null) {
    const attr = `data-tv-${direction}-target`
    const selector = current?.getAttribute?.(attr)
    if (!selector) return null
    const scope = root || document
    const target = scope.querySelector(selector) || document.querySelector(selector)
    if (!target || target === current) return null
    const style = window.getComputedStyle(target)
    if (style.display === 'none' || style.visibility === 'hidden') return null
    const rect = target.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return null
    return target
  }

  _cycleCollapsedDropdown(direction) {
    const focused = this.getFocusedElement()
    if (!focused?.classList?.contains('bb-dropdown-trigger')) return false
    if (focused.getAttribute('aria-expanded') !== 'false') return false
    focused.dispatchEvent(new CustomEvent('tv-dropdown-cycle', { detail: { direction }, bubbles: false }))
    return true
  }

  _getSequentialTarget(current, direction, root = null) {
    const group = current?.closest?.('[data-tv-roving], [role="listbox"], [role="menu"], [role="menubar"], [role="radiogroup"], [role="tablist"]')
    if (!group || (root && !root.contains(group))) return null

    const role = group.getAttribute('role')
    const explicitOrientation = group.getAttribute('aria-orientation')
    const horizontalRoles = ['menubar', 'tablist']
    const isHorizontal = explicitOrientation === 'horizontal' || (!explicitOrientation && horizontalRoles.includes(role))
    const isExpectedDirection = isHorizontal
      ? direction === 'left' || direction === 'right'
      : direction === 'up' || direction === 'down'

    if (!isExpectedDirection) return null

    const focusable = this.getFocusableElements(group, true)
    const index = focusable.indexOf(current)
    if (index < 0) return null

    const delta = (direction === 'down' || direction === 'right') ? 1 : -1
    const nextIndex = Math.max(0, Math.min(focusable.length - 1, index + delta))
    return focusable[nextIndex] || current
  }

  // Spatial pick following TV conventions:
  //   • left/right stay within the current ROW (require vertical overlap), so a
  //     row bottoms out at its edge instead of wrapping to an unrelated element.
  //   • up/down move BETWEEN rows (no horizontal-overlap requirement) and pick
  //     the nearest, best-aligned target.
  // The along-axis edge gate uses a tolerance scaled to the focused element so a
  // neighbour is never dropped just because the focused item grew via scale().
  _pickInDirection(current, direction, pool) {
    const cur = current.getBoundingClientRect()
    const curCx = (cur.left + cur.right) / 2
    const curCy = (cur.top + cur.bottom) / 2
    const tolX = Math.max(8, Math.min(cur.width * 0.5, 48))
    const tolY = Math.max(8, Math.min(cur.height * 0.5, 48))
    let best = null
    let bestScore = Infinity
    for (const el of pool) {
      const r = el.getBoundingClientRect()
      const cx = (r.left + r.right) / 2
      const cy = (r.top + r.bottom) / 2
      const vOverlap = Math.min(r.bottom, cur.bottom) - Math.max(r.top, cur.top) > 0
      const hOverlap = Math.min(r.right, cur.right) - Math.max(r.left, cur.left) > 0
      let forward
      let cross
      switch (direction) {
        case 'right':
          if (!(r.left >= cur.right - tolX && cx > curCx && vOverlap)) continue
          forward = Math.max(r.left - cur.right, 0)
          cross = Math.abs(cy - curCy)
          break
        case 'left':
          if (!(r.right <= cur.left + tolX && cx < curCx && vOverlap)) continue
          forward = Math.max(cur.left - r.right, 0)
          cross = Math.abs(cy - curCy)
          break
        case 'down':
          if (!(r.top >= cur.bottom - tolY && cy > curCy)) continue
          forward = Math.max(r.top - cur.bottom, 0)
          cross = Math.abs(cx - curCx) * (hOverlap ? 1 : 1.5)
          break
        default: // up
          if (!(r.bottom <= cur.top + tolY && cy < curCy)) continue
          forward = Math.max(cur.top - r.bottom, 0)
          cross = Math.abs(cx - curCx) * (hOverlap ? 1 : 1.5)
          break
      }
      // Along-axis gap dominates; cross-axis misalignment breaks ties.
      const score = forward + cross
      if (score < bestScore) {
        bestScore = score
        best = el
      }
    }
    return best
  }

  getFocusableElements(root, includeOffscreen = false) {
    let container = root || document
    // Auto-scope to an open modal overlay so D-pad can't escape to background content
    if (!root) {
      const openModal = this._getOpenModalRoot()
      if (openModal) container = openModal
      else {
        const playerRoot = this._getActivePlayerRoot()
        if (playerRoot?.classList.contains('fullscreen')) container = playerRoot
      }
    }
    return Array.from(
      container.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]):not([data-tv-skip]), select:not([disabled]):not([data-tv-skip]), textarea:not([disabled]):not([data-tv-skip]), [tabindex]:not([tabindex="-1"]), [data-focusable]'
      )
    ).filter((el) => {
      if (el.hasAttribute('data-tv-skip')) return false
      if (!root && !window.$nuxt?.$store?.state.showSideDrawer && el.closest('#side-drawer-panel')) return false
      const style = window.getComputedStyle(el)
      if (style.display === 'none' || style.visibility === 'hidden' || el.offsetParent === null) return false
      const rect = el.getBoundingClientRect()
      // Skip zero-area elements (e.g. empty connection / download indicators)
      if (rect.width <= 0 || rect.height <= 0) return false
      // Exclude elements translated off-screen (e.g. closed drawer sliding right)
      // unless the caller explicitly wants just-offscreen candidates so focus can
      // move to the next item and be scrolled into view.
      if (!includeOffscreen && (rect.right <= 0 || rect.bottom <= 0 || rect.left >= window.innerWidth || rect.top >= window.innerHeight)) return false
      // Exclude elements clipped by an overflow:hidden ancestor (e.g. content
      // behind the mini player bar after #content shrinks with playerOpen class).
      // Skip this check in the off-screen pass — its whole purpose is to find
      // elements just outside the viewport so focus can move there and scroll
      // them in; overflow:hidden on #content must not block that.
      if (!includeOffscreen) {
        let node = el.parentElement
        while (node && node !== document.body) {
          const ps = window.getComputedStyle(node)
          if (ps.overflow === 'hidden' || ps.overflowY === 'hidden') {
            const pr = node.getBoundingClientRect()
            if (rect.bottom > pr.bottom + 2 || rect.top < pr.top - 2) return false
          }
          node = node.parentElement
        }
      }
      return true
    })
  }

  _getOpenModalRoot() {
    return Array.from(document.querySelectorAll('.bb-tv-modal-shell, .modal')).find((modal) => {
      const style = window.getComputedStyle(modal)
      if (style.opacity === '0' || style.display === 'none' || style.visibility === 'hidden') return false
      const rect = modal.getBoundingClientRect()
      return rect.width > 0 && rect.height > 0
    }) || null
  }

  _getActivePlayerRoot() {
    const root = document.getElementById('streamContainer')
    if (!root) return null
    const style = window.getComputedStyle(root)
    if (style.display === 'none' || style.visibility === 'hidden') return null
    const rect = root.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return null
    return root
  }

  getFocusedElement() {
    const active = document.activeElement
    // document.activeElement defaults to <body> when nothing is focused, which
    // would make spatial navigation compute from the whole-page rect. Treat the
    // body/html as "nothing focused" and fall back to the element we last set.
    if (active && active !== document.body && active !== document.documentElement) {
      return active
    }
    if (this.focusedElement && this.focusedElement.isConnected) {
      return this.focusedElement
    }
    return null
  }

  setFocus(el) {
    if (!el) return null
    // Plain <div>/<span> elements (e.g. [data-focusable]) are NOT natively
    // focusable, so el.focus() is a no-op and document.activeElement never
    // updates — breaking the spatial nav that reads activeElement. Give any
    // non-natively-focusable element a tabindex so focus() actually works.
    if (!this._isNativelyFocusable(el) && !el.hasAttribute('tabindex')) {
      el.setAttribute('tabindex', '-1')
    }
    // focus() itself can trigger a partial native scroll; suppress it and do a
    // deterministic "fully reveal" pass so the focused item is never left half
    // off-screen (which used to need a second D-pad press to bring it in).
    try {
      el.focus({ preventScroll: true })
    } catch (e) {
      el.focus()
    }
    el.classList.add('webos-focused')
    this.focusedElement = el

    this._ensureVisible(el)

    document.querySelectorAll('.webos-focused').forEach((prev) => {
      if (prev !== el) prev.classList.remove('webos-focused')
    })

    this.log('Focus set to:', el.tagName, el.textContent?.substring(0, 50))
    return el
  }

  // Scroll every scrollable ancestor (and the window) the minimum needed so the
  // element sits FULLY inside the viewport with a small margin. Done in one pass
  // so a freshly-focused item is immediately, completely visible.
  _ensureVisible(el) {
    const margin = 28
    let node = el.parentElement
    while (node && node !== document.body && node !== document.documentElement) {
      const style = window.getComputedStyle(node)
      const scrollableY = /(auto|scroll)/.test(style.overflowY) && node.scrollHeight > node.clientHeight
      const scrollableX = /(auto|scroll)/.test(style.overflowX) && node.scrollWidth > node.clientWidth
      if (scrollableY || scrollableX) {
        const nr = node.getBoundingClientRect()
        let er = el.getBoundingClientRect()
        if (scrollableY) {
          if (er.top < nr.top + margin) node.scrollTop -= nr.top + margin - er.top
          else if (er.bottom > nr.bottom - margin) node.scrollTop += er.bottom - (nr.bottom - margin)
        }
        if (scrollableX) {
          er = el.getBoundingClientRect()
          if (er.left < nr.left + margin) node.scrollLeft -= nr.left + margin - er.left
          else if (er.right > nr.right - margin) node.scrollLeft += er.right - (nr.right - margin)
        }
      }
      node = node.parentElement
    }
    // Finally reconcile against the viewport itself.
    const er = el.getBoundingClientRect()
    const vw = window.innerWidth
    const vh = window.innerHeight
    let dy = 0
    let dx = 0
    if (er.top < margin) dy = er.top - margin
    else if (er.bottom > vh - margin) dy = er.bottom - (vh - margin)
    if (er.left < margin) dx = er.left - margin
    else if (er.right > vw - margin) dx = er.right - (vw - margin)
    if (dy || dx) window.scrollBy(dx, dy)
  }

  _isNativelyFocusable(el) {
    const tag = el.tagName
    if (tag === 'A') return el.hasAttribute('href')
    return tag === 'BUTTON' || tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA'
  }

  _isTextEditingTarget(el) {
    if (!el) return false
    if (el.isContentEditable) return true
    const tag = el.tagName
    if (tag === 'TEXTAREA') return true
    if (tag !== 'INPUT') return false
    const type = (el.getAttribute('type') || 'text').toLowerCase()
    return !['button', 'checkbox', 'color', 'file', 'hidden', 'image', 'radio', 'range', 'reset', 'submit'].includes(type)
  }

  _isUsableFocusTarget(el) {
    if (!el || !el.isConnected || el === document.body || el === document.documentElement) return false
    if (el.hasAttribute('data-tv-skip')) return false
    const style = window.getComputedStyle(el)
    if (style.display === 'none' || style.visibility === 'hidden' || el.offsetParent === null) return false
    const rect = el.getBoundingClientRect()
    return rect.width > 0 && rect.height > 0 && rect.right > 0 && rect.bottom > 0 && rect.left < window.innerWidth && rect.top < window.innerHeight
  }

  rememberFocusForOverlay() {
    const current = this.getFocusedElement()
    if (!this._isUsableFocusTarget(current)) return
    if (current.closest('.modal, .bb-tv-modal-shell, #side-drawer-panel')) return

    const last = this.focusRestoreStack[this.focusRestoreStack.length - 1]
    if (last !== current) this.focusRestoreStack.push(current)
    if (this.focusRestoreStack.length > 10) this.focusRestoreStack.shift()
  }

  restoreFocusAfterOverlay({ delay = 80, preferContent = true } = {}) {
    setTimeout(() => {
      while (this.focusRestoreStack.length) {
        const target = this.focusRestoreStack.pop()
        if (this._isUsableFocusTarget(target)) {
          this.setFocus(target)
          return
        }
      }
      this.scheduleInitialFocus({ delay: 0, attempts: 4, preferContent })
    }, delay)
  }

  _isBackKey(key) {
    return key === 'Escape' || key === 'Back' || key === 'GoBack' || key === 'BrowserBack' || key === 'Backspace' || key === 'XF86Back' || key === 8 || key === 461 || key === 10009
  }

  _returnFocusFromInput(input) {
    if (!input) return
    const proxy = input.closest('[data-tv-input-control]')
    try {
      input.blur()
    } catch (error) {
      this.log('Unable to blur text input', error)
    }
    if (proxy) this.setFocus(proxy)
  }

  activateFocused() {
    const current = this.getFocusedElement()
    if (current) {
      current.click()
      this.log('Activated:', current.tagName)
    }
  }

  _closeOpenDropdown() {
    const trigger = Array.from(document.querySelectorAll('.bb-dropdown-trigger[aria-expanded="true"]')).find((el) => {
      const style = window.getComputedStyle(el)
      const rect = el.getBoundingClientRect()
      return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0
    })
    if (!trigger) return false

    trigger.click()
    this.setFocus(trigger)
    return true
  }

  _hasVisibleModal() {
    return !!this._getOpenModalRoot()
  }

  _closeOpenModal() {
    const modalRoot = this._getOpenModalRoot()
    if (!modalRoot) return false

    window.$nuxt?.$eventBus?.$emit('close-modal')

    if (modalRoot.classList.contains('bb-tv-modal-shell')) {
      modalRoot.dispatchEvent(new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true
      }))
    }

    return true
  }

  _currentRoutePath(router) {
    if (router?.currentRoute?.path) return router.currentRoute.path
    const hashPath = window.location.hash.replace(/^#/, '').split('?')[0]
    return hashPath || window.location.pathname || '/'
  }

  _currentRouteFullPath(router) {
    if (router?.currentRoute?.fullPath) return router.currentRoute.fullPath
    return this._currentRoutePath(router)
  }

  rememberRoute(route) {
    if (this._suppressNextRouteRecord) {
      this._suppressNextRouteRecord = false
      return
    }
    const fullPath = route?.fullPath || route?.path || this._currentRouteFullPath(window.$nuxt?.$router)
    if (!fullPath || this.routeHistory[this.routeHistory.length - 1] === fullPath) return
    // Platzhalter-Startseite und Anmelde-Bounce (/connect -> /bookshelf beim
    // automatischen Resume) gehoeren nicht in den Back-Stack.
    if (fullPath === '/' || fullPath === '/connect' || fullPath.startsWith('/connect?')) return
    this.routeHistory.push(fullPath)
    if (this.routeHistory.length > 50) this.routeHistory.shift()
  }

  _rootRoutePath(store) {
    return store?.state?.user?.serverConnectionConfig ? '/bookshelf' : '/connect'
  }

  _isRootRoute(path, store) {
    const rootPath = this._rootRoutePath(store)
    return path === rootPath || path === '/' || path === ''
  }

  _navigateBackOrExit() {
    const store = window.$nuxt?.$store
    const router = window.$nuxt?.$router
    const path = this._currentRoutePath(router)

    if (router && !this._isRootRoute(path, store)) {
      const currentFullPath = this._currentRouteFullPath(router)
      while (this.routeHistory.length && this.routeHistory[this.routeHistory.length - 1] === currentFullPath) {
        this.routeHistory.pop()
      }
      const target = this.routeHistory[this.routeHistory.length - 1] || this._rootRoutePath(store)
      if (!this.routeHistory.length && target) this.routeHistory = [target]
      this._suppressNextRouteRecord = true
      router.replace(target)
      return
    }

    this.emitMediaKey('back')
    // Wurzel-Route: webOS' eigenen Beenden-Dialog zeigen ("App beenden?").
    // Ohne das ist die Zuruecktaste auf der Buecher-/Albumliste ein toter Knopf.
    try {
      if (window.PalmSystem && typeof window.PalmSystem.platformBack === 'function') {
        window.PalmSystem.platformBack()
      }
    } catch (error) {
      this.log('platformBack failed', error)
    }
  }

  handleBack() {
    const store = window.$nuxt?.$store
    // 1. Collapse lightweight dropdowns before treating Back as navigation.
    if (this._closeOpenDropdown()) return

    // 2. Dismiss the side drawer overlay first if it's open — an open overlay
    // should always be the first thing Back closes, never a navigation.
    if (store?.state.showSideDrawer) {
      store.commit('setShowSideDrawer', false)
      return
    }
    // 3. Close the ebook reader if open — it has no .modal class so the DOM
    // check below would miss it.
    if (store?.state.showReader) {
      window.$nuxt?.$eventBus?.$emit('close-ebook')
      return
    }
    // 4. Close any open modal. Check both the Vuex flag and any visible modal
    // overlay in the DOM, since not every modal variant flips the flag.
    if (store?.state.globals?.isModalOpen || this._hasVisibleModal()) {
      if (this._closeOpenModal()) return
      window.$nuxt?.$eventBus?.$emit('close-modal')
      return
    }
    // 5. Collapse the fullscreen player to the mini player before leaving the page.
    if (store?.state.playerIsFullscreen) {
      window.$nuxt?.$eventBus?.$emit('minimize-player')
      return
    }
    // 6. Otherwise navigate back until root; root Back is the exit-app affordance.
    this._navigateBackOrExit()
  }

  emitMediaKey(action) {
    window.dispatchEvent(new CustomEvent('webos-media-key', { detail: { action } }))
    this.log('Media key:', action)
  }

  emitColorKey(color) {
    window.dispatchEvent(new CustomEvent('webos-color-key', { detail: { color } }))
    this.log('Color key:', color)
  }

  _focusAppbar() {
    const appbar = document.getElementById('appbar')
    if (!appbar) return
    const focusable = this.getFocusableElements(appbar)
    if (focusable.length) this.setFocus(focusable[0])
    this.log('Long-press Up: focused appbar')
  }

  _scrollInDirection(direction) {
    const focused = this.getFocusedElement()
    const scrollable = this._findScrollableParent(focused, direction) || document.scrollingElement || document.documentElement
    const amount = 250
    if (direction === 'up') scrollable.scrollBy({ top: -amount, behavior: 'smooth' })
    else if (direction === 'down') scrollable.scrollBy({ top: amount, behavior: 'smooth' })
    else if (direction === 'left') scrollable.scrollBy({ left: -amount, behavior: 'smooth' })
    else if (direction === 'right') scrollable.scrollBy({ left: amount, behavior: 'smooth' })
  }

  // Find the nearest scrollable ancestor that can actually scroll in the given
  // direction. Passing a direction prevents a horizontal shelf row (overflow-x:
  // auto) from being returned for a vertical scroll request — which would cause
  // Down to scroll inside the shelf rather than the page.
  _findScrollableParent(el, direction = null) {
    if (!el) return null
    let node = el.parentElement
    while (node && node !== document.body) {
      const style = window.getComputedStyle(node)
      const overflow = style.overflow + style.overflowY + style.overflowX
      if (/(auto|scroll)/.test(overflow)) {
        const canScrollY = node.scrollHeight > node.clientHeight
        const canScrollX = node.scrollWidth > node.clientWidth
        if (direction === 'up' || direction === 'down') {
          if (canScrollY) return node
        } else if (direction === 'left' || direction === 'right') {
          if (canScrollX) return node
        } else if (canScrollY || canScrollX) {
          return node
        }
      }
      node = node.parentElement
    }
    return null
  }

  scheduleInitialFocus({
    delay = 0,
    attempts = 6,
    interval = 150,
    preserveAppbar = false,
    preferContent = false
  } = {}) {
    if (this._initialFocusTimer) {
      clearTimeout(this._initialFocusTimer)
      this._initialFocusTimer = null
    }

    let attempt = 0
    const run = () => {
      const appbar = document.getElementById('appbar')
      const sidebar = document.getElementById('side-drawer-panel')
      const focused = this.getFocusedElement()

      if (attempt === 0 && preserveAppbar && focused && focused.isConnected && appbar && appbar.contains(focused)) {
        this.setFocus(focused)
        return
      }

      this.setInitialFocus()

      const active = this.getFocusedElement()
      const hasFocus = !!(active && active.isConnected)
      const contentReady = !preferContent || this.getFocusableElements().some((el) => {
        if (appbar && appbar.contains(el)) return false
        if (sidebar && sidebar.contains(el)) return false
        return true
      })
      // Detailseite: erst zufrieden sein, wenn der Abspielen-Knopf im DOM ist
      // (sonst landet der Fokus auf dem Cover, waehrend die Seite noch laedt).
      const routeName = window.$nuxt?.$route?.name || ''
      const initialTargetReady = !routeName.startsWith('item-id') || this.getFocusableElements().some((el) => el.hasAttribute('data-tv-initial-focus'))

      if (hasFocus && contentReady && initialTargetReady) return

      attempt += 1
      if (attempt < attempts) {
        this._initialFocusTimer = setTimeout(run, interval)
      }
    }

    this._initialFocusTimer = setTimeout(run, delay)
  }

  setInitialFocus() {
    const modalRoot = this._getOpenModalRoot()
    if (modalRoot) {
      const focused = this.getFocusedElement()
      if (focused && focused.isConnected && modalRoot.contains(focused)) {
        return this.setFocus(focused)
      }
      const focusable = this.getFocusableElements(modalRoot)
      const initialFocusSelector = modalRoot.getAttribute('data-tv-initial-focus-selector')
      if (initialFocusSelector) {
        try {
          const initialTarget = modalRoot.querySelector(initialFocusSelector)
          if (initialTarget && focusable.includes(initialTarget)) return this.setFocus(initialTarget)
        } catch (e) {
          this.log('Invalid modal initial focus selector:', initialFocusSelector, e)
        }
      }
      const preferred = focusable.find((el) => el.hasAttribute('data-tv-initial-focus'))
      if (preferred) return this.setFocus(preferred)
      if (focusable.length) return this.setFocus(focusable[0])
      return null
    }

    const playerRoot = this._getActivePlayerRoot()
    const focused = this.getFocusedElement()
    if (playerRoot && focused && focused.isConnected && playerRoot.contains(focused)) {
      return this.setFocus(focused)
    }
    if (playerRoot?.classList.contains('fullscreen')) {
      const preferred = playerRoot.querySelector('#playerControls .play-btn')
      if (preferred) {
        return this.setFocus(preferred)
      }
    }

    const appbar = document.getElementById('appbar')
    const sidebar = document.getElementById('side-drawer-panel')
    const all = this.getFocusableElements()
    // Prefer content elements (not appbar) — pick the one with the smallest
    // top position in the viewport so we land at the top of the page content.
    const content = all.filter(el => {
      if (appbar && appbar.contains(el)) return false
      if (sidebar && sidebar.contains(el)) return false
      return true
    })
    const pool = content.length ? content : all
    if (!pool.length) return null
    const preferred = pool.find((el) => el.hasAttribute('data-tv-initial-focus'))
    if (preferred) return this.setFocus(preferred)
    const routeName = window.$nuxt?.$route?.name || ''
    // Detailseite: kein Fokus aufs Cover springen, waehrend der Abspielen-Knopf noch fehlt
    if (routeName.startsWith('item-id')) return null
    const topmost = pool.reduce((best, el) => {
      return el.getBoundingClientRect().top < best.getBoundingClientRect().top ? el : best
    })
    return this.setFocus(topmost)
  }

  focusDrawer() {
    const sidebar = document.getElementById('side-drawer-panel')
    if (!sidebar) return
    const focusable = this.getFocusableElements(sidebar)
    if (focusable.length) this.setFocus(focusable[0])
  }

  enable() { this.enabled = true }
  disable() { this.enabled = false }
}

const tvRemote = new TVRemoteHandler()

export default ({ app }, inject) => {
  tvRemote.init()
  inject('tvRemote', tvRemote)
  tvRemote.rememberRoute(app.router.currentRoute)

  // Auto-focus the first interactive element on each route change so D-pad
  // navigation always has a known starting point on every page.
  app.router.afterEach((to, from) => {
    tvRemote.rememberRoute(to)
    // Clear held-key state so timers/scroll from old page don't carry over
    tvRemote._clearHeldKeys()
    // Wenn die Route wechselt (z. B. System-Zurueck / History-Back), darf der
    // Vollbild-Player nicht ueber der neuen Seite stehen bleiben -> minimieren.
    if (from && to && to.fullPath !== from.fullPath && app.store.state.playerIsFullscreen) {
      window.$nuxt?.$eventBus?.$emit('minimize-player')
    }
    // If navigation was triggered from a main nav item (the appbar), keep
    // focus on that item so movement stays relative — pressing a nav button
    // shouldn't fling the selection into the middle of the new page.
    const itemDetail = (to.name || '').startsWith('item-id')
    tvRemote.scheduleInitialFocus({ delay: 150, attempts: itemDetail ? 20 : 8, interval: 150, preserveAppbar: true, preferContent: true })
  })
  // Also set initial focus on first app load
  tvRemote.scheduleInitialFocus({ delay: 300, attempts: 8, preferContent: true })

  // When any modal opens, move focus into it so D-pad works immediately
  // and Back can close it without an explicit escape sequence.
  app.store.watch(
    (state) => state.globals.isModalOpen,
    (isOpen) => {
      // Modal oeffnet/schliesst waehrend eines Tastendrucks -> gehaltenen Zustand loesen
      tvRemote._clearHeldKeys()
      if (isOpen) {
        tvRemote.rememberFocusForOverlay()
        tvRemote.scheduleInitialFocus({ delay: 80, attempts: 4 })
      } else {
        tvRemote.restoreFocusAfterOverlay({ delay: 80, preferContent: true })
      }
    }
  )

  // When the mini player opens/closes, #content height changes and previously
  // visible elements may become clipped. Reset focus so we don't start from
  // a now-invisible position.
  app.store.watch(
    (_state, getters) => getters['getIsPlayerOpen'],
    () => { tvRemote.scheduleInitialFocus({ delay: 100, attempts: 4, preferContent: true }) }
  )

  app.store.watch(
    (state) => state.showSideDrawer,
    (isOpen) => {
      if (isOpen) {
        tvRemote.rememberFocusForOverlay()
        setTimeout(() => tvRemote.focusDrawer(), 80)
      } else {
        tvRemote.restoreFocusAfterOverlay({ delay: 80, preferContent: true })
      }
    }
  )
}

export { tvRemote }

<template>
  <header id="appbar" class="bb-tv-topbar">
    <div class="bb-tv-brand">
      <button v-if="showBack" type="button" aria-label="Back" class="bb-tv-back-btn" @click="back">
        <span class="material-symbols">arrow_back</span>
        <span>Back</span>
      </button>
      <template v-if="showBack">
        <span class="bb-tv-breadcrumb-divider" aria-hidden="true">›</span>
        <span class="bb-tv-breadcrumb-title">{{ pageTitle }}</span>
      </template>
      <div v-else class="bb-tv-brand-mark">
        <span class="bb-tv-brand-dot" aria-hidden="true" />
        <span>SmartBookShelf</span>
      </div>
    </div>

    <div v-if="showLibrarySwitcher" class="bb-tv-library-switcher" aria-label="Bibliothek">
      <template v-for="(lib, i) in libraryChips">
        <div v-if="i > 0" :key="'div-' + lib.id" class="bb-tv-library-divider" />
        <button
          :key="lib.id"
          type="button"
          class="bb-tv-library-chip"
          :class="{ 'bb-tv-library-chip-active': lib.id === currentLibraryId }"
          @click="clickLibraryChip(lib.id)"
        >
          <span class="material-symbols fill">{{ lib.icon }}</span>
          <span>{{ lib.label }}</span>
        </button>
      </template>
      <div class="bb-tv-library-divider" />
      <nuxt-link
        class="bb-tv-section-tab"
        :class="{ 'bb-tv-section-tab-active': isRouteActive('/bookshelf/collections') }"
        to="/bookshelf/collections"
      >
        <span class="material-symbols">collections_bookmark</span>
        <span>{{ $strings.ButtonCollections || 'Sammlungen' }}</span>
      </nuxt-link>
    </div>

    <div class="bb-tv-topbar-actions">
      <nuxt-link v-if="user" class="bb-tv-icon-btn" :class="{ 'bb-tv-icon-btn-active': isRouteActive('/search') }" to="/search" aria-label="Search">
        <span class="material-symbols">search</span>
      </nuxt-link>

      <button v-if="user" type="button" aria-label="Notifications" class="bb-tv-icon-btn" disabled>
        <span class="material-symbols">notifications</span>
      </button>

      <nuxt-link v-if="user" class="bb-tv-icon-btn" :class="{ 'bb-tv-icon-btn-active': isRouteActive('/account') }" to="/account" aria-label="Account">
        <span class="material-symbols">person</span>
      </nuxt-link>

      <nuxt-link v-else class="bb-tv-icon-btn" :class="{ 'bb-tv-icon-btn-active': isRouteActive('/connect') }" to="/connect" aria-label="Connect">
        <span class="material-symbols">cloud</span>
      </nuxt-link>

      <button
        type="button"
        aria-label="Toggle navigation"
        class="bb-tv-icon-btn bb-tv-icon-btn-primary"
        :class="{ 'bb-tv-icon-btn-menu-open': showSideDrawer }"
        @click="clickShowSideDrawer"
      >
        <span class="material-symbols">{{ showSideDrawer ? 'menu_open' : 'menu' }}</span>
      </button>
    </div>
  </header>
</template>

<script>
import { AbsAudioPlayer } from '@/plugins/webos'

export default {
  data() {
    return {
      onCastAvailableUpdateListener: null
    }
  },
  computed: {
    isCastAvailable: {
      get() {
        return this.$store.state.isCastAvailable
      },
      set(val) {
        this.$store.commit('setCastAvailable', val)
      }
    },
    showSideDrawer() {
      return this.$store.state.showSideDrawer
    },
    currentLibrary() {
      return this.$store.getters['libraries/getCurrentLibrary']
    },
    currentLibraryName() {
      return this.currentLibrary?.name || ''
    },
    currentLibraryIcon() {
      return this.currentLibrary?.icon || 'database'
    },
    showBack() {
      if (!this.$route.name) return false
      return this.$route.name !== 'index' && !this.isTopLevelLibrarySurface
    },
    user() {
      return this.$store.state.user.user
    },
    isCasting() {
      return this.$store.state.isCasting
    },
    isPodcastLibrary() {
      return this.$store.getters['libraries/getCurrentLibraryMediaType'] === 'podcast'
    },
    isTopLevelLibrarySurface() {
      const routeName = this.$route.name || ''
      return ['bookshelf', 'bookshelf-library', 'bookshelf-latest', 'bookshelf-series', 'bookshelf-collections', 'bookshelf-authors', 'bookshelf-playlists', 'downloads', 'localMedia-folders'].includes(routeName)
    },
    showLibrarySwitcher() {
      return !!this.user && this.isTopLevelLibrarySurface
    },
    currentLibraryId() {
      return this.$store.state.libraries.currentLibraryId
    },
    libraryChips() {
      const libs = this.$store.state.libraries.libraries || []
      return libs.map((lib) => {
        const isMusic = /musik|music/i.test(lib.name || '')
        return {
          id: lib.id,
          icon: lib.mediaType === 'podcast' ? 'podcasts' : isMusic ? 'library_music' : 'menu_book',
          label: lib.name || (lib.mediaType === 'podcast' ? 'Podcasts' : 'Hörbücher')
        }
      })
    },
    pageTitle() {
      const routeName = this.$route.name || ''
      if (routeName === 'bookshelf') return 'Home'
      if (routeName === 'bookshelf-library') return this.$strings.ButtonLibrary || 'Library'
      if (routeName === 'bookshelf-series') return this.$strings.ButtonSeries || 'Series'
      if (routeName === 'bookshelf-collections') return this.$strings.ButtonCollections || 'Collections'
      if (routeName === 'bookshelf-authors') return this.$strings.ButtonAuthors || 'Authors'
      if (routeName === 'bookshelf-playlists') return this.$strings.ButtonPlaylists || 'Playlists'
      if (routeName === 'bookshelf-latest') return this.$strings.ButtonLatest || 'Latest'
      if (routeName === 'bookshelf-add-podcast') return 'Add Podcast'
      if (routeName === 'search') return this.$strings.ButtonSearch || 'Search'
      if (routeName === 'settings') return this.$strings.HeaderSettings || 'Settings'
      if (routeName === 'stats') return this.$strings.ButtonUserStats || 'Stats'
      if (routeName === 'account') return this.$strings.HeaderAccount || 'Account'
      if (routeName === 'downloads') return this.$strings.HeaderDownloads || 'Downloads'
      if (routeName === 'logs') return this.$strings.ButtonLogs || 'Logs'
      if (routeName === 'connect') return this.$strings.ButtonConnectToServer || 'Connect'
      if (routeName.startsWith('item-id-episode')) return 'Episode Detail'
      if (routeName.startsWith('item-id')) return 'Book Detail'
      if (routeName.startsWith('collection-id')) return this.$strings.ButtonCollections || 'Collection'
      if (routeName.startsWith('playlist-id')) return this.$strings.ButtonPlaylists || 'Playlist'
      if (routeName.startsWith('localMedia')) return 'Local Media'
      if (routeName.startsWith('media-id-history')) return 'Media History'
      return 'SmartBookShelf'
    },
    sectionLabel() {
      if (!this.user) return 'Offline library'
      return this.currentLibraryName || 'SmartBookShelf'
    }
  },
  methods: {
    isRouteActive(path) {
      return this.$route.path === path || this.$route.path.startsWith(path + '/')
    },
    castClick() {
      if (this.$store.getters['getIsCurrentSessionLocal']) {
        this.$eventBus.$emit('cast-local-item')
        return
      }
      AbsAudioPlayer.requestSession()
    },
    clickShowSideDrawer() {
      const nextOpen = !this.showSideDrawer
      this.$store.commit('setShowSideDrawer', nextOpen)
      if (nextOpen) {
        this.$nextTick(() => {
          setTimeout(() => {
            if (this.$tvRemote?.focusDrawer) this.$tvRemote.focusDrawer()
          }, 120)
        })
      }
    },
    async clickLibraryChip(libraryId) {
      if (libraryId === this.currentLibraryId) return
      await this.$hapticsImpact()
      await this.$store.dispatch('libraries/selectLibrary', libraryId)
    },
    async clickLibraryChipOld(mediaType) {
      const matches = this.$store.getters['libraries/getLibrariesByMediaType'](mediaType)
      if (!matches.length) {
        this.$toast.error(mediaType === 'podcast' ? 'No podcast library found' : 'No audiobook library found')
        return
      }

      await this.$hapticsImpact()

      if (matches.length === 1) {
        await this.$store.dispatch('libraries/selectLibrary', matches[0].id)
        return
      }

      // More than one library of this media type: let the user pick which one
      this.$store.commit('libraries/setModalMediaTypeFilter', mediaType)
      this.$store.commit('libraries/setShowModal', true)
    },
    back() {
      window.history.back()
    },
    onCastAvailableUpdate(data) {
      this.isCastAvailable = data && data.value
    }
  },
  async mounted() {
    AbsAudioPlayer.getIsCastAvailable().then((data) => {
      this.isCastAvailable = data && data.value
    })
    this.onCastAvailableUpdateListener = await AbsAudioPlayer.addListener('onCastAvailableUpdate', this.onCastAvailableUpdate)
  },
  beforeDestroy() {
    this.onCastAvailableUpdateListener?.remove()
  }
}
</script>

<style scoped>
.bb-tv-topbar {
  height: 64px;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 32px;
  background: #383838;
  position: relative;
  z-index: 70;
}

.bb-tv-brand {
  width: auto;
  max-width: 620px;
  min-width: 0;
  display: flex;
  align-items: center;
}

.bb-tv-brand-mark {
  display: flex;
  align-items: center;
  height: 36px;
}

.bb-tv-brand-dot {
  display: block;
  width: 36px;
  height: 36px;
  border-radius: 18px;
  background: #1ad691;
  flex-shrink: 0;
}

.bb-tv-brand-mark span:not(.bb-tv-brand-dot) {
  display: block;
  width: 117px;
  margin-left: 10px;
  color: #e6edf3;
  font-size: 20px;
  line-height: 25px;
  font-weight: 700;
}

.bb-tv-eyebrow {
  color: rgba(255, 255, 255, 0.55);
  font-size: 14px;
  line-height: 18px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.bb-tv-title {
  color: #ffffff;
  font-size: 36px;
  line-height: 42px;
  font-weight: 700;
}

.bb-tv-library-switcher {
  position: absolute;
  left: 50%;
  top: 11px;
  transform: translateX(-50%);
  height: 42px;
  display: flex;
  align-items: center;
  white-space: nowrap;
}

.bb-tv-library-chip {
  min-width: 124px;
  padding: 0 18px;
  height: 42px;
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border-radius: 20px;
  border: 2px solid transparent;
  background: #2f3030;
  color: #a0a6ac;
  font-size: 16px;
  line-height: 20px;
  font-weight: 600;
  cursor: pointer;
  outline: none;
}

.bb-tv-library-chip .material-symbols {
  margin-right: 8px;
  font-size: 18px;
  line-height: 1;
}

.bb-tv-library-chip-active {
  height: 42px;
  background: #2f3030;
  border-color: #1ad691;
  color: #1ad691;
}

.bb-tv-library-divider {
  width: 1px;
  height: 32px;
  margin: 0 24px;
  background: rgba(255, 255, 255, 0.18);
}

.bb-tv-section-tab {
  height: 42px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0 20px;
  border-radius: 20px;
  border: 2px solid transparent;
  background: #2f3030;
  color: #a0a6ac;
  font-size: 16px;
  line-height: 20px;
  font-weight: 600;
  cursor: pointer;
  outline: none;
  white-space: nowrap;
}

.bb-tv-section-tab .material-symbols {
  margin-right: 8px;
  font-size: 18px;
  line-height: 1;
}

.bb-tv-section-tab-active,
.bb-tv-section-tab:focus,
.bb-tv-section-tab.webos-focused {
  border-color: #1ad691;
  color: #1ad691;
}

.bb-tv-topbar-actions {
  display: flex;
  align-items: center;
  flex-shrink: 0;
}

.bb-tv-topbar-actions > * + * {
  margin-left: 16px;
}

.bb-tv-library-pill,
.bb-tv-icon-btn,
.bb-tv-back-btn {
  height: 42px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 20px;
  color: #e6edf3;
  background: #2f3030;
  border: 2px solid transparent;
  cursor: pointer;
  outline: none;
}

.bb-tv-library-pill {
  max-width: 300px;
  padding: 0 22px;
  font-size: 18px;
  font-weight: 600;
}

.bb-tv-library-pill > * + * {
  margin-left: 12px;
}

.bb-tv-library-pill span:last-child {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bb-tv-icon-btn {
  width: 50px;
}

.bb-tv-icon-btn .material-symbols {
  font-size: 22px;
  line-height: 1;
}

.bb-tv-icon-btn:disabled {
  opacity: 1;
  cursor: default;
}

.bb-tv-icon-btn-primary {
  width: 54px;
}

.bb-tv-icon-btn-active,
.bb-tv-icon-btn-menu-open {
  color: #111315;
  background: #1ad691;
}

.bb-tv-back-btn {
  padding: 0 18px 0 14px;
  color: #111315;
  background: #1ad691;
  font-size: 13px;
  line-height: 16px;
  font-weight: 700;
  letter-spacing: 1px;
  text-transform: uppercase;
}

.bb-tv-back-btn .material-symbols {
  font-size: 18px;
  margin-right: 8px;
}

.bb-tv-breadcrumb-divider {
  margin-left: 16px;
  color: #a0a6ac;
  font-size: 20px;
  line-height: 25px;
}

.bb-tv-breadcrumb-title {
  min-width: 0;
  margin-left: 16px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #e6edf3;
  font-size: 16px;
  line-height: 20px;
  font-weight: 600;
}

.bb-tv-library-chip:focus,
.bb-tv-library-chip.webos-focused,
.bb-tv-library-pill:focus,
.bb-tv-library-pill.webos-focused,
.bb-tv-icon-btn:focus,
.bb-tv-icon-btn.webos-focused,
.bb-tv-back-btn:focus,
.bb-tv-back-btn.webos-focused {
  border-color: #1ad691;
  box-shadow: 0 0 0 4px rgba(26, 214, 145, 0.24);
}
</style>

<template>
  <tv-modal-shell
    v-if="isTvPlatform"
    v-model="show"
    aria-label="Add to Playlist"
    panel-test-id="add-playlist-modal"
    shell-test-id="add-playlist-modal-shell"
    initial-focus="[data-testid^='add-playlist-row'][aria-selected='true'], [data-testid^='add-playlist-row'], [data-testid='add-playlist-create']"
    :left="600"
    :top="240"
    :width="720"
    :height="600"
  >
    <header class="bb-tv-add-playlist-header" data-testid="add-playlist-header">
      <div class="bb-tv-add-playlist-title">
        <span class="material-symbols">playlist_add</span>
        <h2>{{ $strings.LabelAddToPlaylist }}</h2>
      </div>
      <button type="button" class="bb-tv-add-playlist-close" aria-label="Close" @click="show = false">
        <span class="material-symbols">close</span>
      </button>
    </header>

    <section class="bb-tv-add-playlist-summary" data-testid="add-playlist-summary">
      <div class="bb-tv-add-cover">
        <covers-book-cover v-if="selectedPrimaryItem" :library-item="selectedPrimaryItem" :width="48" />
      </div>
      <div class="bb-tv-add-summary-copy">
        <p class="bb-tv-add-summary-title">{{ selectedItemTitle }}</p>
        <p class="bb-tv-add-summary-subtitle">{{ selectedItemSubtitle }}</p>
      </div>
    </section>

    <section v-if="!showPlaylistNameInput" class="bb-tv-add-playlist-body" data-testid="add-playlist-body">
      <p class="bb-tv-add-playlist-eyebrow">YOUR PLAYLISTS</p>
      <div class="bb-tv-add-playlist-list" role="listbox" aria-label="Your playlists">
        <tv-list-row
          v-for="(playlist, index) in tvPlaylists.slice(0, 4)"
          :key="playlist.id"
          class="bb-tv-add-playlist-row"
          :class="{ 'bb-tv-add-playlist-row-selected': playlist.isItemIncluded }"
          :selected="playlist.isItemIncluded"
          :style="{ top: `${index * 60}px` }"
          role="option"
          :data-testid="`add-playlist-row-${playlist.id}`"
          @click="clickPlaylist(playlist)"
        >
          <span class="bb-tv-add-checkbox" aria-hidden="true">
            <span v-if="playlist.isItemIncluded" class="material-symbols">check</span>
          </span>
          <span class="bb-tv-add-row-name">{{ playlist.name }}</span>
          <span class="bb-tv-add-row-count">{{ playlistItemCount(playlist) }}</span>
        </tv-list-row>

        <button type="button" class="bb-tv-add-create-row" data-testid="add-playlist-create" @click.stop="createPlaylist">
          <span class="material-symbols">add</span>
          <span>{{ $strings.ButtonCreateNewPlaylist }}</span>
        </button>

        <p v-if="!loading && !playlists.length" class="bb-tv-add-empty">{{ $strings.MessageNoUserPlaylists }}</p>
        <p v-if="loading" class="bb-tv-add-empty">{{ $strings.MessageLoading }}</p>
      </div>
    </section>

    <section v-else class="bb-tv-add-create-form" data-testid="add-playlist-create-form">
      <button type="button" class="bb-tv-add-back" data-testid="add-playlist-back" @click.stop="showPlaylistNameInput = false">
        <span class="material-symbols">arrow_back</span>
        <span>{{ $strings.ButtonBack }}</span>
      </button>
      <label class="bb-tv-add-name-label" for="tv-new-playlist-name">{{ $strings.LabelName }}</label>
      <input id="tv-new-playlist-name" v-model="newPlaylistName" class="bb-tv-add-name-input" type="text" autocomplete="off" />
      <button type="button" class="bb-tv-add-create-submit" data-testid="add-playlist-create-submit" :disabled="processing || !newPlaylistName" @click.stop="submitCreatePlaylist">
        {{ $strings.ButtonCreate }}
      </button>
    </section>

    <footer class="bb-tv-add-playlist-footer" data-testid="add-playlist-footer">
      <tv-button variant="secondary" class="bb-tv-add-cancel" data-testid="add-playlist-cancel" @click="show = false">
        {{ $strings.ButtonCancel }}
      </tv-button>
      <tv-button variant="primary" class="bb-tv-add-primary" data-testid="add-playlist-confirm" :disabled="processing" @click="show = false">
        <span class="material-symbols">check</span>
        <span>{{ addPlaylistButtonLabel }}</span>
      </tv-button>
    </footer>
  </tv-modal-shell>

  <modals-fullscreen-modal v-else v-model="show" :processing="processing">
    <div class="flex items-end justify-between h-24 px-4 pb-2">
      <h1 class="text-lg">{{ $strings.LabelAddToPlaylist }}</h1>
      <button class="flex" @click="show = false">
        <span class="material-symbols">close</span>
      </button>
    </div>

    <!-- create new playlist form -->
    <div v-if="showPlaylistNameInput" class="w-full h-full max-h-[calc(100vh-176px)] flex items-center">
      <div class="w-full px-4">
        <div class="flex mb-4 items-center">
          <div class="w-9 h-9 flex items-center justify-center rounded-full cursor-pointer" data-focusable @click.stop="showPlaylistNameInput = false">
            <span class="material-symbols text-3xl">arrow_back</span>
          </div>
          <p class="text-xl pl-2 leading-none">{{ $strings.HeaderNewPlaylist }}</p>
          <div class="flex-grow" />
        </div>

        <ui-text-input-with-label v-model="newPlaylistName" :label="$strings.LabelName" />
        <div class="flex justify-end mt-6">
          <ui-btn color="success" :loading="processing" class="w-full" @click.stop="submitCreatePlaylist">{{ $strings.ButtonCreate }}</ui-btn>
        </div>
      </div>
    </div>

    <!-- playlists list -->
    <div v-if="!showPlaylistNameInput" class="w-full overflow-y-auto overflow-x-hidden h-full max-h-[calc(100vh-176px)]">
      <div class="w-full h-full" v-show="!showPlaylistNameInput">
        <template v-for="playlist in sortedPlaylists">
          <modals-playlists-playlist-row :key="playlist.id" :in-playlist="playlist.isItemIncluded" :playlist="playlist" @click="clickPlaylist" @close="show = false" />
        </template>
        <div v-if="!playlists.length" class="flex h-full items-center justify-center">
          <p class="text-xl">{{ loading ? $strings.MessageLoading : $strings.MessageNoUserPlaylists }}</p>
        </div>
      </div>
    </div>

    <!-- create playlist btn -->
    <div v-if="!showPlaylistNameInput" class="flex items-start justify-between h-20 pt-2 absolute bottom-0 left-0 w-full">
      <ui-btn :loading="processing" color="success" class="w-full h-14 flex items-center justify-center" @click.stop="createPlaylist">
        <p class="text-base">{{ $strings.ButtonCreateNewPlaylist }}</p>
      </ui-btn>
    </div>
  </modals-fullscreen-modal>
</template>

<script>
export default {
  props: {
    libraryItemId: String
  },
  data() {
    return {
      showPlaylistNameInput: false,
      newPlaylistName: '',
      playlists: [],
      processing: false,
      loading: false
    }
  },
  watch: {
    show(newVal) {
      if (newVal) {
        this.setListeners()
        this.showPlaylistNameInput = false
        this.newPlaylistName = ''
        this.loadPlaylists()
      } else {
        this.unsetListeners()
      }
    },
    playlists() {
      this.focusPreferredPlaylistAction()
    },
    showPlaylistNameInput(newVal) {
      if (!newVal) this.focusPreferredPlaylistAction()
    }
  },
  computed: {
    show: {
      get() {
        return this.$store.state.globals.showPlaylistsAddCreateModal
      },
      set(val) {
        this.$store.commit('globals/setShowPlaylistsAddCreateModal', val)
      }
    },
    currentLibraryId() {
      return this.$store.state.libraries.currentLibraryId
    },
    isTvPlatform() {
      if (['webos', 'tizen'].includes(this.$platform)) return true
      if (typeof document === 'undefined') return false
      return ['webos', 'tizen'].includes(document.documentElement.dataset.platform)
    },
    selectedPlaylistItems() {
      return this.$store.state.globals.selectedPlaylistItems || []
    },
    selectedPrimaryEntry() {
      return this.selectedPlaylistItems[0] || {}
    },
    selectedPrimaryItem() {
      return this.selectedPrimaryEntry.libraryItem || null
    },
    selectedPrimaryEpisode() {
      return this.selectedPrimaryEntry.episode || null
    },
    selectedItemTitle() {
      if (this.selectedPlaylistItems.length > 1) return `${this.selectedPlaylistItems.length} selected items`
      if (this.selectedPrimaryEpisode) return this.selectedPrimaryEpisode.title
      return this.selectedPrimaryItem?.media?.metadata?.title || this.$strings.LabelItem || 'Item'
    },
    selectedItemSubtitle() {
      if (this.selectedPlaylistItems.length > 1) return this.currentLibraryId || ''
      const media = this.selectedPrimaryItem?.media || {}
      const metadata = media.metadata || {}
      const author = metadata.authorName || metadata.author || metadata.authors?.map((item) => item.name).join(', ') || ''
      const duration = this.selectedPrimaryEpisode?.duration || media.duration
      const durationLabel = duration ? this.$elapsedPretty(duration) : ''
      return [author, durationLabel].filter(Boolean).join(' · ')
    },
    selectedPlaylistCount() {
      return this.tvPlaylists.filter((playlist) => playlist.isItemIncluded).length
    },
    addPlaylistButtonLabel() {
      const count = this.selectedPlaylistCount
      if (!count) return this.$strings.LabelAddToPlaylist
      return `ADD TO ${count} PLAYLIST${count === 1 ? '' : 'S'}`
    },
    sortedPlaylists() {
      return [...this.tvPlaylists].sort((a, b) => {
        if (a.isItemIncluded === b.isItemIncluded) return 0
        return a.isItemIncluded ? -1 : 1
      })
    },
    tvPlaylists() {
      return this.playlists.map((playlist) => {
        const includesItem = !this.selectedPlaylistItems.some((item) => !this.checkIsItemInPlaylist(playlist, item))

        return {
          isItemIncluded: includesItem,
          ...playlist
        }
      })
    }
  },
  methods: {
    checkIsItemInPlaylist(playlist, item) {
      if (item.episode) {
        return playlist.items.some((i) => i.libraryItemId === item.libraryItem.id && i.episodeId === item.episode.id)
      }
      return playlist.items.some((i) => i.libraryItemId === item.libraryItem.id)
    },
    playlistItemCount(playlist) {
      const count = playlist.items?.length || 0
      return `${count} item${count === 1 ? '' : 's'}`
    },
    focusPreferredPlaylistAction(attempt = 0) {
      if (!this.isTvPlatform || !this.show || this.showPlaylistNameInput) return
      this.$nextTick(() => {
        const root = this.$el?.querySelector ? this.$el : document.querySelector('[data-testid="add-playlist-modal-shell"]')
        const preferred = root?.querySelector?.("[data-testid^='add-playlist-row'][aria-selected='true']")
        const firstRow = root?.querySelector?.("[data-testid^='add-playlist-row']")
        const createAction = root?.querySelector?.("[data-testid='add-playlist-create']")
        const target = preferred || firstRow || (!this.loading || attempt >= 8 ? createAction : null)

        if (!target) {
          if (attempt < 8) setTimeout(() => this.focusPreferredPlaylistAction(attempt + 1), 24)
          return
        }

        const tvRemote = this.$tvRemote || window.$nuxt?.$tvRemote
        if (tvRemote) tvRemote.setFocus(target)
        else target.focus()
      })
    },
    loadPlaylists() {
      this.loading = true
      this.$nativeHttp
        .get(`/api/libraries/${this.currentLibraryId}/playlists`)
        .then((data) => {
          this.playlists = data.results || []
        })
        .catch((error) => {
          console.error('Failed', error)
          this.$toast.error('Failed to load playlists')
        })
        .finally(() => {
          this.loading = false
        })
    },
    async clickPlaylist(playlist) {
      await this.$hapticsImpact()
      if (playlist.isItemIncluded) {
        this.removeFromPlaylist(playlist)
      } else {
        this.addToPlaylist(playlist)
      }
    },
    removeFromPlaylist(playlist) {
      if (!this.selectedPlaylistItems.length) return
      this.processing = true

      const itemObjects = this.selectedPlaylistItems.map((pi) => ({ libraryItemId: pi.libraryItem.id, episodeId: pi.episode ? pi.episode.id : null }))
      this.$nativeHttp
        .post(`/api/playlists/${playlist.id}/batch/remove`, { items: itemObjects })
        .then((updatedPlaylist) => {
          console.log(`Items removed from playlist`, updatedPlaylist)
        })
        .catch((error) => {
          console.error('Failed to remove items from playlist', error)
          this.$toast.error('Failed to remove playlist item(s)')
        })
        .finally(() => {
          this.processing = false
        })
    },
    addToPlaylist(playlist) {
      if (!this.selectedPlaylistItems.length) return
      this.processing = true

      const itemObjects = this.selectedPlaylistItems.map((pi) => ({ libraryItemId: pi.libraryItem.id, episodeId: pi.episode ? pi.episode.id : null }))
      this.$nativeHttp
        .post(`/api/playlists/${playlist.id}/batch/add`, { items: itemObjects })
        .then((updatedPlaylist) => {
          console.log(`Items added to playlist`, updatedPlaylist)
        })
        .catch((error) => {
          console.error('Failed to add items to playlist', error)
          this.$toast.error('Failed to add items to playlist')
        })
        .finally(() => {
          this.processing = false
        })
    },
    createPlaylist() {
      this.newPlaylistName = ''
      this.showPlaylistNameInput = true
    },
    async submitCreatePlaylist() {
      await this.$hapticsImpact()
      if (!this.newPlaylistName || !this.selectedPlaylistItems.length) {
        return
      }
      this.processing = true

      const itemObjects = this.selectedPlaylistItems.map((pi) => ({ libraryItemId: pi.libraryItem.id, episodeId: pi.episode ? pi.episode.id : null }))
      const newPlaylist = {
        items: itemObjects,
        libraryId: this.currentLibraryId,
        name: this.newPlaylistName
      }

      this.$nativeHttp
        .post('/api/playlists', newPlaylist)
        .then((data) => {
          console.log('New playlist created', data)
          this.newPlaylistName = ''
          this.showPlaylistNameInput = false
        })
        .catch((error) => {
          console.error('Failed to create playlist', error)
          this.$toast.error(this.$strings.ToastPlaylistCreateFailed)
        })
        .finally(() => {
          this.processing = false
        })
    },
    playlistAdded(playlist) {
      if (!this.playlists.some((p) => p.id === playlist.id)) {
        this.playlists.push(playlist)
      }
    },
    playlistUpdated(playlist) {
      const index = this.playlists.findIndex((p) => p.id === playlist.id)
      if (index >= 0) {
        this.playlists.splice(index, 1, playlist)
      } else {
        this.playlists.push(playlist)
      }
    },
    playlistRemoved(playlist) {
      this.playlists = this.playlists.filter((p) => p.id !== playlist.id)
    },
    setListeners() {
      this.$socket.$on('playlist_added', this.playlistAdded)
      this.$socket.$on('playlist_updated', this.playlistUpdated)
      this.$socket.$on('playlist_removed', this.playlistRemoved)
    },
    unsetListeners() {
      this.$socket.$off('playlist_added', this.playlistAdded)
      this.$socket.$off('playlist_updated', this.playlistUpdated)
      this.$socket.$off('playlist_removed', this.playlistRemoved)
    }
  },
  mounted() {}
}
</script>

<style>
.bb-tv-add-playlist-header {
  position: absolute;
  top: 0;
  left: 0;
  width: 720px;
  height: 70px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.bb-tv-add-playlist-title {
  position: absolute;
  top: 20.5px;
  left: 32px;
  width: 176px;
  height: 29px;
  display: flex;
  align-items: center;
  gap: 12px;
}

.bb-tv-add-playlist-title .material-symbols {
  color: #1ad691;
  font-size: 23px;
  line-height: 1;
}

.bb-tv-add-playlist-title h2 {
  color: #f3f4f4;
  font-size: 22px;
  line-height: 29px;
  font-weight: 700;
  margin: 0;
  white-space: nowrap;
}

.bb-tv-add-playlist-close {
  position: absolute;
  top: 14px;
  left: 666px;
  width: 38px;
  height: 42px;
  border: 0;
  border-radius: 21px;
  background: rgba(255, 255, 255, 0.06);
  color: rgba(255, 255, 255, 0.78);
  display: flex;
  align-items: center;
  justify-content: center;
}

.bb-tv-add-playlist-close .material-symbols {
  font-size: 23px;
}

html[data-platform='webos'] .bb-tv-add-playlist-row:focus,
html[data-platform='webos'] .bb-tv-add-playlist-row.webos-focused,
html[data-platform='webos'] .bb-tv-add-create-row:focus,
html[data-platform='webos'] .bb-tv-add-create-row.webos-focused,
html[data-platform='webos'] .bb-tv-add-cancel:focus,
html[data-platform='webos'] .bb-tv-add-cancel.webos-focused,
html[data-platform='webos'] .bb-tv-add-primary:focus,
html[data-platform='webos'] .bb-tv-add-primary.webos-focused,
html[data-platform='webos'] .bb-tv-add-playlist-close:focus,
html[data-platform='webos'] .bb-tv-add-playlist-close.webos-focused,
html[data-platform='tizen'] .bb-tv-add-playlist-row:focus,
html[data-platform='tizen'] .bb-tv-add-playlist-row.webos-focused,
html[data-platform='tizen'] .bb-tv-add-create-row:focus,
html[data-platform='tizen'] .bb-tv-add-create-row.webos-focused,
html[data-platform='tizen'] .bb-tv-add-cancel:focus,
html[data-platform='tizen'] .bb-tv-add-cancel.webos-focused,
html[data-platform='tizen'] .bb-tv-add-primary:focus,
html[data-platform='tizen'] .bb-tv-add-primary.webos-focused,
html[data-platform='tizen'] .bb-tv-add-playlist-close:focus,
html[data-platform='tizen'] .bb-tv-add-playlist-close.webos-focused {
  transform: none !important;
}

.bb-tv-add-playlist-summary {
  position: absolute;
  top: 70px;
  left: 0;
  width: 720px;
  height: 80px;
  background: rgba(255, 255, 255, 0.045);
}

.bb-tv-add-cover {
  position: absolute;
  top: 16px;
  left: 32px;
  width: 48px;
  height: 48px;
  overflow: hidden;
  border-radius: 3px;
  background: linear-gradient(135deg, #24384f, #0d1220);
}

.bb-tv-add-cover .relative {
  width: 48px !important;
  height: 48px !important;
}

.bb-tv-add-summary-copy {
  position: absolute;
  top: 22px;
  left: 96px;
  width: 592px;
  height: 36px;
}

.bb-tv-add-summary-title {
  margin: 0;
  color: #f2f4f4;
  font-size: 14px;
  line-height: 18px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bb-tv-add-summary-subtitle {
  margin: 2px 0 0;
  color: rgba(255, 255, 255, 0.62);
  font-size: 12px;
  line-height: 16px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bb-tv-add-playlist-body,
.bb-tv-add-create-form {
  position: absolute;
  top: 150px;
  left: 0;
  width: 720px;
  height: 350px;
}

.bb-tv-add-playlist-eyebrow {
  position: absolute;
  top: 16px;
  left: 24px;
  width: 114px;
  height: 15px;
  margin: 0;
  color: rgba(255, 255, 255, 0.62);
  font-size: 11px;
  line-height: 15px;
  font-weight: 800;
  letter-spacing: 4px;
}

.bb-tv-add-playlist-list {
  position: absolute;
  top: 35px;
  left: 24px;
  width: 672px;
  height: 310px;
}

.bb-tv-add-playlist-row {
  position: absolute;
  left: 0;
  width: 672px;
  height: 56px;
  margin: 0;
  padding: 0;
  border: 2px solid transparent;
  border-radius: 6px;
  background: transparent;
  color: #f3f4f4;
  text-align: left;
  outline: none;
}

.bb-tv-add-playlist-row-selected,
.bb-tv-add-playlist-row:focus,
.bb-tv-add-playlist-row.webos-focused {
  border-color: #1ad691;
}

.bb-tv-add-checkbox {
  position: absolute;
  top: 16px;
  left: 16px;
  width: 24px;
  height: 24px;
  border: 2px solid #59666a;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.bb-tv-add-playlist-row-selected .bb-tv-add-checkbox {
  border-color: #1ad691;
  background: #1ad691;
  color: #081512;
}

.bb-tv-add-checkbox .material-symbols {
  font-size: 18px;
  line-height: 1;
  font-weight: 700;
}

.bb-tv-add-row-name {
  position: absolute;
  top: 18px;
  left: 50px;
  right: 120px;
  color: #f4f5f5;
  font-size: 14px;
  line-height: 18px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bb-tv-add-row-count {
  position: absolute;
  top: 19px;
  right: 16px;
  color: rgba(255, 255, 255, 0.62);
  font-size: 12px;
  line-height: 16px;
}

.bb-tv-add-create-row {
  position: absolute;
  top: 240px;
  left: 0;
  width: 672px;
  height: 50px;
  margin: 0;
  border: 1px dashed #59666a;
  border-radius: 4px;
  background: transparent;
  color: #f4f5f5;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  font-size: 12px;
  line-height: 16px;
  font-weight: 800;
  letter-spacing: 1.6px;
  text-transform: uppercase;
  outline: none;
}

.bb-tv-add-create-row .material-symbols {
  color: #1ad691;
  font-size: 17px;
}

.bb-tv-add-create-row:focus,
.bb-tv-add-create-row.webos-focused {
  border-color: #1ad691;
  box-shadow: 0 0 0 3px rgba(26, 214, 145, 0.18);
}

.bb-tv-add-empty {
  position: absolute;
  top: 88px;
  left: 0;
  width: 672px;
  margin: 0;
  color: rgba(255, 255, 255, 0.62);
  text-align: center;
  font-size: 16px;
  line-height: 22px;
}

.bb-tv-add-playlist-footer {
  position: absolute;
  top: 500px;
  left: 0;
  width: 720px;
  height: 70px;
  background: rgba(255, 255, 255, 0.045);
  border-top: 1px solid rgba(255, 255, 255, 0.06);
}

.bb-tv-add-cancel,
.bb-tv-add-primary,
.bb-tv-add-back,
.bb-tv-add-create-submit {
  border-radius: 6px;
  font-size: 12px;
  line-height: 16px;
  font-weight: 800;
  letter-spacing: 1.6px;
  text-transform: uppercase;
  outline: none;
}

.bb-tv-add-cancel {
  position: absolute;
  top: 13px;
  left: 360px;
  width: 102px;
  height: 42px;
  border: 1px solid #59666a;
  background: transparent;
  color: #f2f4f4;
}

.bb-tv-add-primary {
  position: absolute;
  top: 11px;
  left: 474px;
  width: 214px;
  height: 46px;
  border: 0;
  background: #22d992;
  color: #06130f;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.bb-tv-add-primary .material-symbols {
  font-size: 16px;
  font-weight: 800;
}

.bb-tv-add-cancel:focus,
.bb-tv-add-cancel.webos-focused,
.bb-tv-add-primary:focus,
.bb-tv-add-primary.webos-focused,
.bb-tv-add-back:focus,
.bb-tv-add-back.webos-focused,
.bb-tv-add-create-submit:focus,
.bb-tv-add-create-submit.webos-focused {
  box-shadow: 0 0 0 3px rgba(26, 214, 145, 0.22);
}

.bb-tv-add-create-form {
  padding: 32px;
}

.bb-tv-add-back {
  width: 148px;
  height: 42px;
  border: 1px solid #59666a;
  background: transparent;
  color: #f2f4f4;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.bb-tv-add-name-label {
  display: block;
  margin-top: 34px;
  color: rgba(255, 255, 255, 0.62);
  font-size: 11px;
  line-height: 15px;
  font-weight: 800;
  letter-spacing: 4px;
  text-transform: uppercase;
}

.bb-tv-add-name-input {
  width: 100%;
  height: 48px;
  margin-top: 10px;
  border: 2px solid #59666a;
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.18);
  color: #ffffff;
  padding: 0 14px;
  font-size: 18px;
  outline: none;
}

.bb-tv-add-name-input:focus {
  border-color: #1ad691;
}

.bb-tv-add-create-submit {
  width: 190px;
  height: 46px;
  margin-top: 24px;
  border: 0;
  background: #22d992;
  color: #06130f;
}
</style>

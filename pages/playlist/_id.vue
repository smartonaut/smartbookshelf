<template>
  <div class="w-full h-full bb-tv-playlist-detail">
    <div class="bb-tv-playlist-detail-header">
      <h1 data-testid="playlist-detail-title">{{ playlistName }}</h1>
      <p data-testid="playlist-detail-meta">{{ playlistMeta }}</p>
    </div>

    <section class="bb-tv-playlist-detail-list" data-testid="playlist-detail-list" aria-label="Playlist items">
      <tv-list-row
        v-for="(item, index) in playlistItems"
        :key="item.id || `${item.libraryItemId}-${item.episodeId || 'book'}`"
        class="bb-tv-playlist-detail-row"
        :class="{ 'bb-tv-playlist-detail-row-active': isActivePlaylistItem(item) }"
        :data-testid="`playlist-detail-row-${index + 1}`"
        :data-tv-initial-focus="isActivePlaylistItem(item) ? 'true' : undefined"
        :selected="isActivePlaylistItem(item)"
        @click="openPlaylistItem(item)"
      >
        <span class="bb-tv-playlist-detail-rank" :data-testid="`playlist-detail-rank-${index + 1}`">{{ index + 1 }}</span>
        <span class="material-symbols bb-tv-playlist-detail-play" aria-hidden="true">play_arrow</span>
        <span class="bb-tv-playlist-detail-title" :data-testid="`playlist-detail-row-title-${index + 1}`">{{ itemTitle(item) }}</span>
        <span class="bb-tv-playlist-detail-author" :data-testid="`playlist-detail-row-author-${index + 1}`">{{ itemAuthor(item) }}</span>
        <span class="bb-tv-playlist-detail-spacer" aria-hidden="true" />
        <span class="bb-tv-playlist-detail-duration" :data-testid="`playlist-detail-row-duration-${index + 1}`">{{ itemDuration(item) }}</span>
      </tv-list-row>
    </section>

    <modals-item-more-menu-modal v-model="showMoreMenu" :library-item="selectedLibraryItem" :episode="selectedEpisode" :playlist="playlist" hide-rss-feed-option :processing.sync="processing" />
    <div v-show="processing" class="fixed top-0 left-0 w-screen h-screen flex items-center justify-center bg-black/50 z-50">
      <ui-loading-indicator />
    </div>
  </div>
</template>

<script>
export default {
  async asyncData({ store, params, app, redirect, route }) {
    if (!store.state.user.user) {
      return redirect(`/connect?redirect=${route.path}`)
    }

    const playlist = await app.$nativeHttp.get(`/api/playlists/${params.id}`).catch((error) => {
      console.error('Failed', error)
      return false
    })

    if (!playlist) {
      return redirect('/bookshelf/playlists')
    }

    // Lookup matching local items & episodes and attach to playlist items
    if (playlist.items.length) {
      const localLibraryItems = (await app.$db.getLocalLibraryItems(playlist.items[0].libraryItem.mediaType)) || []
      if (localLibraryItems.length) {
        playlist.items.forEach((playlistItem) => {
          const matchingLocalLibraryItem = localLibraryItems.find((lli) => lli.libraryItemId === playlistItem.libraryItemId)
          if (!matchingLocalLibraryItem) return
          if (playlistItem.episode) {
            const matchingLocalEpisode = matchingLocalLibraryItem.media.episodes?.find((lep) => lep.serverEpisodeId === playlistItem.episodeId)
            if (matchingLocalEpisode) {
              playlistItem.localLibraryItem = matchingLocalLibraryItem
              playlistItem.localEpisode = matchingLocalEpisode
            }
          } else {
            playlistItem.localLibraryItem = matchingLocalLibraryItem
          }
        })
      }
    }

    return {
      playlist
    }
  },
  data() {
    return {
      showMoreMenu: false,
      processing: false,
      selectedLibraryItem: null,
      selectedEpisode: null,
      mediaIdStartingPlayback: null
    }
  },
  computed: {
    bookCoverAspectRatio() {
      return this.$store.getters['libraries/getBookCoverAspectRatio']
    },
    playlistItems() {
      return this.playlist.items || []
    },
    playlistName() {
      return this.playlist.name || ''
    },
    playlistMeta() {
      if (this.playlist.metaLabel) return this.playlist.metaLabel
      const count = this.playlistItems.length
      const noun = count === 1 ? 'item' : 'items'
      return `${this.$formatNumber(count)} ${noun}`
    },
    description() {
      return this.playlist.description || ''
    },
    playableItems() {
      return this.playlistItems.filter((item) => {
        const libraryItem = item.libraryItem
        if (libraryItem.isMissing || libraryItem.isInvalid) return false
        if (item.episode) return item.episode.audioFile
        return libraryItem.media.tracks.length
      })
    },
    playerIsPlaying() {
      return this.$store.state.playerIsPlaying && this.isOpenInPlayer
    },
    isOpenInPlayer() {
      return !!this.playableItems.find((i) => {
        if (i.localLibraryItem && this.$store.getters['getIsMediaStreaming'](i.localLibraryItem.id, i.localEpisode?.id)) return true
        return this.$store.getters['getIsMediaStreaming'](i.libraryItemId, i.episodeId)
      })
    },
    showPlayButton() {
      return this.playableItems.length
    },
    playerIsStartingPlayback() {
      // Play has been pressed and waiting for native play response
      return this.$store.state.playerIsStartingPlayback
    },
    playerIsStartingForThisMedia() {
      if (!this.mediaIdStartingPlayback) return false
      const mediaId = this.$store.state.playerStartingPlaybackMediaId
      return mediaId === this.mediaIdStartingPlayback
    }
  },
  methods: {
    showMore(playlistItem) {
      this.selectedLibraryItem = playlistItem.libraryItem
      this.selectedEpisode = playlistItem.episode
      this.showMoreMenu = true
    },
    async playClick() {
      if (this.playerIsStartingPlayback) return
      await this.$hapticsImpact()

      if (this.playerIsPlaying) {
        this.$eventBus.$emit('pause-item')
      } else {
        this.playNextItem()
      }
    },
    playNextItem() {
      const nextItem = this.playableItems.find((i) => {
        const prog = this.$store.getters['user/getUserMediaProgress'](i.libraryItemId, i.episodeId)
        return !prog?.isFinished
      })
      if (nextItem) {
        this.mediaIdStartingPlayback = nextItem.episodeId || nextItem.libraryItemId
        this.$store.commit('setPlayerIsStartingPlayback', this.mediaIdStartingPlayback)
        if (nextItem.localLibraryItem) {
          this.$eventBus.$emit('play-item', { libraryItemId: nextItem.localLibraryItem.id, episodeId: nextItem.localEpisode?.id, serverLibraryItemId: nextItem.libraryItemId, serverEpisodeId: nextItem.episodeId })
        } else {
          this.$eventBus.$emit('play-item', { libraryItemId: nextItem.libraryItemId, episodeId: nextItem.episodeId })
        }
      }
    },
    playlistUpdated(playlist) {
      if (this.playlist.id !== playlist.id) return
      this.playlist = playlist
    },
    playlistRemoved(playlist) {
      if (this.playlist.id === playlist.id) {
        this.$router.replace('/bookshelf/playlists')
      }
    },
    itemTitle(item) {
      if (item.title) return item.title
      if (item.episode) return item.episode.title
      return item.libraryItem?.media?.metadata?.title || ''
    },
    itemAuthor(item) {
      if (item.author) return item.author
      return item.libraryItem?.media?.metadata?.authorName || item.libraryItem?.media?.metadata?.author || item.libraryItem?.media?.metadata?.authors?.[0]?.name || ''
    },
    itemDuration(item) {
      if (item.durationLabel) return item.durationLabel
      const duration = item.episode?.duration || item.libraryItem?.media?.duration || 0
      return duration ? this.$elapsedPretty(duration) : ''
    },
    isActivePlaylistItem(item) {
      return item.isActive || item.id === this.playlist.activePlaylistItemId
    },
    openPlaylistItem(item) {
      if (!item?.libraryItemId) return
      const episodePath = item.episodeId ? `/${item.episodeId}` : ''
      this.$router.push(`/item/${item.libraryItemId}${episodePath}`)
    },
    focusInitialRow() {
      this.$nextTick(() => {
        const activeIndex = this.playlistItems.findIndex((item) => this.isActivePlaylistItem(item))
        const targetIndex = activeIndex >= 0 ? activeIndex : 0
        const target = document.querySelector(`[data-testid="playlist-detail-row-${targetIndex + 1}"]`)
        if (!target) return
        const tvRemote = this.$tvRemote || window.$nuxt?.$tvRemote
        if (tvRemote) tvRemote.setFocus(target)
        else target.focus()
      })
    }
  },
  mounted() {
    this.$socket.$on('playlist_updated', this.playlistUpdated)
    this.$socket.$on('playlist_removed', this.playlistRemoved)
    this.focusInitialRow()
  },
  beforeDestroy() {
    this.$socket.$off('playlist_updated', this.playlistUpdated)
    this.$socket.$off('playlist_removed', this.playlistRemoved)
  }
}
</script>

<style>
html[data-platform='webos'] .bb-tv-playlist-detail,
html[data-platform='tizen'] .bb-tv-playlist-detail {
  box-sizing: border-box;
  overflow-y: auto;
  overflow-x: hidden;
  width: 100%;
  height: 100%;
  padding: 32px 48px 0;
  background: #232323;
  color: #e6edf3;
}

html[data-platform='webos'] .bb-tv-playlist-detail-header,
html[data-platform='tizen'] .bb-tv-playlist-detail-header {
  width: 1824px;
}

html[data-platform='webos'] .bb-tv-playlist-detail-header h1,
html[data-platform='tizen'] .bb-tv-playlist-detail-header h1 {
  width: max-content;
  min-width: 209px;
  height: 40px;
  margin: 0;
  color: #e6edf3;
  font-size: 32px;
  font-weight: 700;
  letter-spacing: 0;
  line-height: 40px;
}

html[data-platform='webos'] .bb-tv-playlist-detail-header p,
html[data-platform='tizen'] .bb-tv-playlist-detail-header p {
  width: max-content;
  min-width: 288px;
  height: 20px;
  margin: 8px 0 0;
  color: #a0a6ac;
  font-size: 16px;
  font-weight: 400;
  letter-spacing: 0;
  line-height: 20px;
}

html[data-platform='webos'] .bb-tv-playlist-detail-list,
html[data-platform='tizen'] .bb-tv-playlist-detail-list {
  display: flex;
  width: 1824px;
  margin-top: 36px;
  flex-direction: column;
  gap: 4px;
}

html[data-platform='webos'] .bb-tv-playlist-detail-row.bb-tv-list-row:not(.bb-tv-add-playlist-row),
html[data-platform='tizen'] .bb-tv-playlist-detail-row.bb-tv-list-row:not(.bb-tv-add-playlist-row) {
  box-sizing: border-box;
  display: flex;
  width: 1824px;
  height: 60px;
  min-height: 60px;
  align-items: center;
  padding: 0 20px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: #e6edf3;
  transform: none !important;
}

html[data-platform='webos'] .bb-tv-playlist-detail-row.bb-tv-list-row:focus,
html[data-platform='webos'] .bb-tv-playlist-detail-row.bb-tv-list-row.webos-focused,
html[data-platform='webos'] .bb-tv-playlist-detail-row-active.bb-tv-list-row,
html[data-platform='tizen'] .bb-tv-playlist-detail-row.bb-tv-list-row:focus,
html[data-platform='tizen'] .bb-tv-playlist-detail-row.bb-tv-list-row.webos-focused,
html[data-platform='tizen'] .bb-tv-playlist-detail-row-active.bb-tv-list-row {
  background: #2f3030;
  box-shadow: none;
}

html[data-platform='webos'] .bb-tv-playlist-detail-rank,
html[data-platform='tizen'] .bb-tv-playlist-detail-rank {
  width: 30px;
  height: 24px;
  flex: 0 0 30px;
  margin-right: 24px;
  color: #a0a6ac;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 0;
  line-height: 23px;
}

html[data-platform='webos'] .bb-tv-playlist-detail-play,
html[data-platform='tizen'] .bb-tv-playlist-detail-play {
  width: 18px;
  height: 22px;
  flex: 0 0 18px;
  margin-right: 24px;
  color: transparent;
  font-size: 18px;
  line-height: 22px;
}

html[data-platform='webos'] .bb-tv-playlist-detail-title,
html[data-platform='tizen'] .bb-tv-playlist-detail-title {
  overflow: hidden;
  width: 440px;
  height: 22px;
  flex: 0 0 440px;
  margin-right: 24px;
  color: #e6edf3;
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 0;
  line-height: 20px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

html[data-platform='webos'] .bb-tv-playlist-detail-author,
html[data-platform='tizen'] .bb-tv-playlist-detail-author {
  overflow: hidden;
  width: 380px;
  height: 20px;
  flex: 0 0 380px;
  margin-right: 24px;
  color: #a0a6ac;
  font-size: 14px;
  font-weight: 400;
  letter-spacing: 0;
  line-height: 18px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

html[data-platform='webos'] .bb-tv-playlist-detail-spacer,
html[data-platform='tizen'] .bb-tv-playlist-detail-spacer {
  height: 60px;
  flex: 1 1 auto;
  margin-right: 24px;
}

html[data-platform='webos'] .bb-tv-playlist-detail-duration,
html[data-platform='tizen'] .bb-tv-playlist-detail-duration {
  width: 54px;
  height: 19px;
  flex: 0 0 54px;
  color: #a0a6ac;
  font-size: 15px;
  font-weight: 400;
  letter-spacing: 0;
  line-height: 19px;
  white-space: nowrap;
}

html[data-platform='webos'] .bb-tv-playlist-detail-row.bb-tv-list-row:focus .bb-tv-playlist-detail-rank,
html[data-platform='webos'] .bb-tv-playlist-detail-row.bb-tv-list-row.webos-focused .bb-tv-playlist-detail-rank,
html[data-platform='webos'] .bb-tv-playlist-detail-row-active .bb-tv-playlist-detail-rank,
html[data-platform='webos'] .bb-tv-playlist-detail-row.bb-tv-list-row:focus .bb-tv-playlist-detail-play,
html[data-platform='webos'] .bb-tv-playlist-detail-row.bb-tv-list-row.webos-focused .bb-tv-playlist-detail-play,
html[data-platform='webos'] .bb-tv-playlist-detail-row-active .bb-tv-playlist-detail-play,
html[data-platform='webos'] .bb-tv-playlist-detail-row.bb-tv-list-row:focus .bb-tv-playlist-detail-title,
html[data-platform='webos'] .bb-tv-playlist-detail-row.bb-tv-list-row.webos-focused .bb-tv-playlist-detail-title,
html[data-platform='webos'] .bb-tv-playlist-detail-row-active .bb-tv-playlist-detail-title,
html[data-platform='tizen'] .bb-tv-playlist-detail-row.bb-tv-list-row:focus .bb-tv-playlist-detail-rank,
html[data-platform='tizen'] .bb-tv-playlist-detail-row.bb-tv-list-row.webos-focused .bb-tv-playlist-detail-rank,
html[data-platform='tizen'] .bb-tv-playlist-detail-row-active .bb-tv-playlist-detail-rank,
html[data-platform='tizen'] .bb-tv-playlist-detail-row.bb-tv-list-row:focus .bb-tv-playlist-detail-play,
html[data-platform='tizen'] .bb-tv-playlist-detail-row.bb-tv-list-row.webos-focused .bb-tv-playlist-detail-play,
html[data-platform='tizen'] .bb-tv-playlist-detail-row-active .bb-tv-playlist-detail-play,
html[data-platform='tizen'] .bb-tv-playlist-detail-row.bb-tv-list-row:focus .bb-tv-playlist-detail-title,
html[data-platform='tizen'] .bb-tv-playlist-detail-row.bb-tv-list-row.webos-focused .bb-tv-playlist-detail-title,
html[data-platform='tizen'] .bb-tv-playlist-detail-row-active .bb-tv-playlist-detail-title {
  color: #1ad691;
}
</style>

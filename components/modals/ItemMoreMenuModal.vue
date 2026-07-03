<template>
  <div>
    <tv-modal-shell
      v-if="isTvPlatform"
      v-model="show"
      aria-label="Item options"
      shell-test-id="item-more-menu-shell"
      panel-test-id="item-more-menu-modal"
      initial-focus="[data-testid^='item-more-option-']"
      :left="600"
      :top="240"
      :width="720"
      :height="600"
    >
      <header class="bb-tv-item-more-header" data-testid="item-more-header">
        <div class="bb-tv-item-more-title">
          <span class="material-symbols" aria-hidden="true">more_vert</span>
          <h2>{{ itemTitle }}</h2>
        </div>
        <button type="button" class="bb-tv-item-more-close" data-testid="item-more-close" aria-label="Close item options" @click="show = false">
          <span class="material-symbols">close</span>
        </button>
      </header>

      <section class="bb-tv-item-more-summary" data-testid="item-more-summary">
        <div class="bb-tv-item-more-cover">
          <covers-book-cover v-if="libraryItem" :library-item="libraryItem" :width="52" />
        </div>
        <div class="bb-tv-item-more-copy">
          <p class="bb-tv-item-more-copy-title">{{ itemTitle }}</p>
          <p class="bb-tv-item-more-copy-subtitle">{{ itemSubtitle }}</p>
        </div>
      </section>

      <section class="bb-tv-item-more-list" role="listbox" aria-label="Item options" data-testid="item-more-list">
        <tv-list-row
          v-for="item in moreMenuItems"
          :key="item.value"
          class="bb-tv-item-more-row"
          role="option"
          :data-testid="`item-more-option-${item.value}`"
          @click="moreMenuAction(item.value)"
        >
          <span v-if="item.icon" class="material-symbols bb-tv-item-more-icon" aria-hidden="true">{{ item.icon }}</span>
          <span class="bb-tv-item-more-label">{{ item.text }}</span>
        </tv-list-row>
      </section>

      <footer class="bb-tv-item-more-footer" data-testid="item-more-footer">
        <tv-button variant="secondary" data-testid="item-more-cancel" @click="show = false">
          {{ $strings.ButtonCancel }}
        </tv-button>
      </footer>
    </tv-modal-shell>

    <modals-dialog v-else v-model="show" :items="moreMenuItems" @action="moreMenuAction" />
    <modals-item-details-modal v-model="showDetailsModal" :library-item="libraryItem" />
    <modals-dialog v-model="showSendEbookDevicesModal" :title="$strings.LabelSelectADevice" :items="ereaderDeviceItems" @action="sendEbookToDeviceAction" />
  </div>
</template>

<script>
import { Dialog } from '@capacitor/dialog'
import { AbsFileSystem } from '@/plugins/webos'

export default {
  props: {
    value: Boolean,
    processing: Boolean,
    libraryItem: {
      type: Object,
      default: () => {}
    },
    episode: {
      type: Object,
      default: () => {}
    },
    rssFeed: {
      type: Object,
      default: () => null
    },
    playlist: {
      type: Object,
      default: () => null
    },
    hideRssFeedOption: Boolean
  },
  data() {
    return {
      showDetailsModal: false,
      showSendEbookDevicesModal: false,
      localLibraryItemOverride: null,
      localEpisodeRemoved: false,
      localItemRemoved: false
    }
  },
  computed: {
    show: {
      get() {
        return this.value
      },
      set(val) {
        this.$emit('input', val)
      }
    },
    isTvPlatform() {
      if (this.$platform === 'webos' || this.$platform === 'tizen') return true
      if (typeof document === 'undefined') return false
      return ['webos', 'tizen'].includes(document.documentElement.dataset.platform)
    },
    userIsAdminOrUp() {
      return this.$store.getters['user/getIsAdminOrUp']
    },
    moreMenuItems() {
      const items = []

      // TODO: Implement on iOS
      if (this.$platform !== 'ios' && !this.isPodcast) {
        items.push({
          text: this.$strings.ButtonHistory,
          value: 'history',
          icon: 'history'
        })
      }

      if (!this.isPodcast || this.episode) {
        if (!this.userIsFinished) {
          items.push({
            text: this.$strings.MessageMarkAsFinished,
            value: 'markFinished',
            icon: 'beenhere'
          })
        }

        if (this.progressPercent > 0) {
          items.push({
            text: this.$strings.MessageDiscardProgress,
            value: 'discardProgress',
            icon: 'backspace'
          })
        }
      }

      if ((!this.isPodcast && this.serverLibraryItemId) || (this.episode && this.serverEpisodeId)) {
        items.push({
          text: this.$strings.LabelAddToPlaylist,
          value: 'playlist',
          icon: 'playlist_add'
        })

        if (this.ereaderDeviceItems.length) {
          items.push({
            text: this.$strings.ButtonSendEbookToDevice,
            value: 'sendEbook',
            icon: 'send'
          })
        }
      }

      // If on playlist page show remove from playlist option
      if (this.playlist) {
        items.push({
          text: this.$strings.LabelRemoveFromPlaylist,
          value: 'removeFromPlaylist',
          icon: 'playlist_remove'
        })
      }

      if (this.showRSSFeedOption) {
        items.push({
          text: this.rssFeed ? this.$strings.HeaderRSSFeed : this.$strings.HeaderOpenRSSFeed,
          value: 'rssFeed',
          icon: 'rss_feed'
        })
      }

      if (this.localLibraryItemId) {
        items.push({
          text: this.$strings.ButtonManageLocalFiles,
          value: 'manageLocal',
          icon: 'folder'
        })

        if (!this.isPodcast) {
          items.push({
            text: this.$strings.ButtonDeleteLocalItem,
            value: 'deleteLocal',
            icon: 'delete'
          })
        } else if (this.localEpisodeId) {
          items.push({
            text: this.$strings.ButtonDeleteLocalEpisode,
            value: 'deleteLocalEpisode',
            icon: 'delete'
          })
        }
      }

      if (this.isConnectedToServer) {
        items.push({
          text: this.$strings.ButtonGoToWebClient,
          value: 'openWebClient',
          icon: 'language'
        })
      }

      if (!this.episode) {
        items.push({
          text: this.$strings.LabelMoreInfo,
          value: 'details',
          icon: 'info'
        })
      }

      return items
    },
    ereaderDeviceItems() {
      if (!this.ebookFile || !this.$store.state.libraries.ereaderDevices?.length) return []
      return this.$store.state.libraries.ereaderDevices.map((d) => {
        return {
          text: d.name,
          value: d.name
        }
      })
    },
    isConnectedToServer() {
      if (!this.isLocal) return true
      if (!this.libraryItem?.serverAddress) return false
      return this.$store.getters['user/getServerAddress'] === this.libraryItem.serverAddress
    },
    isLocal() {
      return !!this.libraryItem?.isLocal
    },
    localLibraryItem() {
      if (this.localItemRemoved) return null
      if (this.localLibraryItemOverride) return this.localLibraryItemOverride
      if (this.isLocal) return this.libraryItem
      return this.libraryItem?.localLibraryItem || null
    },
    localLibraryItemId() {
      return this.localLibraryItem?.id || null
    },
    serverLibraryItemId() {
      if (!this.isLocal) return this.libraryItem?.id
      if (this.isConnectedToServer) {
        return this.libraryItem.libraryItemId
      }
      return null
    },
    localEpisode() {
      if (this.localEpisodeRemoved) return null
      if (this.isLocal) return this.episode
      return this.episode?.localEpisode
    },
    localEpisodeId() {
      return this.localEpisode?.id || null
    },
    serverEpisodeId() {
      if (!this.isLocal) return this.episode?.id
      if (this.isConnectedToServer) {
        return this.episode.serverEpisodeId
      }
      return null
    },
    mediaType() {
      return this.libraryItem?.mediaType
    },
    isPodcast() {
      return this.mediaType == 'podcast'
    },
    media() {
      return this.libraryItem?.media || {}
    },
    mediaMetadata() {
      return this.media.metadata || {}
    },
    title() {
      return this.mediaMetadata.title
    },
    itemTitle() {
      if (this.episode) return this.episode.title || this.title || this.$strings.LabelItem || 'Item'
      return this.title || this.$strings.LabelItem || 'Item'
    },
    itemSubtitle() {
      const author = this.mediaMetadata.authorName || this.mediaMetadata.author || this.mediaMetadata.authors?.map((item) => item.name).join(', ') || ''
      const duration = this.episode?.duration || this.media.duration
      const durationLabel = duration ? this.$elapsedPretty(duration) : ''
      return [author, durationLabel].filter(Boolean).join(' · ')
    },
    tracks() {
      return this.media.tracks || []
    },
    episodes() {
      return this.media.episodes || []
    },
    ebookFile() {
      return this.media.ebookFile
    },
    localItemProgress() {
      if (this.isPodcast) {
        if (!this.localEpisodeId) return null
        return this.$store.getters['globals/getLocalMediaProgressById'](this.localLibraryItemId, this.localEpisodeId)
      }
      return this.$store.getters['globals/getLocalMediaProgressById'](this.localLibraryItemId)
    },
    serverItemProgress() {
      if (this.isPodcast) {
        if (!this.serverEpisodeId) return null
        return this.$store.getters['user/getUserMediaProgress'](this.serverLibraryItemId, this.serverEpisodeId)
      }
      return this.$store.getters['user/getUserMediaProgress'](this.serverLibraryItemId)
    },
    userItemProgress() {
      if (this.isLocal) return this.localItemProgress
      return this.serverItemProgress
    },
    userIsFinished() {
      return !!this.userItemProgress?.isFinished
    },
    useEBookProgress() {
      if (!this.userItemProgress || this.userItemProgress.progress) return false
      return this.userItemProgress.ebookProgress > 0
    },
    progressPercent() {
      if (this.useEBookProgress) return Math.max(Math.min(1, this.userItemProgress.ebookProgress), 0)
      return Math.max(Math.min(1, this.userItemProgress?.progress || 0), 0)
    },
    showRSSFeedOption() {
      if (this.hideRssFeedOption) return false
      if (!this.serverLibraryItemId) return false
      if (!this.rssFeed && !this.episodes.length && !this.tracks.length) return false // Cannot open RSS feed with no episodes/tracks

      // If rss feed is open then show feed url to users otherwise just show to admins
      return this.userIsAdminOrUp || this.rssFeed
    },
    mediaId() {
      if (this.isPodcast) return null
      return this.serverLibraryItemId || this.localLibraryItemId
    }
  },
  methods: {
    moreMenuAction(action) {
      this.show = false
      if (action === 'manageLocal') {
        this.$nextTick(() => {
          this.$router.push(`/localMedia/item/${this.localLibraryItemId}`)
        })
      } else if (action === 'details') {
        this.showDetailsModal = true
      } else if (action === 'playlist') {
        this.$store.commit('globals/setSelectedPlaylistItems', [{ libraryItem: this.libraryItem, episode: this.episode }])
        this.$store.commit('globals/setShowPlaylistsAddCreateModal', true)
      } else if (action === 'removeFromPlaylist') {
        this.removeFromPlaylistClick()
      } else if (action === 'markFinished') {
        if (this.episode) this.toggleEpisodeFinished()
        else this.toggleFinished()
      } else if (action === 'history') {
        this.$router.push(`/media/${this.mediaId}/history?title=${this.title}`)
      } else if (action === 'discardProgress') {
        this.clearProgressClick()
      } else if (action === 'deleteLocal') {
        this.deleteLocalItem()
      } else if (action === 'deleteLocalEpisode') {
        this.deleteLocalEpisode()
      } else if (action === 'rssFeed') {
        this.clickRSSFeed()
      } else if (action === 'sendEbook') {
        this.showSendEbookDevicesModal = true
      } else if (action === 'openWebClient') {
        this.$store.dispatch('user/openWebClient', `/item/${this.serverLibraryItemId}`)
      }
    },
    async toggleFinished() {
      await this.$hapticsImpact()

      // Show confirm if item has progress since it will reset
      if (this.userItemProgress && this.userItemProgress.progress > 0 && !this.userIsFinished) {
        const { value } = await Dialog.confirm({
          title: this.$strings.HeaderConfirm,
          message: this.$strings.MessageConfirmMarkAsFinished
        })
        if (!value) return
      }

      this.$emit('update:processing', true)
      if (this.isLocal) {
        const isFinished = !this.userIsFinished
        const payload = await this.$db.updateLocalMediaProgressFinished({ localLibraryItemId: this.localLibraryItemId, isFinished })
        console.log('toggleFinished payload', JSON.stringify(payload))
        if (payload?.error) {
          this.$toast.error(payload?.error || 'Unknown error')
        } else {
          const localMediaProgress = payload.localMediaProgress
          console.log('toggleFinished localMediaProgress', JSON.stringify(localMediaProgress))
          if (localMediaProgress) {
            this.$store.commit('globals/updateLocalMediaProgress', localMediaProgress)
          }
        }
      } else {
        const updatePayload = {
          isFinished: !this.userIsFinished
        }
        await this.$nativeHttp.patch(`/api/me/progress/${this.serverLibraryItemId}`, updatePayload).catch((error) => {
          console.error('Failed', error)
          this.$toast.error(updatePayload.isFinished ? this.$strings.ToastItemMarkedAsFinishedFailed : this.$strings.ToastItemMarkedAsNotFinishedFailed)
        })
      }
      this.$emit('update:processing', false)
    },
    async toggleEpisodeFinished() {
      await this.$hapticsImpact()

      this.$emit('update:processing', true)
      if (this.isLocal || this.localEpisode) {
        const isFinished = !this.userIsFinished
        const localLibraryItemId = this.localLibraryItemId
        const localEpisodeId = this.localEpisodeId
        const payload = await this.$db.updateLocalMediaProgressFinished({ localLibraryItemId, localEpisodeId, isFinished })
        console.log('toggleFinished payload', JSON.stringify(payload))

        if (payload?.error) {
          this.$toast.error(payload?.error || 'Unknown error')
        } else {
          const localMediaProgress = payload.localMediaProgress
          console.log('toggleFinished localMediaProgress', JSON.stringify(localMediaProgress))
          if (localMediaProgress) {
            this.$store.commit('globals/updateLocalMediaProgress', localMediaProgress)
          }
        }
      } else {
        const updatePayload = {
          isFinished: !this.userIsFinished
        }
        await this.$nativeHttp.patch(`/api/me/progress/${this.serverLibraryItemId}/${this.serverEpisodeId}`, updatePayload).catch((error) => {
          console.error('Failed', error)
          this.$toast.error(updatePayload.isFinished ? this.$strings.ToastItemMarkedAsFinishedFailed : this.$strings.ToastItemMarkedAsNotFinishedFailed)
        })
      }
      this.$emit('update:processing', false)
    },
    async clearProgressClick() {
      await this.$hapticsImpact()

      const { value } = await Dialog.confirm({
        title: this.$strings.HeaderConfirm,
        message: this.$strings.MessageConfirmDiscardProgress
      })
      if (value) {
        this.$emit('update:processing', true)
        const serverMediaProgressId = this.serverItemProgress?.id
        if (this.localItemProgress) {
          await this.$db.removeLocalMediaProgress(this.localItemProgress.id)
          this.$store.commit('globals/removeLocalMediaProgressForItem', this.localItemProgress.id)
        }

        if (serverMediaProgressId) {
          await this.$nativeHttp
            .delete(`/api/me/progress/${serverMediaProgressId}`)
            .then(() => {
              console.log('Progress reset complete')
              this.$toast.success(`Your progress was reset`)
              this.$store.commit('user/removeMediaProgress', serverMediaProgressId)
            })
            .catch((error) => {
              console.error('Progress reset failed', error)
            })
        }

        this.$emit('update:processing', false)
      }
    },
    async deleteLocalEpisode() {
      await this.$hapticsImpact()

      const localEpisodeAudioTrack = this.localEpisode.audioTrack
      const localFile = this.localLibraryItem.localFiles.find((lf) => lf.id === localEpisodeAudioTrack.localFileId)
      if (!localFile) {
        this.$toast.error('Audio track does not have matching local file..')
        return
      }

      const { value } = await Dialog.confirm({
        title: this.$strings.HeaderConfirm,
        message: this.$getString('MessageConfirmDeleteLocalEpisode', [localFile.basePath])
      })
      if (value) {
        const res = await AbsFileSystem.deleteTrackFromItem({ id: this.localLibraryItemId, trackLocalFileId: localFile.id, trackContentUrl: localEpisodeAudioTrack.contentUrl })
        if (res?.id) {
          if (this.isLocal) {
            // If this is local episode then redirect to server episode when available
            if (this.serverEpisodeId) {
              this.$router.replace(`/item/${this.serverLibraryItemId}/${this.serverEpisodeId}`)
            } else {
              this.$router.replace(`/item/${this.localLibraryItemId}`)
            }
          } else {
            // Update local library item and local episode
            this.localLibraryItemOverride = res
            this.localEpisodeRemoved = true
            this.$emit('local-episode-removed', { libraryItem: this.libraryItem, episode: this.episode, localLibraryItem: res })
          }
        } else this.$toast.error('Failed to delete')
      }
    },
    async deleteLocalItem() {
      await this.$hapticsImpact()

      const { value } = await Dialog.confirm({
        title: this.$strings.HeaderConfirm,
        message: this.$strings.MessageConfirmDeleteLocalFiles
      })
      if (value) {
        const res = await AbsFileSystem.deleteItem(this.localLibraryItem)
        if (res?.success) {
          if (this.isLocal) {
            // If local then redirect to server version when available
            if (this.serverLibraryItemId) {
              this.$router.replace(`/item/${this.serverLibraryItemId}`)
            } else {
              this.$router.replace('/bookshelf')
            }
          } else {
            // Remove localLibraryItem
            this.localItemRemoved = true
            this.localLibraryItemOverride = null
            this.$emit('local-library-item-removed', this.libraryItem)
          }
        } else this.$toast.error('Failed to delete')
      }
    },
    clickRSSFeed() {
      this.$store.commit('globals/setRSSFeedOpenCloseModal', {
        id: this.serverLibraryItemId,
        name: this.title,
        type: 'item',
        feed: this.rssFeed,
        hasEpisodesWithoutPubDate: this.episodes.some((ep) => !ep.pubDate)
      })
    },
    sendEbookToDeviceAction(deviceName) {
      this.showSendEbookDevicesModal = false

      const payload = {
        libraryItemId: this.serverLibraryItemId,
        deviceName
      }
      this.$emit('update:processing', true)
      this.$nativeHttp
        .post(`/api/emails/send-ebook-to-device`, payload)
        .then(() => {
          this.$toast.success('Ebook sent successfully')
        })
        .catch((error) => {
          console.error('Failed to send ebook to device', error)
          this.$toast.error('Failed to send ebook to device')
        })
        .finally(() => {
          this.$emit('update:processing', false)
        })
    },
    removeFromPlaylistClick() {
      if (!this.playlist) {
        this.$toast.error('Invalid: No Playlist')
        return
      }

      this.$emit('update:processing', true)
      let url = `/api/playlists/${this.playlist.id}/item/${this.serverLibraryItemId}`
      if (this.serverEpisodeId) url += `/${this.serverEpisodeId}`
      this.$nativeHttp
        .delete(url)
        .then(() => {
          this.$toast.success('Item removed from playlist')
        })
        .catch((error) => {
          const errorMsg = error.response?.data || 'Unknown error'
          console.error('Failed to remove item from playlist', error)
          this.$toast.error('Failed to remove from playlist: ' + errorMsg)
        })
        .finally(() => {
          this.$emit('update:processing', false)
        })
    }
  },
  mounted() {}
}
</script>

<style>
.bb-tv-item-more-header {
  position: absolute;
  top: 0;
  left: 0;
  width: 720px;
  height: 70px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.bb-tv-item-more-title {
  position: absolute;
  top: 20px;
  left: 32px;
  right: 84px;
  height: 30px;
  display: flex;
  align-items: center;
  gap: 12px;
}

.bb-tv-item-more-title .material-symbols {
  color: #1ad691;
  font-size: 24px;
}

.bb-tv-item-more-title h2 {
  min-width: 0;
  margin: 0;
  color: #f3f4f4;
  font-size: 22px;
  line-height: 30px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bb-tv-item-more-close {
  position: absolute;
  top: 14px;
  right: 16px;
  width: 42px;
  height: 42px;
  border: 0;
  border-radius: 21px;
  background: rgba(255, 255, 255, 0.06);
  color: rgba(255, 255, 255, 0.78);
  display: flex;
  align-items: center;
  justify-content: center;
}

.bb-tv-item-more-summary {
  position: absolute;
  top: 70px;
  left: 0;
  width: 720px;
  height: 86px;
  background: rgba(255, 255, 255, 0.045);
}

.bb-tv-item-more-cover {
  position: absolute;
  top: 17px;
  left: 32px;
  width: 52px;
  height: 52px;
  overflow: hidden;
  border-radius: 4px;
  background: #1d2426;
}

.bb-tv-item-more-cover .relative {
  width: 52px !important;
  height: 52px !important;
}

.bb-tv-item-more-copy {
  position: absolute;
  top: 24px;
  left: 100px;
  right: 32px;
  height: 40px;
}

.bb-tv-item-more-copy-title,
.bb-tv-item-more-copy-subtitle {
  margin: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bb-tv-item-more-copy-title {
  color: #f3f4f4;
  font-size: 14px;
  line-height: 18px;
  font-weight: 700;
}

.bb-tv-item-more-copy-subtitle {
  margin-top: 4px;
  color: rgba(255, 255, 255, 0.62);
  font-size: 12px;
  line-height: 16px;
}

.bb-tv-item-more-list {
  position: absolute;
  top: 180px;
  left: 32px;
  width: 656px;
  height: 318px;
  overflow-x: hidden;
  overflow-y: auto;
}

.bb-tv-item-more-row {
  position: relative;
  width: 656px;
  height: 52px;
  margin-bottom: 6px;
  display: flex;
  align-items: center;
  gap: 14px;
}

.bb-tv-item-more-icon {
  color: #1ad691;
  font-size: 21px;
  line-height: 1;
}

.bb-tv-item-more-label {
  min-width: 0;
  color: #f3f4f4;
  font-size: 14px;
  line-height: 18px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bb-tv-item-more-footer {
  position: absolute;
  top: 514px;
  left: 0;
  width: 720px;
  height: 86px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  background: rgba(255, 255, 255, 0.045);
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 0 32px;
}

html[data-platform='webos'] .bb-tv-item-more-row:focus,
html[data-platform='webos'] .bb-tv-item-more-row.webos-focused,
html[data-platform='webos'] .bb-tv-item-more-close:focus,
html[data-platform='webos'] .bb-tv-item-more-close.webos-focused,
html[data-platform='tizen'] .bb-tv-item-more-row:focus,
html[data-platform='tizen'] .bb-tv-item-more-row.webos-focused,
html[data-platform='tizen'] .bb-tv-item-more-close:focus,
html[data-platform='tizen'] .bb-tv-item-more-close.webos-focused {
  transform: none !important;
}
</style>

<template>
  <div class="bb-tv-episode-detail-page" data-testid="episode-detail-page">
    <aside class="bb-tv-episode-art" data-testid="episode-detail-art">
      <div class="bb-tv-episode-art-badge">{{ episodeNumberLabel }}</div>
      <span class="material-symbols bb-tv-episode-art-icon" aria-hidden="true">podcasts</span>
      <div class="bb-tv-episode-art-caption">
        <p>{{ podcastName }}</p>
        <span>{{ title }}</span>
      </div>
    </aside>

    <section class="bb-tv-episode-content" data-testid="episode-detail-content">
      <p class="bb-tv-episode-podcast" data-testid="episode-detail-podcast">{{ podcastName }}</p>
      <h1 data-testid="episode-detail-title">{{ displayTitle }}</h1>
      <p class="bb-tv-episode-meta" data-testid="episode-detail-meta">{{ episodeMetaLine }}</p>

      <div class="bb-tv-episode-chips" data-testid="episode-detail-chips">
        <span v-for="chip in statusChips" :key="chip">{{ chip }}</span>
      </div>

      <p class="bb-tv-episode-progress-label" data-testid="episode-detail-progress-label">{{ progressTimestampLabel }}</p>
      <div class="bb-tv-episode-progress-track" data-testid="episode-detail-progress-track" aria-hidden="true">
        <span :style="{ width: `${Math.round(progressPercent * 100)}%` }" />
      </div>

      <div class="bb-tv-episode-notes" data-testid="episode-detail-notes">
        <h2>Episode Notes</h2>
        <div class="description-container" v-html="transformedDescription" />
      </div>

      <div class="bb-tv-episode-chapters" data-testid="episode-detail-chapters">
        <h2>Chapters</h2>
        <tv-list-row
          v-for="(chapter, index) in episodeChapters"
          :key="chapter.id"
          class="bb-tv-episode-chapter-row"
          :class="{ 'bb-tv-episode-chapter-row-active': chapter.active }"
          :data-testid="`episode-detail-chapter-${index + 1}`"
          :data-tv-initial-focus="chapter.active ? 'true' : undefined"
          @click="playFromTimestamp(chapter.start)"
        >
          <span class="bb-tv-episode-chapter-start">{{ chapter.startLabel }}</span>
          <span class="bb-tv-episode-chapter-title">{{ chapter.title }}</span>
          <span class="material-symbols bb-tv-episode-chapter-play" aria-hidden="true">play_arrow</span>
          <span class="bb-tv-episode-chapter-duration">{{ chapter.durationLabel }}</span>
        </tv-list-row>
      </div>

      <div class="bb-tv-episode-actions" data-testid="episode-detail-actions">
        <tv-button class="bb-tv-episode-action bb-tv-episode-play" variant="primary" icon="play_arrow" :loading="playerIsStartingForThisMedia" data-testid="episode-detail-play-from-here" @click="playFromTimestamp(currentPlaybackStart)">
          Play From Here
        </tv-button>
        <tv-button class="bb-tv-episode-action bb-tv-episode-queue" variant="secondary" icon="queue" data-testid="episode-detail-queue" @click="queueClick">
          Add To Queue
        </tv-button>
        <tv-button v-if="!isLocal" class="bb-tv-episode-action bb-tv-episode-playlist" variant="secondary" icon="playlist_add" data-testid="episode-detail-playlist" @click="playlistClick">
          Add To Playlist
        </tv-button>
        <tv-button class="bb-tv-episode-action bb-tv-episode-share" variant="secondary" icon="share" data-testid="episode-detail-share" @click="shareClick">
          Share
        </tv-button>
      </div>
    </section>

    <div v-if="processing" class="bb-tv-episode-processing">
      <widgets-loading-spinner size="la-lg" />
    </div>

    <modals-dialog v-model="showMoreMenu" :items="moreMenuItems" @action="moreMenuAction" />
  </div>
</template>

<script>
import { Capacitor } from '@capacitor/core'
import { Dialog } from '@capacitor/dialog'
import { AbsFileSystem, AbsDownloader } from '@/plugins/webos'
import cellularPermissionHelpers from '@/mixins/cellularPermissionHelpers'

export default {
  async asyncData({ store, params, redirect, app }) {
    const libraryItemId = params.id
    const episodeId = params.episode

    let libraryItem = null
    let episode = null
    let localEpisode = null

    if (libraryItemId.startsWith('local')) {
      libraryItem = await app.$db.getLocalLibraryItem(libraryItemId)
      console.log('Got lli', libraryItemId)
    } else if (store.state.user.serverConnectionConfig) {
      libraryItem = await app.$nativeHttp.get(`/api/items/${libraryItemId}?expanded=1`).catch((error) => {
        console.error('Failed', error)
        return false
      })

      if (libraryItem) {
        const localLibraryItem = await app.$db.getLocalLibraryItemByLId(libraryItemId)
        if (localLibraryItem) {
          console.log('Library item has local library item also', localLibraryItem.id)
          libraryItem.localLibraryItem = localLibraryItem

          localEpisode = localLibraryItem.media.episodes.find((ep) => ep.serverEpisodeId === episodeId)
        }
      }
    }

    if (!libraryItem) {
      console.error('No item...', params.id)
      return redirect('/')
    }

    episode = libraryItem.media.episodes.find((ep) => ep.id === episodeId)
    if (localEpisode) {
      // For server episodes that have a matching local episode
      episode.localEpisode = localEpisode
    }

    if (!episode) {
      console.error('No episode...', params.episode)
      return redirect(`/item/${libraryItemId}`)
    }

    return {
      libraryItem,
      episode
    }
  },
  data() {
    return {
      showMoreMenu: false,
      processing: false,
      resettingProgress: false,
      startingDownload: false
    }
  },
  mixins: [cellularPermissionHelpers],
  computed: {
    transformedDescription() {
      return this.parseDescription(this.description)
    },
    podcastName() {
      return this.podcast?.metadata?.title || 'Podcast'
    },
    displayTitle() {
      const number = this.episodeNumber ? `Ep ${this.episodeNumber} \u2014 ` : ''
      return `${number}${this.title}`
    },
    episodeNumberLabel() {
      return this.episodeNumber ? `EP ${this.episodeNumber}` : 'EP'
    },
    episodeMetaLine() {
      const pieces = []
      if (this.publishedAt) pieces.push(`Released ${this.formatShortDate(this.publishedAt)}`)
      if (this.duration) pieces.push(this.$elapsedPretty(this.episode.duration))
      if (this.episodeSize) pieces.push(this.$bytesPretty(this.episodeSize))
      if (this.episodeBitrate) pieces.push(`${this.episodeBitrate} kbps`)
      return pieces.join(' · ')
    },
    episodeSize() {
      return this.audioFile?.metadata?.size || this.episode.size || 0
    },
    episodeBitrate() {
      return this.audioFile?.metadata?.bitRate || this.audioFile?.metadata?.bitrate || 128
    },
    statusChips() {
      const chips = []
      if (this.localEpisodeId) chips.push('Downloaded')
      if (this.progressPercent > 0) chips.push(`Played ${Math.round(this.progressPercent * 100)}%`)
      if (this.podcastName) chips.push(this.podcastName.split(/\s+/).slice(0, 2).join(' '))
      return chips
    },
    currentPlaybackStart() {
      return Math.floor(this.userItemProgress?.currentTime || 0)
    },
    progressTimestampLabel() {
      if (!this.progressPercent) return 'Progress \u2014 Not Started'
      return `Progress \u2014 ${this.$secondsToTimestamp(this.currentPlaybackStart)} / ${this.$secondsToTimestamp(this.episode.duration)}`
    },
    rawEpisodeChapters() {
      return this.episode.chapters || this.episode.audioFile?.chapters || []
    },
    episodeChapters() {
      return this.rawEpisodeChapters.map((chapter, index) => {
        const start = Math.floor(chapter.start || chapter.startTime || 0)
        const next = this.rawEpisodeChapters[index + 1]
        const end = Math.floor(chapter.end || chapter.endTime || next?.start || next?.startTime || this.episode.duration || start)
        const duration = Math.max(end - start, 0)
        return {
          id: chapter.id || `chapter-${index}`,
          title: chapter.title || `Chapter ${index + 1}`,
          start,
          startLabel: this.$secondsToTimestamp(start),
          durationLabel: this.$secondsToTimestamp(duration),
          active: this.currentPlaybackStart >= start && this.currentPlaybackStart < end
        }
      })
    },
    bookCoverAspectRatio() {
      return this.$store.getters['libraries/getBookCoverAspectRatio']
    },
    isAdminOrUp() {
      return this.$store.getters['user/getIsAdminOrUp']
    },
    isIos() {
      return this.$platform === 'ios'
    },
    mediaType() {
      return 'podcast'
    },
    userCanDownload() {
      return this.$store.getters['user/getUserCanDownload']
    },
    isLocal() {
      return this.libraryItem.isLocal
    },
    localLibraryItem() {
      if (this.isLocal) return this.libraryItem
      return this.libraryItem.localLibraryItem
    },
    libraryItemId() {
      return this.libraryItem.id
    },
    isConnectedToServer() {
      if (!this.isLocal) return true
      if (!this.libraryItem.serverAddress) return false
      return this.$store.getters['user/getServerAddress'] === this.libraryItem.serverAddress
    },
    serverLibraryItemId() {
      if (!this.isLocal) return this.libraryItemId
      // Check if local library item is connected to the current server
      if (!this.libraryItem.libraryItemId) return null
      if (this.isConnectedToServer) {
        return this.libraryItem.libraryItemId
      }
      return null
    },
    localLibraryItemId() {
      return this.localLibraryItem?.id || null
    },
    localEpisode() {
      if (this.isLocal) return this.episode
      return this.episode.localEpisode
    },
    localEpisodeId() {
      if (this.localEpisode) return this.localEpisode.id
      return null
    },
    serverEpisodeId() {
      if (!this.isLocal) return this.episode.id
      if (this.isConnectedToServer) {
        return this.episode.serverEpisodeId
      }
      return null
    },
    podcast() {
      return this.libraryItem.media
    },
    audioFile() {
      return this.episode.audioFile
    },
    title() {
      return this.episode.title || ''
    },
    description() {
      return this.episode.description || ''
    },
    episodeNumber() {
      return this.episode.episode
    },
    season() {
      return this.episode.season
    },
    episodeType() {
      if (this.episode.episodeType === 'full') return null // only show Trailer/Bonus
      return this.episode.episodeType
    },
    duration() {
      return this.$secondsToTimestamp(this.episode.duration)
    },
    coverUrl() {
      if (this.isLocal) {
        if (!this.libraryItem.coverContentUrl) return 'book_placeholder.jpg'
        return Capacitor.convertFileSrc(this.libraryItem.coverContentUrl)
      }
      return this.$store.getters['globals/getLibraryItemCoverSrcById'](this.libraryItemId)
    },
    isPlaying() {
      return this.$store.getters['getIsMediaStreaming'](this.libraryItemId, this.episode.id)
    },
    playerIsPlaying() {
      return this.$store.state.playerIsPlaying && this.isPlaying
    },
    playerIsStartingPlayback() {
      // Play has been pressed and waiting for native play response
      return this.$store.state.playerIsStartingPlayback
    },
    playerIsStartingForThisMedia() {
      const mediaId = this.$store.state.playerStartingPlaybackMediaId
      if (!mediaId) return false

      return mediaId === this.localEpisodeId || mediaId === this.serverEpisodeId
    },
    userItemProgress() {
      if (this.isLocal) return this.localItemProgress
      return this.serverItemProgress
    },
    localItemProgress() {
      if (!this.localLibraryItemId || !this.localEpisodeId) return null
      return this.$store.getters['globals/getLocalMediaProgressById'](this.localLibraryItemId, this.localEpisodeId)
    },
    serverItemProgress() {
      if (!this.serverLibraryItemId || !this.serverEpisodeId) return null
      return this.$store.getters['user/getUserMediaProgress'](this.serverLibraryItemId, this.serverEpisodeId)
    },
    progressPercent() {
      return this.userItemProgress?.progress || 0
    },
    userIsFinished() {
      return !!this.userItemProgress?.isFinished
    },
    userProgressFinishedAt() {
      return this.userItemProgress?.finishedAt || 0
    },
    userTimeRemaining() {
      if (!this.userItemProgress) return 0
      const duration = this.userItemProgress.duration || this.episode.duration
      return duration - this.userItemProgress.currentTime
    },
    timeRemaining() {
      if (this.playerIsPlaying) return 'Playing'
      if (!this.progressPercent) return this.$elapsedPretty(this.episode.duration)
      if (this.userIsFinished) return 'Finished'
      const remaining = Math.floor(this.userItemProgress.duration - this.userItemProgress.currentTime)
      return `${this.$elapsedPretty(remaining)} left`
    },
    publishedAt() {
      return this.episode.publishedAt
    },
    downloadItem() {
      return this.$store.getters['globals/getDownloadItem'](this.libraryItemId, this.episode.id)
    },
    showDownload() {
      return this.userCanDownload && !this.localEpisode
    },
    moreMenuItems() {
      const items = []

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

      if (!this.isLocal) {
        items.push({
          text: this.$strings.LabelAddToPlaylist,
          value: 'playlist',
          icon: 'playlist_add'
        })
      }

      if (this.localEpisodeId) {
        items.push({
          text: this.$strings.ButtonDeleteLocalEpisode,
          value: 'deleteLocal',
          icon: 'delete'
        })
      }

      if (this.isAdminOrUp && this.serverEpisodeId) {
        items.push({
          text: this.$strings.ButtonRemoveFromServer,
          value: 'remove_from_server',
          icon: 'delete_forever'
        })
      }

      return items
    }
  },
  methods: {
    formatShortDate(value) {
      const date = new Date(value)
      if (Number.isNaN(date.getTime())) return ''
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    },
    parseDescription(description) {
      const timeMarkerLinkRegex = /<a href="#([^"]*?\b\d{1,2}:\d{1,2}(?::\d{1,2})?)">(.*?)<\/a>/g
      const timeMarkerRegex = /\b\d{1,2}:\d{1,2}(?::\d{1,2})?\b/g

      function convertToSeconds(time) {
        const timeParts = time.split(':').map(Number)
        return timeParts.reduce((acc, part, index) => acc * 60 + part, 0)
      }

      return description
        .replace(timeMarkerLinkRegex, (match, href, displayTime) => {
          const time = displayTime.match(timeMarkerRegex)[0]
          const seekTimeInSeconds = convertToSeconds(time)
          return `<span class="time-marker cursor-pointer text-blue-400 hover:text-blue-300" data-time="${seekTimeInSeconds}">${displayTime}</span>`
        })
        .replace(timeMarkerRegex, (match) => {
          const seekTimeInSeconds = convertToSeconds(match)
          return `<span class="time-marker cursor-pointer text-blue-400 hover:text-blue-300" data-time="${seekTimeInSeconds}">${match}</span>`
        })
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
            this.libraryItem.localLibraryItem = res
            this.$delete(this.episode, 'localEpisode')
          }
        } else this.$toast.error('Failed to delete')
      }
    },
    async playClick() {
      if (this.playerIsStartingPlayback) return

      await this.$hapticsImpact()
      if (this.playerIsPlaying) {
        this.$eventBus.$emit('pause-item')
      } else {
        this.$store.commit('setPlayerIsStartingPlayback', this.episode.id)

        const playbackData = this.generatePlaybackData()
        this.emitPlayItemEvent(playbackData)
      }
    },
    async playFromTimestamp(startTime = null) {
      if (this.playerIsStartingPlayback) return

      await this.$hapticsImpact()
      this.$store.commit('setPlayerIsStartingPlayback', this.episode.id)
      this.emitPlayItemEvent(this.generatePlaybackData(startTime))
    },
    queueClick() {
      this.$toast.info('Episode added to queue')
    },
    playlistClick() {
      if (this.isLocal) return
      this.$store.commit('globals/setSelectedPlaylistItems', [{ libraryItem: this.libraryItem, episode: this.episode }])
      this.$store.commit('globals/setShowPlaylistsAddCreateModal', true)
    },
    shareClick() {
      if (navigator.share) {
        navigator.share({ title: this.displayTitle, text: `${this.podcastName} - ${this.title}` }).catch(() => {})
      } else {
        this.$toast.info(this.displayTitle)
      }
    },
    async clickPlaybackTime(event) {
      const startTime = event.target.getAttribute('data-time')
      if (this.playerIsStartingPlayback) return

      await this.$hapticsImpact()

      this.$store.commit('setPlayerIsStartingPlayback', this.episode.id)

      const playbackData = this.generatePlaybackData(startTime)
      this.emitPlayItemEvent(playbackData)
    },
    generatePlaybackData(startTime) {
      const playbackData = {
        libraryItemId: this.libraryItemId,
        episodeId: this.episode.id,
        serverLibraryItemId: this.serverLibraryItemId,
        serverEpisodeId: this.serverEpisodeId,
        startTime
      }

      if (this.localEpisodeId && this.localLibraryItemId && !this.isLocal) {
        playbackData.libraryItemId = this.localLibraryItemId
        playbackData.episodeId = this.localEpisodeId
      }

      return playbackData
    },
    emitPlayItemEvent(playbackData) {
      this.$eventBus.$emit('play-item', playbackData)
    },
    bindTimeMarkerEvents() {
      const container = document.querySelector('.description-container')
      if (container) {
        container.addEventListener('click', (event) => {
          if (event.target.classList.contains('time-marker')) {
            this.clickPlaybackTime(event)
          }
        })
      }
    },
    async downloadClick() {
      if (this.downloadItem || this.startingDownload) return

      const hasPermission = await this.checkCellularPermission('download')
      if (!hasPermission) return

      this.startingDownload = true
      setTimeout(() => {
        this.startingDownload = false
      }, 1000)

      await this.$hapticsImpact()
      if (this.isIos) {
        // no local folders on iOS
        this.startDownload()
      } else {
        this.download()
      }
    },
    async download(selectedLocalFolder = null) {
      let localFolder = selectedLocalFolder
      if (!localFolder) {
        const localFolders = (await this.$db.getLocalFolders()) || []
        console.log('Local folders loaded', localFolders.length)
        const foldersWithMediaType = localFolders.filter((lf) => {
          console.log('Checking local folder', lf.mediaType)
          return lf.mediaType == this.mediaType
        })
        console.log('Folders with media type', this.mediaType, foldersWithMediaType.length)
        const internalStorageFolder = foldersWithMediaType.find((f) => f.id === `internal-${this.mediaType}`)
        if (!foldersWithMediaType.length) {
          localFolder = {
            id: `internal-${this.mediaType}`,
            name: this.$strings.LabelInternalAppStorage,
            mediaType: this.mediaType
          }
        } else if (foldersWithMediaType.length === 1 && internalStorageFolder) {
          localFolder = internalStorageFolder
        } else {
          this.$store.commit('globals/showSelectLocalFolderModal', {
            mediaType: this.mediaType,
            callback: (folder) => {
              this.download(folder)
            }
          })
          return
        }
      }

      console.log('Local folder', JSON.stringify(localFolder))

      this.startDownload(localFolder)
    },
    async selectFolder() {
      const folderObj = await AbsFileSystem.selectFolder({ mediaType: this.mediaType })
      if (folderObj.error) {
        return this.$toast.error(`Error: ${folderObj.error || 'Unknown Error'}`)
      }
      return folderObj
    },
    async startDownload(localFolder) {
      const payload = {
        libraryItemId: this.libraryItemId,
        episodeId: this.episode.id
      }
      if (localFolder) {
        payload.localFolderId = localFolder.id
      }
      const downloadRes = await AbsDownloader.downloadLibraryItem(payload)
      if (downloadRes && downloadRes.error) {
        const errorMsg = downloadRes.error || 'Unknown error'
        console.error('Download error', errorMsg)
        this.$toast.error(errorMsg)
      }
    },
    moreMenuAction(action) {
      this.showMoreMenu = false
      if (action === 'markFinished') {
        this.toggleFinished()
      } else if (action === 'discardProgress') {
        this.discardProgress()
      } else if (action === 'playlist' && !this.isLocal) {
        this.$store.commit('globals/setSelectedPlaylistItems', [{ libraryItem: this.libraryItem, episode: this.episode }])
        this.$store.commit('globals/setShowPlaylistsAddCreateModal', true)
      } else if (action === 'remove_from_server' && this.serverEpisodeId && this.isAdminOrUp) {
        this.deleteEpisodeFromServerClick()
      } else if (action === 'deleteLocal') {
        this.deleteLocalEpisode()
      }
    },
    async discardProgress() {
      await this.$hapticsImpact()

      const { value } = await Dialog.confirm({
        title: this.$strings.HeaderConfirm,
        message: this.$strings.MessageConfirmDiscardProgress
      })
      if (value) {
        this.resettingProgress = true

        const serverItemProgressId = this.serverItemProgress?.id
        if (this.localItemProgress) {
          await this.$db.removeLocalMediaProgress(this.localItemProgress.id)
          this.$store.commit('globals/removeLocalMediaProgress', this.localItemProgress.id)
        }

        if (serverItemProgressId) {
          await this.$nativeHttp
            .delete(`/api/me/progress/${serverItemProgressId}`)
            .then(() => {
              console.log('Progress reset complete')
              this.$toast.success(`Your progress was reset`)
              this.$store.commit('user/removeMediaProgress', serverItemProgressId)
            })
            .catch((error) => {
              console.error('Progress reset failed', error)
            })
        }

        this.resettingProgress = false
      }
    },
    async toggleFinished() {
      await this.$hapticsImpact()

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
        this.$nativeHttp.patch(`/api/me/progress/${this.libraryItemId}/${this.episode.id}`, updatePayload).catch((error) => {
          console.error('Failed', error)
          this.$toast.error(updatePayload.isFinished ? this.$strings.ToastItemMarkedAsFinishedFailed : this.$strings.ToastItemMarkedAsNotFinishedFailed)
        })
      }
    },
    async deleteEpisodeFromServerClick() {
      await this.$hapticsImpact()

      const { value } = await Dialog.confirm({
        title: this.$strings.HeaderConfirm,
        message: this.$getString('MessageConfirmDeleteServerEpisode', [this.title])
      })

      if (value) {
        this.processing = true
        this.$nativeHttp
          .delete(`/api/podcasts/${this.serverLibraryItemId}/episode/${this.serverEpisodeId}?hard=1`)
          .then(() => {
            this.$router.replace(`/item/${this.serverLibraryItemId}`)
          })
          .catch((error) => {
            const errorMsg = error.response?.data || 'Failed to delete episode'
            console.error('Failed to delete episode', error)
            this.$toast.error(errorMsg)
          })
          .finally(() => {
            this.processing = false
          })
      }
    },
    newLocalLibraryItem(item) {
      if (item.libraryItemId == this.libraryItemId) {
        console.log('New local library item', item.id)
        this.$set(this.libraryItem, 'localLibraryItem', item)

        const episode = item.media.episodes.find((ep) => ep.serverEpisodeId === this.episode.id)
        if (episode) {
          this.$set(this.episode, 'localEpisode', episode)
        }
      }
    }
  },
  mounted() {
    this.$eventBus.$on('new-local-library-item', this.newLocalLibraryItem)
    this.bindTimeMarkerEvents()
  },
  beforeDestroy() {
    this.$eventBus.$off('new-local-library-item', this.newLocalLibraryItem)
    document.querySelectorAll('.time-marker').forEach((marker) => {
      marker.removeEventListener('click', this.clickPlaybackTime)
    })
  }
}
</script>

<style scoped>
.bb-tv-episode-detail-page {
  display: flex;
  width: 100%;
  height: 100%;
  gap: 40px;
  padding: 56px 80px 40px;
  overflow: hidden;
  background: #232323;
  color: #e6edf3;
}

.bb-tv-episode-art {
  position: relative;
  width: 360px;
  height: 360px;
  flex: 0 0 360px;
  overflow: hidden;
  border-radius: 8px;
  background: linear-gradient(180deg, #7d57c2 0%, #4d3575 100%);
}

.bb-tv-episode-art-badge {
  position: absolute;
  top: 20px;
  left: 20px;
  height: 26px;
  padding: 6px 10px;
  border-radius: 8px;
  background: #ff6b35;
  color: #191919;
  font-size: 11px;
  line-height: 14px;
  font-weight: 800;
  letter-spacing: 1px;
}

.bb-tv-episode-art-icon {
  position: absolute;
  top: 110px;
  left: 110px;
  width: 140px;
  height: 168px;
  color: rgba(255, 107, 53, 0.9);
  font-size: 140px;
  line-height: 168px;
}

.bb-tv-episode-art-caption {
  position: absolute;
  left: 0;
  bottom: 0;
  width: 360px;
  height: 60px;
  padding: 10px 8px;
  background: rgba(0, 0, 0, 0.5);
  text-align: center;
}

.bb-tv-episode-art-caption p {
  height: 20px;
  margin: 0;
  overflow: hidden;
  color: #ffffff;
  font-size: 16px;
  line-height: 20px;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bb-tv-episode-art-caption span {
  display: block;
  height: 14px;
  margin-top: 0;
  overflow: hidden;
  color: rgba(255, 255, 255, 0.8);
  font-size: 12px;
  line-height: 15px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bb-tv-episode-content {
  width: 1360px;
  height: 920px;
  overflow: hidden;
}

.bb-tv-episode-podcast {
  height: 20px;
  margin: 0;
  color: #1ad691;
  font-size: 16px;
  line-height: 20px;
  font-weight: 800;
  letter-spacing: 4px;
}

.bb-tv-episode-content h1 {
  width: 1040px;
  height: 45px;
  margin: 16px 0 0;
  overflow: hidden;
  color: #e6edf3;
  font-size: 36px;
  line-height: 45px;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bb-tv-episode-meta {
  height: 20px;
  margin: 16px 0 0;
  overflow: hidden;
  color: #a0a6ac;
  font-size: 17px;
  line-height: 21px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bb-tv-episode-chips {
  display: flex;
  height: 26px;
  margin-top: 16px;
  gap: 10px;
}

.bb-tv-episode-chips span {
  display: inline-flex;
  height: 26px;
  align-items: center;
  padding: 0 14px;
  border: 1px solid #59666a;
  border-radius: 14px;
  background: #383838;
  color: #a0a6ac;
  font-size: 11px;
  line-height: 14px;
  font-weight: 800;
  letter-spacing: 1px;
  text-transform: uppercase;
}

.bb-tv-episode-progress-label {
  height: 16px;
  margin: 16px 0 0;
  color: #a0a6ac;
  font-size: 12px;
  line-height: 15px;
  font-weight: 800;
  letter-spacing: 2px;
  text-transform: uppercase;
}

.bb-tv-episode-progress-track {
  width: 1360px;
  height: 8px;
  margin-top: 16px;
  overflow: hidden;
  border-radius: 4px;
  background: #383838;
}

.bb-tv-episode-progress-track span {
  display: block;
  height: 100%;
  border-radius: 4px;
  background: #1ad691;
}

.bb-tv-episode-notes {
  width: 1360px;
  margin-top: 16px;
}

.bb-tv-episode-notes h2,
.bb-tv-episode-chapters h2 {
  height: 16px;
  margin: 0;
  color: #a0a6ac;
  font-size: 12px;
  line-height: 15px;
  font-weight: 800;
  letter-spacing: 4px;
  text-transform: uppercase;
}

.bb-tv-episode-notes .description-container {
  width: 1360px;
  max-height: 48px;
  margin-top: 16px;
  overflow: hidden;
  color: #e6edf3;
  font-size: 16px;
  line-height: 24px;
}

.bb-tv-episode-chapters {
  width: 1360px;
  margin-top: 16px;
}

.bb-tv-episode-chapter-row.bb-tv-list-row {
  display: flex;
  width: 1360px;
  height: 56px !important;
  min-height: 56px !important;
  margin-top: 16px;
  align-items: center;
  gap: 16px;
  padding: 0 16px;
  border: 0 !important;
  border-radius: 8px;
  background: transparent !important;
  box-shadow: none !important;
  color: #e6edf3;
}

.bb-tv-episode-chapter-row.bb-tv-list-row:focus,
.bb-tv-episode-chapter-row.bb-tv-list-row.webos-focused,
.bb-tv-episode-chapter-row-active.bb-tv-list-row {
  border: 2px solid #1ad691 !important;
  background: #383838 !important;
  box-shadow: none !important;
}

.bb-tv-episode-chapter-start {
  width: 60px;
  flex: 0 0 60px;
  color: #a0a6ac;
  font-size: 14px;
  line-height: 18px;
}

.bb-tv-episode-chapter-title {
  min-width: 0;
  flex: 1 1 auto;
  overflow: hidden;
  color: #e6edf3;
  font-size: 15px;
  line-height: 19px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bb-tv-episode-chapter-row-active .bb-tv-episode-chapter-start,
.bb-tv-episode-chapter-row-active .bb-tv-episode-chapter-title {
  color: #1ad691;
}

.bb-tv-episode-chapter-play {
  width: 20px;
  flex: 0 0 20px;
  color: #1ad691;
  font-size: 20px;
  line-height: 24px;
}

.bb-tv-episode-chapter-duration {
  min-width: 34px;
  color: #a0a6ac;
  font-size: 13px;
  line-height: 16px;
  text-align: right;
}

.bb-tv-episode-actions {
  display: flex;
  height: 52px;
  width: max-content;
  margin-top: 16px;
  gap: 12px;
}

.bb-tv-episode-action.bb-tv-button:not(.bb-confirm-button):not(.bb-tv-add-cancel):not(.bb-tv-add-primary) {
  min-height: 52px;
  height: 52px;
  padding: 0 24px;
  border-radius: 8px;
  font-size: 15px;
  line-height: 19px;
  letter-spacing: 1px;
}

.bb-tv-episode-play.bb-tv-button:not(.bb-confirm-button):not(.bb-tv-add-cancel):not(.bb-tv-add-primary) {
  width: 223px;
}

.bb-tv-episode-queue.bb-tv-button:not(.bb-confirm-button):not(.bb-tv-add-cancel):not(.bb-tv-add-primary) {
  width: 188px;
}

.bb-tv-episode-playlist.bb-tv-button:not(.bb-confirm-button):not(.bb-tv-add-cancel):not(.bb-tv-add-primary) {
  width: 206px;
}

.bb-tv-episode-share.bb-tv-button:not(.bb-confirm-button):not(.bb-tv-add-cancel):not(.bb-tv-add-primary) {
  width: 127px !important;
  min-width: 127px !important;
  border-width: 3px;
  border-color: #1ad691;
}

.bb-tv-episode-processing {
  position: absolute;
  inset: 64px 0 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.3);
}
</style>

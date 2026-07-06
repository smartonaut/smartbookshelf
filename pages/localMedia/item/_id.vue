<template>
  <div class="bb-tv-local-item-page">
    <section v-if="localLibraryItem" class="bb-tv-local-item-card" data-testid="local-media-item-card">
      <div class="bb-tv-local-item-badge" data-testid="local-media-item-badge">{{ mediaKindLabel }}</div>
      <h1 data-testid="local-media-item-title">{{ mediaMetadata.title }}</h1>
      <p class="bb-tv-local-item-meta" data-testid="local-media-item-meta">{{ itemMetaLine }}</p>

      <p class="bb-tv-local-item-progress-label" data-testid="local-media-item-progress-label">{{ progressLabel }}</p>
      <div class="bb-tv-local-item-progress-track" data-testid="local-media-item-progress-track" aria-hidden="true">
        <span :style="{ width: `${Math.round(progressPercent * 100)}%` }" />
      </div>

      <p class="bb-tv-local-item-description" data-testid="local-media-item-description">{{ descriptionText }}</p>

      <div class="bb-tv-local-item-actions" data-testid="local-media-item-actions">
        <tv-button v-if="audioTracks.length && !isPodcast" class="bb-tv-local-item-action bb-tv-local-item-play" variant="primary" icon="play_arrow" :loading="playerIsStartingPlayback" data-testid="local-media-item-play" @click="play">
          Play
        </tv-button>
        <tv-button class="bb-tv-local-item-action bb-tv-local-item-more" variant="secondary" icon="more_horiz" data-testid="local-media-item-more" @click="showItemDialog">
          More
        </tv-button>
      </div>

      <div v-if="localMediaRows.length" class="bb-tv-local-item-file-list" data-testid="local-media-item-file-list">
        <div class="bb-tv-local-item-section-heading">
          <span>{{ isPodcast ? 'Episodes' : 'Audio Tracks' }}</span>
          <span>{{ $strings.LabelTotalSize }}: {{ $bytesPretty(isPodcast ? totalEpisodesSize : totalAudioSize) }}</span>
        </div>
        <tv-list-row
          v-for="(row, index) in localMediaRows"
          :key="row.id"
          class="bb-tv-local-item-file-row"
          :data-testid="`local-media-item-file-row-${index + 1}`"
          @click="showTrackDialog(row.source)"
        >
          <span class="bb-tv-local-item-file-index">{{ row.index }}</span>
          <span class="bb-tv-local-item-file-title">{{ row.title }}</span>
          <span class="bb-tv-local-item-file-meta">{{ row.meta }}</span>
          <span class="material-symbols bb-tv-local-item-file-more" aria-hidden="true">more_horiz</span>
        </tv-list-row>
      </div>

      <div v-if="localFileForEbook" class="bb-tv-local-item-ebook" data-testid="local-media-item-ebook">
        <span>{{ ebookFile.ebookFormat }}</span>
        <span>{{ localFileForEbook.filename }}</span>
        <span>{{ $bytesPretty(localFileForEbook.size) }}</span>
      </div>
    </section>

    <div v-else class="bb-tv-local-item-loading" data-testid="local-media-item-loading">
      <ui-loading-indicator v-if="!failed" />
      <p v-else>Failed to get local library item {{ localLibraryItemId }}</p>
    </div>

    <div v-if="orderChanged" class="bb-tv-local-item-savebar" :style="{ bottom: isPlayerOpen ? '120px' : '0px' }">
      <tv-button variant="primary" icon="save" @click="saveTrackOrder">{{ $strings.ButtonSaveOrder }}</tv-button>
    </div>

    <modals-dialog v-model="showDialog" :items="dialogItems" @action="dialogAction" />
  </div>
</template>

<script>
import { Capacitor } from '@capacitor/core'
import { Dialog } from '@capacitor/dialog'
import { AbsFileSystem } from '@/plugins/webos'

export default {
  asyncData({ params }) {
    return {
      localLibraryItemId: params.id
    }
  },
  data() {
    return {
      drag: false,
      dragOptions: {
        animation: 200,
        group: 'description',
        delay: 40,
        delayOnTouchOnly: true
      },
      failed: false,
      localLibraryItem: null,
      audioTracksCopy: [],
      removingItem: false,
      folderId: null,
      folder: null,
      showDialog: false,
      selectedAudioTrack: null,
      selectedEpisode: null,
      orderChanged: false
    }
  },
  computed: {
    isPlayerOpen() {
      return this.$store.getters['getIsPlayerOpen']
    },
    isIos() {
      return this.$platform === 'ios'
    },
    basePath() {
      return this.localLibraryItem?.basePath
    },
    localFiles() {
      return this.localLibraryItem?.localFiles || []
    },
    otherFiles() {
      if (!this.localFiles.filter) {
        console.error('Invalid local files', this.localFiles)
        return []
      }
      return this.localFiles.filter((lf) => {
        if (this.localFileForEbook?.id === lf.id) return false
        return !this.audioTracks.find((at) => at.localFileId == lf.id)
      })
    },
    folderName() {
      return this.folder?.name
    },
    isInternalStorage() {
      return this.folderId?.startsWith('internal-')
    },
    mediaType() {
      return this.localLibraryItem?.mediaType
    },
    isPodcast() {
      return this.mediaType == 'podcast'
    },
    libraryItemId() {
      return this.localLibraryItem?.libraryItemId
    },
    liServerAddress() {
      return this.localLibraryItem?.serverAddress
    },
    media() {
      return this.localLibraryItem?.media
    },
    mediaMetadata() {
      return this.media?.metadata || {}
    },
    ebookFile() {
      return this.media?.ebookFile
    },
    localFileForEbook() {
      if (!this.ebookFile) return null
      return this.localFiles.find((lf) => lf.id == this.ebookFile.localFileId)
    },
    episodes() {
      return this.media.episodes || []
    },
    localMediaRows() {
      if (this.isPodcast) {
        return this.episodes.map((episode, index) => ({
          id: episode.id || `episode-${index}`,
          index: episode.index || index + 1,
          title: episode.title || `Episode ${index + 1}`,
          meta: `${episode.audioTrack?.mimeType || 'audio'} · ${this.$elapsedPretty(episode.audioTrack?.duration || episode.duration || 0)}`,
          source: episode
        }))
      }
      return this.audioTracksCopy.map((track, index) => ({
        id: track.localFileId || `track-${index}`,
        index: track.index || index + 1,
        title: track.title || track.metadata?.filename || `Track ${index + 1}`,
        meta: `${track.mimeType || 'audio'} · ${this.$elapsedPretty(track.duration || 0)}`,
        source: track
      }))
    },
    audioTracks() {
      if (!this.media) return []
      if (this.mediaType == 'book') {
        return this.media.tracks || []
      } else {
        return (this.media.episodes || []).map((ep) => ep.audioTrack)
      }
    },
    localItemProgress() {
      if (!this.localLibraryItemId) return null
      return this.$store.getters['globals/getLocalMediaProgressById'](this.localLibraryItemId)
    },
    progressPercent() {
      return Math.max(Math.min(1, this.localItemProgress?.progress || 0), 0)
    },
    progressLabel() {
      return `PROGRESS \u2014 ${Math.round(this.progressPercent * 100)}%`
    },
    mediaKindLabel() {
      return this.isPodcast ? 'PODCAST EPISODE' : 'AUDIOBOOK'
    },
    totalDuration() {
      return this.audioTracks.reduce((total, track) => total + (track.duration || 0), 0)
    },
    itemMetaLine() {
      const pieces = []
      if (this.folderName) pieces.push(this.folderName)
      if (this.isPodcast) {
        pieces.push(`${this.episodes.length} ${this.episodes.length === 1 ? 'episode' : 'episodes'}`)
      } else {
        pieces.push(`${this.audioTracks.length} ${this.audioTracks.length === 1 ? 'track' : 'tracks'}`)
      }
      if (this.totalDuration) pieces.push(this.$elapsedPretty(this.totalDuration))
      pieces.push(this.$bytesPretty(this.totalLibraryItemSize))
      return pieces.filter(Boolean).join(' · ')
    },
    descriptionText() {
      return this.mediaMetadata.description || (this.libraryItemId ? `Linked to item on server ${this.liServerAddress}` : 'Stored locally on this device.')
    },
    dialogItems() {
      if (this.selectedAudioTrack || this.selectedEpisode) {
        const items = [
          {
            text: this.$strings.ButtonDeleteLocalFile,
            value: 'track-delete',
            icon: 'delete'
          }
        ]
        if (this.isPodcast && this.selectedEpisode) {
          items.unshift({
            text: this.$strings.ButtonPlayEpisode,
            value: 'play-episode',
            icon: 'play_arrow'
          })
        }
        return items
      } else {
        return [
          {
            text: this.$strings.ButtonDeleteLocalItem,
            value: 'delete',
            icon: 'delete'
          }
        ]
      }
    },
    playerIsStartingPlayback() {
      // Play has been pressed and waiting for native play response
      return this.$store.state.playerIsStartingPlayback
    },
    totalAudioSize() {
      return this.audioTracks.reduce((acc, item) => (item.metadata ? acc + item.metadata.size : acc), 0)
    },
    totalEpisodesSize() {
      return this.episodes.reduce((acc, item) => acc + item.size, 0)
    },
    totalOtherFilesSize() {
      return this.otherFiles.reduce((acc, item) => acc + item.size, 0)
    },
    totalLibraryItemSize() {
      return this.localFiles.reduce((acc, item) => acc + item.size, 0)
    }
  },
  methods: {
    draggableUpdate() {
      for (let i = 0; i < this.audioTracksCopy.length; i++) {
        var trackCopy = this.audioTracksCopy[i]
        var track = this.audioTracks[i]
        if (track.localFileId !== trackCopy.localFileId) {
          this.orderChanged = true
          return
        }
      }
      this.orderChanged = false
    },
    async saveTrackOrder() {
      var copyOfCopy = this.audioTracksCopy.map((at) => ({ ...at }))
      const payload = {
        localLibraryItemId: this.localLibraryItemId,
        tracks: copyOfCopy
      }
      var response = await this.$db.updateLocalTrackOrder(payload)
      if (response) {
        this.$toast.success('Library item updated')
        console.log('updateLocal track order response', JSON.stringify(response))
        this.localLibraryItem = response
        this.audioTracksCopy = this.audioTracks.map((at) => ({ ...at }))
      } else {
        this.$toast.info(this.$strings.MessageNoUpdatesWereNecessary)
      }
      this.orderChanged = false
    },
    showItemDialog() {
      this.selectedAudioTrack = null
      this.selectedEpisode = null
      this.showDialog = true
    },
    showTrackDialog(track) {
      if (this.isPodcast) {
        this.selectedAudioTrack = null
        this.selectedEpisode = track
      } else {
        this.selectedEpisode = null
        this.selectedAudioTrack = track
      }
      this.showDialog = true
    },
    async play() {
      if (this.playerIsStartingPlayback) return
      await this.$hapticsImpact()
      this.$store.commit('setPlayerIsStartingPlayback', this.localLibraryItemId)
      this.$eventBus.$emit('play-item', { libraryItemId: this.localLibraryItemId })
    },
    getCapImageSrc(contentUrl) {
      return Capacitor.convertFileSrc(contentUrl)
    },
    async playEpisode() {
      if (!this.selectedEpisode) return
      if (this.playerIsStartingPlayback) return
      await this.$hapticsImpact()
      this.$store.commit('setPlayerIsStartingPlayback', this.selectedEpisode.serverEpisodeId)

      this.$eventBus.$emit('play-item', {
        libraryItemId: this.localLibraryItemId,
        episodeId: this.selectedEpisode.id,
        serverLibraryItemId: this.libraryItemId,
        serverEpisodeId: this.selectedEpisode.serverEpisodeId
      })
    },
    async dialogAction(action) {
      console.log('Dialog action', action)
      await this.$hapticsImpact()

      if (action == 'delete') {
        this.deleteItem()
      } else if (action == 'track-delete') {
        if (this.isPodcast) this.deleteEpisode()
        else this.deleteTrack()
      } else if (action == 'play-episode') {
        this.playEpisode()
      }
      this.showDialog = false
    },
    getLocalFileForTrack(localFileId) {
      return this.localFiles.find((lf) => lf.id == localFileId)
    },
    async deleteEpisode() {
      if (!this.selectedEpisode) return
      var localFile = this.getLocalFileForTrack(this.selectedEpisode.audioTrack.localFileId)
      if (!localFile) {
        this.$toast.error('Audio track does not have matching local file..')
        return
      }

      let confirmMessage = `Remove local audio file "${localFile.basePath}" from your device?`
      if (this.libraryItemId) {
        confirmMessage += ' The file on the server will be unaffected.'
      }
      const { value } = await Dialog.confirm({
        title: this.$strings.HeaderConfirm,
        message: confirmMessage
      })
      if (value) {
        var res = await AbsFileSystem.deleteTrackFromItem({ id: this.localLibraryItem.id, trackLocalFileId: localFile.id, trackContentUrl: this.selectedEpisode.audioTrack.contentUrl })
        if (res && res.id) {
          this.$toast.success('Deleted track successfully')
          this.localLibraryItem = res
        } else this.$toast.error('Failed to delete')
      }
    },
    async deleteTrack() {
      if (!this.selectedAudioTrack) {
        return
      }
      var localFile = this.getLocalFileForTrack(this.selectedAudioTrack.localFileId)
      if (!localFile) {
        this.$toast.error('Audio track does not have matching local file..')
        return
      }

      let confirmMessage = `Remove local audio file "${localFile.basePath}" from your device?`
      if (this.libraryItemId) {
        confirmMessage += ' The file on the server will be unaffected.'
      }
      const { value } = await Dialog.confirm({
        title: this.$strings.HeaderConfirm,
        message: confirmMessage
      })
      if (value) {
        var res = await AbsFileSystem.deleteTrackFromItem({ id: this.localLibraryItem.id, trackLocalFileId: this.selectedAudioTrack.localFileId, trackContentUrl: this.selectedAudioTrack.contentUrl })
        if (res && res.id) {
          this.$toast.success('Deleted track successfully')
          this.localLibraryItem = res
        } else this.$toast.error('Failed to delete')
      }
    },
    async deleteItem() {
      let confirmMessage = 'Remove local files of this item from your device?'
      if (this.libraryItemId) {
        confirmMessage += ' The files on the server and your progress will be unaffected.'
      }
      const { value } = await Dialog.confirm({
        title: this.$strings.HeaderConfirm,
        message: confirmMessage
      })
      if (value) {
        var res = await AbsFileSystem.deleteItem(this.localLibraryItem)
        if (res && res.success) {
          this.$toast.success('Deleted Successfully')
          this.$router.replace(this.isIos ? '/downloads' : `/localMedia/folders/${this.folderId}`)
        } else this.$toast.error('Failed to delete')
      }
    },
    async init() {
      this.localLibraryItem = await this.$db.getLocalLibraryItem(this.localLibraryItemId)

      if (!this.localLibraryItem) {
        console.error('Failed to get local library item', this.localLibraryItemId)
        this.failed = true
        return
      }

      this.audioTracksCopy = this.audioTracks.map((at) => ({ ...at }))

      this.folderId = this.localLibraryItem.folderId
      this.folder = await this.$db.getLocalFolder(this.folderId)
    }
  },
  mounted() {
    this.init()
  }
}
</script>

<style scoped>
.bb-tv-local-item-page {
  width: 100%;
  height: 100%;
  padding: 32px 80px 80px;
  overflow: hidden;
  background: #232323;
  color: #e6edf3;
}

.bb-tv-local-item-card {
  width: 1760px;
  height: 800px;
  padding: 40px 48px;
  overflow: hidden;
  border-radius: 12px;
  background: #2f3030;
}

.bb-tv-local-item-badge {
  display: flex;
  height: 22px;
  width: max-content;
  align-items: center;
  padding: 4px 12px;
  border-radius: 4px;
  background: #383838;
  color: #1ad691;
  font-size: 11px;
  line-height: 14px;
  font-weight: 800;
  letter-spacing: 2px;
}

.bb-tv-local-item-card h1 {
  width: 980px;
  height: 50px;
  margin: 24px 0 0;
  overflow: hidden;
  color: #e6edf3;
  font-size: 40px;
  line-height: 50px;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bb-tv-local-item-meta {
  height: 21px;
  margin: 24px 0 0;
  overflow: hidden;
  color: #a0a6ac;
  font-size: 17px;
  line-height: 21px;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.bb-tv-local-item-progress-label {
  height: 15px;
  margin: 24px 0 0;
  color: #a0a6ac;
  font-size: 12px;
  line-height: 15px;
  font-weight: 800;
  letter-spacing: 2px;
}

.bb-tv-local-item-progress-track {
  display: block;
  width: 1664px;
  height: 8px;
  margin-top: 24px;
  overflow: hidden;
  border-radius: 4px;
  background: #383838;
}

.bb-tv-local-item-progress-track span {
  display: block;
  height: 100%;
  border-radius: 4px;
  background: #1ad691;
}

.bb-tv-local-item-description {
  width: 1664px;
  min-height: 24px;
  max-height: 72px;
  margin: 24px 0 0;
  overflow: hidden;
  color: #e6edf3;
  font-size: 16px;
  line-height: 24px;
}

.bb-tv-local-item-actions {
  display: flex;
  height: 46px;
  width: max-content;
  margin-top: 24px;
  gap: 16px;
}

.bb-tv-local-item-action.bb-tv-button:not(.bb-confirm-button):not(.bb-tv-add-cancel):not(.bb-tv-add-primary) {
  min-height: 46px;
  height: 46px;
  min-width: 108px;
  padding: 0 24px;
  border-radius: 6px;
  letter-spacing: 1px;
}

.bb-tv-local-item-more.bb-tv-button:not(.bb-confirm-button):not(.bb-tv-add-cancel):not(.bb-tv-add-primary) {
  min-width: 114px;
  border-width: 3px;
  border-color: #1ad691;
}

.bb-tv-local-item-file-list {
  width: 1664px;
  margin-top: 44px;
}

.bb-tv-local-item-section-heading {
  display: flex;
  height: 18px;
  align-items: center;
  justify-content: space-between;
  color: #a0a6ac;
  font-size: 12px;
  line-height: 15px;
  font-weight: 800;
  letter-spacing: 2px;
  text-transform: uppercase;
}

.bb-tv-local-item-file-row.bb-tv-list-row {
  display: flex;
  width: 1664px;
  height: 56px !important;
  min-height: 56px !important;
  margin-top: 12px;
  align-items: center;
  gap: 16px;
  padding: 0 16px;
  border: 0 !important;
  background: transparent !important;
  box-shadow: none !important;
}

.bb-tv-local-item-file-row.bb-tv-list-row:focus,
.bb-tv-local-item-file-row.bb-tv-list-row.webos-focused {
  background: #383838 !important;
  box-shadow: inset 0 0 0 2px #1ad691 !important;
}

.bb-tv-local-item-file-index {
  width: 60px;
  flex: 0 0 60px;
  color: #a0a6ac;
  font-size: 14px;
  line-height: 18px;
}

.bb-tv-local-item-file-title {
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

.bb-tv-local-item-file-meta {
  width: 180px;
  flex: 0 0 180px;
  overflow: hidden;
  color: #a0a6ac;
  font-size: 13px;
  line-height: 16px;
  text-align: right;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bb-tv-local-item-file-more {
  width: 22px;
  flex: 0 0 22px;
  color: #a0a6ac;
  font-size: 22px;
}

.bb-tv-local-item-ebook {
  display: flex;
  width: 1664px;
  height: 52px;
  margin-top: 16px;
  align-items: center;
  justify-content: space-between;
  border-radius: 8px;
  background: #383838;
  color: #e6edf3;
  padding: 0 18px;
  font-size: 14px;
}

.bb-tv-local-item-loading {
  display: flex;
  width: 1760px;
  height: 800px;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  background: #2f3030;
}

.bb-tv-local-item-loading p {
  color: #e6edf3;
  font-size: 20px;
}

.bb-tv-local-item-savebar {
  position: fixed;
  left: 0;
  display: flex;
  width: 100%;
  padding: 16px 48px;
  justify-content: flex-end;
  background: #2f3030;
  box-shadow: 0 -16px 32px rgba(0, 0, 0, 0.28);
}
</style>

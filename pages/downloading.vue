<template>
  <main class="bb-tv-downloading-page" data-testid="downloading-page">
    <h1 class="bb-tv-downloading-title" data-testid="downloading-header">{{ downloadingTitle }}</h1>

    <section v-if="activeDownloadParts.length" class="bb-tv-downloading-list" data-testid="downloading-list" aria-label="Active downloads">
      <TvListRow
        v-for="(part, index) in activeDownloadParts"
        :id="`downloading-row-${part.id || index}`"
        :key="part.id || `${part.filename}-${index}`"
        class="bb-tv-downloading-row"
        :data-testid="`downloading-row-${index + 1}`"
        :aria-label="downloadAriaLabel(part)"
        @click="openDownload(part)"
      >
        <span class="bb-tv-downloading-progress" :data-testid="`downloading-progress-${index + 1}`" aria-hidden="true">
          <span class="bb-tv-downloading-progress-value">{{ progressLabel(part) }}</span>
          <span class="bb-tv-downloading-progress-label">done</span>
        </span>

        <span class="bb-tv-downloading-main">
          <span class="bb-tv-downloading-name">{{ itemTitle(part) }}</span>
          <span class="bb-tv-downloading-author">{{ itemAuthor(part) }}</span>
          <span class="bb-tv-downloading-file">{{ fileName(part) }}</span>
          <span class="bb-tv-downloading-track" aria-hidden="true">
            <span class="bb-tv-downloading-track-fill" :style="{ width: `${normalizedProgress(part)}%` }" />
          </span>
        </span>

        <span class="bb-tv-downloading-meta">
          <span class="bb-tv-downloading-size">{{ downloadedSizeLabel(part) }}</span>
          <span class="bb-tv-downloading-eta">{{ remainingLabel(part) }}</span>
        </span>

        <span class="bb-tv-downloading-status">
          <span class="material-symbols bb-tv-downloading-status-icon" aria-hidden="true">downloading</span>
          <span>DOWNLOADING</span>
        </span>
      </TvListRow>
    </section>

    <section v-else class="bb-tv-downloading-empty" data-testid="downloading-empty" aria-label="No active downloads">
      <span class="material-symbols" aria-hidden="true">download_done</span>
      <p>No downloads in progress</p>
    </section>
  </main>
</template>

<script>
export default {
  computed: {
    downloadItems() {
      return this.$store.state.globals.itemDownloads || []
    },
    downloadItemParts() {
      const parts = []
      this.downloadItems.forEach((downloadItem) => {
        const itemParts = downloadItem.downloadItemParts || []
        itemParts.forEach((part) => {
          parts.push({
            ...part,
            downloadItem
          })
        })
      })
      return parts
    },
    activeDownloadParts() {
      return this.downloadItemParts.filter((part) => !part.completed)
    },
    totalRemainingMinutes() {
      return this.activeDownloadParts.reduce((total, part) => total + this.estimatedRemainingMinutes(part), 0)
    },
    downloadingTitle() {
      const count = this.activeDownloadParts.length
      if (!count) return 'Downloading \u2014 0 in progress'
      const remaining = this.totalRemainingMinutes ? ` \u00b7 ~${this.totalRemainingMinutes} min remaining` : ''
      return `Downloading \u2014 ${count} in progress${remaining}`
    }
  },
  methods: {
    numberValue(value, fallback = 0) {
      const number = Number(value)
      return Number.isFinite(number) ? number : fallback
    },
    parentDownload(part) {
      return part?.downloadItem || this.downloadItems.find((item) => item.id === part?.downloadItemId) || {}
    },
    itemTitle(part) {
      const parent = this.parentDownload(part)
      return (
        part?.episode?.title ||
        parent.displayTitle ||
        parent.title ||
        parent.libraryItem?.media?.metadata?.title ||
        part?.libraryItem?.media?.metadata?.title ||
        this.fileName(part).replace(/\.[^.]+$/, '') ||
        'Download'
      )
    },
    itemAuthor(part) {
      const parent = this.parentDownload(part)
      return (
        parent.author ||
        parent.displayAuthor ||
        parent.libraryItem?.media?.metadata?.authorName ||
        parent.libraryItem?.media?.metadata?.author ||
        part?.libraryItem?.media?.metadata?.authorName ||
        part?.episode?.subtitle ||
        'Audiobook'
      )
    },
    fileName(part) {
      const filename = part?.filename || part?.path || part?.localPath || ''
      return String(filename).split(/[\\/]/).pop() || 'download.part'
    },
    normalizedProgress(part) {
      const explicitProgress = this.numberValue(part?.progress, NaN)
      if (Number.isFinite(explicitProgress)) return Math.max(0, Math.min(100, explicitProgress <= 1 ? explicitProgress * 100 : explicitProgress))

      const fileSize = this.numberValue(part?.fileSize)
      const bytesDownloaded = this.numberValue(part?.bytesDownloaded)
      if (!fileSize) return 0
      return Math.max(0, Math.min(100, (bytesDownloaded / fileSize) * 100))
    },
    progressLabel(part) {
      return `${Math.round(this.normalizedProgress(part))}%`
    },
    bytesLabel(bytes) {
      if (!bytes) return '0 Bytes'
      return this.$bytesPretty(bytes, bytes >= 1024 * 1024 * 1024 ? 1 : 0)
    },
    downloadedSizeLabel(part) {
      const fileSize = this.numberValue(part?.fileSize)
      const bytesDownloaded = this.numberValue(part?.bytesDownloaded)
      if (!fileSize) return this.bytesLabel(bytesDownloaded)
      return `${this.bytesLabel(bytesDownloaded)} / ${this.bytesLabel(fileSize)}`
    },
    estimatedRemainingMinutes(part) {
      const minutes = this.numberValue(part?.remainingMinutes ?? part?.etaMinutes, NaN)
      if (Number.isFinite(minutes)) return Math.max(0, Math.round(minutes))

      const seconds = this.numberValue(part?.remainingSeconds ?? part?.etaSeconds, NaN)
      if (Number.isFinite(seconds)) return Math.max(0, Math.ceil(seconds / 60))

      return 0
    },
    remainingLabel(part) {
      const minutes = this.estimatedRemainingMinutes(part)
      if (!minutes) return `${this.progressLabel(part)} complete`
      return `~${minutes} min left`
    },
    downloadAriaLabel(part) {
      return `${this.itemTitle(part)} ${this.progressLabel(part)} downloaded, ${this.remainingLabel(part)}`
    },
    openDownload(part) {
      const parent = this.parentDownload(part)
      const libraryItemId = part?.libraryItemId || parent.libraryItemId || parent.libraryItem?.id
      const episodeId = part?.episodeId || part?.episode?.id || parent.episodeId
      if (!libraryItemId) return
      if (episodeId) this.$router.push(`/item/${libraryItemId}/${episodeId}`)
      else this.$router.push(`/item/${libraryItemId}`)
    }
  }
}
</script>

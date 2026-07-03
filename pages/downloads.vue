<template>
  <main class="bb-tv-downloads-page" data-testid="downloads-page">
    <h1 class="bb-tv-downloads-title" data-testid="downloads-header">{{ downloadsTitle }}</h1>

    <section v-if="localLibraryItems.length" class="bb-tv-downloads-list" data-testid="downloads-list" aria-label="Downloaded media">
      <TvListRow
        v-for="(mediaItem, index) in localLibraryItems"
        :id="`download-row-${mediaItem.id}`"
        :key="mediaItem.id"
        class="bb-tv-download-row"
        :data-testid="`downloads-row-${index + 1}`"
        @click="openItem(mediaItem)"
      >
        <span class="bb-tv-download-cover" :style="{ backgroundColor: coverColor(mediaItem, index) }">
          <img v-if="mediaItem.coverPathSrc" :src="mediaItem.coverPathSrc" :alt="`${itemTitle(mediaItem)} cover`" />
        </span>
        <span class="bb-tv-download-main">
          <span class="bb-tv-download-name">{{ itemTitle(mediaItem) }}</span>
          <span class="bb-tv-download-author">{{ itemAuthor(mediaItem) }}</span>
        </span>
        <span class="bb-tv-download-meta">
          <span class="bb-tv-download-size">{{ itemSizeLabel(mediaItem) }}</span>
          <span class="bb-tv-download-date">{{ itemDateLabel(mediaItem) }}</span>
        </span>
        <span class="bb-tv-download-status" :aria-label="`${itemTitle(mediaItem)} downloaded`">
          <span class="material-symbols bb-tv-download-status-icon" aria-hidden="true">download_done</span>
          <span>DOWNLOADED</span>
        </span>
      </TvListRow>
    </section>

    <section v-else class="bb-tv-downloads-empty" data-testid="downloads-empty" aria-label="No downloads">
      <span class="material-symbols" aria-hidden="true">download_done</span>
      <p>No downloads yet</p>
    </section>
  </main>
</template>

<script>
import { Capacitor } from '@capacitor/core'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const COVER_COLORS = ['#1a2e4a', '#3a2018', '#43321b', '#183634', '#2f2947', '#3f283b', '#213820', '#40312f']

export default {
  data() {
    return {
      localLibraryItems: []
    }
  },
  computed: {
    totalDownloadSize() {
      return this.localLibraryItems.reduce((acc, item) => acc + (item.size || this.getSize(item)), 0)
    },
    totalDownloadSizeLabel() {
      return this.$bytesPretty(this.totalDownloadSize, 1)
    },
    downloadsTitle() {
      const count = this.localLibraryItems.length
      return `Downloaded \u2014 ${count} ${count === 1 ? 'item' : 'items'} \u00b7 ${this.totalDownloadSizeLabel} total`
    }
  },
  methods: {
    getSize(item) {
      if (!item || !item.localFiles) return item?.size || 0
      let size = 0
      for (let i = 0; i < item.localFiles.length; i++) {
        size += item.localFiles[i].size
      }
      return size
    },
    itemTitle(item) {
      return item?.media?.metadata?.title || item?.title || 'Downloaded item'
    },
    itemAuthor(item) {
      return item?.media?.metadata?.authorName || item?.media?.metadata?.author || item?.media?.metadata?.artistName || 'Unknown author'
    },
    itemSizeLabel(item) {
      const size = item?.size || this.getSize(item)
      if (!size) return '0 Bytes'
      return this.$bytesPretty(size, size >= 1024 * 1024 * 1024 ? 1 : 0)
    },
    itemDateLabel(item) {
      const timestamp = item?.downloadedAt || item?.completedAt || item?.updatedAt || item?.addedAt
      if (!timestamp) return ''
      const date = new Date(timestamp)
      if (isNaN(date.getTime())) return ''
      return `${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}`
    },
    coverColor(item, index) {
      return item?.accentColor || COVER_COLORS[index % COVER_COLORS.length]
    },
    normalizeLocalItem(item) {
      return {
        ...item,
        size: this.getSize(item),
        coverPathSrc: item.coverContentUrl ? Capacitor.convertFileSrc(item.coverContentUrl) : item.coverPathSrc || null
      }
    },
    openItem(item) {
      if (!item?.id) return
      this.$router.push(`/localMedia/item/${item.id}`)
    },
    newLocalLibraryItem(item) {
      if (!item) return
      const itemIndex = this.localLibraryItems.findIndex((li) => li.id === item.id)
      const newItemObj = this.normalizeLocalItem(item)
      if (itemIndex >= 0) {
        this.localLibraryItems.splice(itemIndex, 1, newItemObj)
      } else {
        this.localLibraryItems.push(newItemObj)
      }
    },
    async init() {
      var items = (await this.$db.getLocalLibraryItems()) || []
      this.localLibraryItems = items.map((lmi) => this.normalizeLocalItem(lmi))
    }
  },
  mounted() {
    this.$eventBus.$on('new-local-library-item', this.newLocalLibraryItem)
    this.init()
  },
  beforeDestroy() {
    this.$eventBus.$off('new-local-library-item', this.newLocalLibraryItem)
  }
}
</script>

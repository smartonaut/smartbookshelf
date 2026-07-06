<template>
  <div class="bb-tv-local-folder-page">
    <header class="bb-tv-local-folder-header">
      <div>
        <h1 data-testid="local-folder-title">{{ folderName || $strings.HeaderLocalFolders }}</h1>
        <p data-testid="local-folder-summary">{{ folderSummary }}</p>
      </div>
      <button v-if="dialogItems.length" type="button" class="bb-tv-local-folder-more" aria-label="Folder options" data-focusable data-testid="local-folder-more" @click="showDialog = true">
        <span class="material-symbols">more_horiz</span>
      </button>
    </header>

    <div v-if="localLibraryItems.length" class="bb-tv-local-item-grid" data-testid="local-folder-item-grid">
      <nuxt-link
        v-for="(localLibraryItem, index) in localLibraryItems"
        :key="localLibraryItem.id"
        :to="`/localMedia/item/${localLibraryItem.id}`"
        class="bb-tv-local-library-card"
        data-focusable
        :data-testid="`local-folder-item-card-${index + 1}`"
      >
        <span class="bb-tv-local-library-cover" aria-hidden="true">
          <img v-if="localLibraryItem.coverPathSrc" :src="localLibraryItem.coverPathSrc" alt="" />
          <span v-else class="material-symbols fill">{{ mediaType === 'podcast' ? 'podcasts' : 'menu_book' }}</span>
        </span>
        <span class="bb-tv-local-library-copy">
          <span class="bb-tv-local-library-name">{{ localLibraryItem.media.metadata.title }}</span>
          <span class="bb-tv-local-library-meta">{{ getLocalLibraryItemSubText(localLibraryItem) }}</span>
        </span>
        <span class="material-symbols bb-tv-local-library-chevron" aria-hidden="true">chevron_right</span>
      </nuxt-link>
    </div>

    <div v-else class="bb-tv-local-folder-empty" data-testid="local-folder-empty">
      <span class="material-symbols" aria-hidden="true">library_books</span>
      <p>{{ $strings.MessageNoDownloadsInProgress || 'No local items in this folder' }}</p>
    </div>

    <modals-dialog v-model="showDialog" :items="dialogItems" @action="dialogAction" />
  </div>
</template>

<script>
import { Capacitor } from '@capacitor/core'
import { Dialog } from '@capacitor/dialog'
import { AbsFileSystem } from '@/plugins/webos'

export default {
  asyncData({ params, query }) {
    return {
      folderId: params.id
    }
  },
  data() {
    return {
      localLibraryItems: [],
      folder: null,
      removingFolder: false,
      showDialog: false
    }
  },
  computed: {
    folderName() {
      return this.folder?.name || null
    },
    mediaType() {
      return this.folder?.mediaType
    },
    folderSummary() {
      const itemLabel = this.localLibraryItems.length === 1 ? 'item' : 'items'
      const typeLabel = this.mediaType === 'podcast' ? 'Podcasts' : 'Audiobooks'
      const size = this.totalFolderSize ? `${this.$bytesPretty(this.totalFolderSize)} total` : typeLabel
      return `${this.localLibraryItems.length} ${itemLabel} · ${size}`
    },
    totalFolderSize() {
      return this.localLibraryItems.reduce((total, item) => {
        const files = item.localFiles || []
        return total + files.reduce((sum, file) => sum + (file.size || 0), 0)
      }, 0)
    },
    isInternalStorage() {
      return this.folder?.id.startsWith('internal-')
    },
    dialogItems() {
      if (this.isInternalStorage) return []
      const items = []
      items.push({
        text: this.$strings.ButtonRemove,
        value: 'remove'
      })
      return items
    }
  },
  methods: {
    getLocalLibraryItemSubText(localLibraryItem) {
      if (!localLibraryItem) return ''
      if (localLibraryItem.mediaType == 'book') {
        const txts = []
        if (localLibraryItem.media.ebookFile) {
          txts.push(`${localLibraryItem.media.ebookFile.ebookFormat} ${this.$strings.LabelEbook}`)
        }
        if (localLibraryItem.media.tracks?.length) {
          txts.push(`${localLibraryItem.media.tracks.length} ${this.$strings.LabelTracks}`)
        }
        return txts.join(' • ')
      } else {
        return `${localLibraryItem.media.episodes?.length || 0} ${this.$strings.HeaderEpisodes}`
      }
    },
    dialogAction(action) {
      console.log('Dialog action', action)
      if (action == 'remove') {
        this.removeFolder()
      }
      this.showDialog = false
    },
    async removeFolder() {
      var deleteMessage = 'Are you sure you want to remove this folder? (does not delete anything in your file system)'
      if (this.localLibraryItems.length) {
        deleteMessage = `Are you sure you want to remove this folder and ${this.localLibraryItems.length} items? (does not delete anything in your file system)`
      }
      const { value } = await Dialog.confirm({
        title: this.$strings.HeaderConfirm,
        message: deleteMessage
      })
      if (value) {
        this.removingFolder = true
        await AbsFileSystem.removeFolder({ folderId: this.folderId })
        this.removingFolder = false
        this.$router.replace('/localMedia/folders')
      }
    },
    async init() {
      var folder = await this.$db.getLocalFolder(this.folderId)
      this.folder = folder

      var items = (await this.$db.getLocalLibraryItemsInFolder(this.folderId)) || []
      console.log('Init folder', this.folderId, items)
      this.localLibraryItems = items.map((lmi) => {
        console.log('Local library item', JSON.stringify(lmi))
        return {
          ...lmi,
          coverPathSrc: lmi.coverContentUrl ? Capacitor.convertFileSrc(lmi.coverContentUrl) : null
        }
      })
    },
    newLocalLibraryItem(item) {
      if (item.folderId == this.folderId) {
        console.log('New local library item', item.id)
        if (this.localLibraryItems.find((li) => li.id == item.id)) {
          console.warn('Item already added', item.id)
          return
        }

        var _item = {
          ...item,
          coverPathSrc: item.coverContentUrl ? Capacitor.convertFileSrc(item.coverContentUrl) : null
        }
        this.localLibraryItems.push(_item)
      }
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

<style scoped>
.bb-tv-local-folder-page {
  width: 100%;
  height: 100%;
  padding: 32px 48px 80px;
  overflow: hidden;
  background: #232323;
  color: #e6edf3;
}

.bb-tv-local-folder-header {
  display: flex;
  width: 1824px;
  height: 60px;
  align-items: flex-start;
  justify-content: space-between;
}

.bb-tv-local-folder-header h1 {
  width: 520px;
  height: 30px;
  margin: 0;
  overflow: hidden;
  color: #e6edf3;
  font-size: 24px;
  line-height: 30px;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bb-tv-local-folder-header p {
  height: 18px;
  margin: 12px 0 0;
  color: #a0a6ac;
  font-size: 14px;
  line-height: 18px;
}

.bb-tv-local-folder-more {
  display: flex;
  width: 50px;
  height: 42px;
  align-items: center;
  justify-content: center;
  border-radius: 20px;
  background: #2f3030;
  color: #e6edf3;
  outline: none;
}

.bb-tv-local-folder-more .material-symbols {
  font-size: 22px;
}

.bb-tv-local-item-grid {
  display: grid;
  width: 1824px;
  height: 800px;
  margin-top: 32px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  grid-auto-rows: 140px;
  gap: 20px;
  overflow-y: auto;
  scrollbar-width: none;
}

.bb-tv-local-item-grid::-webkit-scrollbar {
  display: none;
}

.bb-tv-local-library-card {
  display: flex;
  width: 100%;
  height: 140px;
  align-items: center;
  gap: 20px;
  padding: 24px;
  border-radius: 8px;
  background: #2f3030;
  color: #e6edf3;
  outline: none;
  overflow: hidden;
}

.bb-tv-local-library-cover {
  display: flex;
  width: 80px;
  height: 80px;
  flex: 0 0 80px;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-radius: 8px;
  background: linear-gradient(135deg, #1aa58e, #125d70);
  color: rgba(255, 255, 255, 0.9);
}

.bb-tv-local-library-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.bb-tv-local-library-cover .material-symbols {
  font-size: 40px;
}

.bb-tv-local-library-copy {
  display: flex;
  min-width: 0;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 4px;
}

.bb-tv-local-library-name {
  overflow: hidden;
  color: #e6edf3;
  font-size: 22px;
  line-height: 28px;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bb-tv-local-library-meta {
  overflow: hidden;
  color: #a0a6ac;
  font-size: 14px;
  line-height: 18px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bb-tv-local-library-chevron {
  width: 32px;
  flex: 0 0 32px;
  color: #a0a6ac;
  font-size: 32px;
  line-height: 38px;
}

.bb-tv-local-library-card:focus,
.bb-tv-local-library-card.webos-focused,
.bb-tv-local-folder-more:focus,
.bb-tv-local-folder-more.webos-focused {
  box-shadow: inset 0 0 0 3px #1ad691, 0 0 0 5px rgba(26, 214, 145, 0.18);
  transform: none !important;
}

.bb-tv-local-folder-empty {
  display: flex;
  width: 1824px;
  height: 220px;
  margin-top: 32px;
  align-items: center;
  justify-content: center;
  gap: 16px;
  border-radius: 8px;
  background: #2f3030;
  color: #a0a6ac;
}

.bb-tv-local-folder-empty .material-symbols {
  font-size: 32px;
}

.bb-tv-local-folder-empty p {
  margin: 0;
  font-size: 18px;
  line-height: 23px;
}
</style>

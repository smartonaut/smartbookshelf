<template>
  <div class="bb-tv-local-media-page">
    <header class="bb-tv-local-media-header">
      <div>
        <h1 data-testid="local-media-title">Downloaded Folders</h1>
        <p data-testid="local-media-summary">{{ localFoldersSummary }}</p>
      </div>
    </header>

    <div v-if="!isIos && localFolders.length" class="bb-tv-local-folder-grid" data-testid="local-folder-grid">
      <nuxt-link
        v-for="(folder, index) in localFolders"
        :key="folder.id"
        :to="`/localMedia/folders/${folder.id}`"
        class="bb-tv-local-folder-card"
        data-focusable
        :data-testid="`local-folder-card-${index + 1}`"
      >
        <span class="bb-tv-local-folder-swatch" :style="{ backgroundColor: folderAccentColor(folder, index) }" aria-hidden="true">
          <span class="material-symbols fill">folder</span>
        </span>
        <span class="bb-tv-local-folder-copy">
          <span class="bb-tv-local-folder-name">{{ folder.name }}</span>
          <span class="bb-tv-local-folder-meta">{{ folderSummary(folder) }}</span>
        </span>
        <span class="material-symbols bb-tv-local-folder-chevron" aria-hidden="true">chevron_right</span>
      </nuxt-link>

      <button
        v-if="showFolderControls"
        type="button"
        class="bb-tv-local-folder-card bb-tv-local-folder-card-action"
        data-focusable
        data-testid="local-folder-add-card"
        @click="selectFolder"
      >
        <span class="bb-tv-local-folder-swatch bb-tv-local-folder-swatch-add" aria-hidden="true">
          <span class="material-symbols">add</span>
        </span>
        <span class="bb-tv-local-folder-copy">
          <span class="bb-tv-local-folder-name">{{ $strings.ButtonNewFolder }}</span>
          <span class="bb-tv-local-folder-meta">{{ newFolderMediaTypeLabel }}</span>
        </span>
        <span class="material-symbols bb-tv-local-folder-chevron" aria-hidden="true">chevron_right</span>
      </button>
    </div>

    <div v-else class="bb-tv-local-media-empty" data-testid="local-folder-empty">
      <span class="material-symbols" aria-hidden="true">folder_off</span>
      <p>{{ $strings.MessageNoMediaFolders }}</p>
      <tv-button v-if="showFolderControls" variant="primary" icon="add" data-testid="local-folder-empty-add" @click="selectFolder">
        {{ $strings.ButtonNewFolder }}
      </tv-button>
    </div>
  </div>
</template>

<script>
import { AbsFileSystem } from '@/plugins/webos'

export default {
  data() {
    return {
      localFolders: [],
      localLibraryItems: [],
      newFolderMediaType: 'book',
      mediaTypeItems: [
        {
          value: 'book',
          text: this.$strings.LabelBooks
        },
        {
          value: 'podcast',
          text: this.$strings.LabelPodcasts
        }
      ],
      syncing: false,
      isAndroid10OrBelow: false,
      overrideFolderRestriction: false
    }
  },
  computed: {
    isIos() {
      return this.$platform === 'ios'
    },
    totalLocalMediaSize() {
      return this.localLibraryItems.reduce((total, item) => {
        const files = item.localFiles || []
        return total + files.reduce((sum, file) => sum + (file.size || 0), 0)
      }, 0)
    },
    localFoldersSummary() {
      const folderLabel = this.localFolders.length === 1 ? 'folder' : 'folders'
      const total = this.totalLocalMediaSize ? `${this.$bytesPretty(this.totalLocalMediaSize)} total` : 'No downloads yet'
      return `${this.localFolders.length} ${folderLabel} · ${total}`
    },
    showFolderControls() {
      return !this.isAndroid10OrBelow || this.overrideFolderRestriction
    },
    newFolderMediaTypeLabel() {
      const selected = this.mediaTypeItems.find((item) => item.value === this.newFolderMediaType)
      return selected ? selected.text : this.$strings.LabelSelectMediaType
    }
  },
  methods: {
    async selectFolder() {
      if (!this.newFolderMediaType) {
        return this.$toast.error('Must select a media type')
      }
      var folderObj = await AbsFileSystem.selectFolder({ mediaType: this.newFolderMediaType })
      if (!folderObj) return
      if (folderObj.error) {
        return this.$toast.error(`Error: ${folderObj.error || 'Unknown Error'}`)
      }

      const indexOfExisting = this.localFolders.findIndex((lf) => lf.id == folderObj.id)
      if (indexOfExisting >= 0) {
        this.localFolders.splice(indexOfExisting, 1, folderObj)
      } else {
        this.localFolders.push(folderObj)
      }

      const permissionsGood = await AbsFileSystem.checkFolderPermissions({ folderUrl: folderObj.contentUrl })

      if (!permissionsGood) {
        this.$toast.error('Folder permissions failed')
        return
      } else {
        this.$toast.success('Folder permission success')
      }
    },
    folderItems(folder) {
      return this.localLibraryItems.filter((item) => item.folderId === folder.id)
    },
    folderSize(folder) {
      return this.folderItems(folder).reduce((total, item) => {
        const files = item.localFiles || []
        return total + files.reduce((sum, file) => sum + (file.size || 0), 0)
      }, 0)
    },
    folderSummary(folder) {
      const count = this.folderItems(folder).length
      const itemLabel = count === 1 ? 'item' : 'items'
      const size = this.folderSize(folder)
      const mediaLabel = folder.mediaType === 'podcast' ? 'Podcasts' : folder.mediaType === 'ebook' ? 'Ebooks' : 'Audiobooks'
      return `${count} ${itemLabel} · ${size ? this.$bytesPretty(size) : mediaLabel}`
    },
    folderAccentColor(folder, index) {
      if (folder.mediaType === 'podcast') return '#399cdb'
      if (folder.mediaType === 'ebook') return '#e87e1d'
      return ['#1aa58e', '#20bea3', '#ef483d', '#1ad691'][index % 4]
    },
    async init() {
      const androidSdkVersion = await this.$getAndroidSDKVersion()
      this.isAndroid10OrBelow = !!androidSdkVersion && androidSdkVersion <= 29
      console.log(`androidSdkVersion=${androidSdkVersion}, isAndroid10OrBelow=${this.isAndroid10OrBelow}`)

      this.localFolders = (await this.$db.getLocalFolders()) || []
      this.localLibraryItems = await this.$db.getLocalLibraryItems()
    }
  },
  mounted() {
    this.init()
  }
}
</script>

<style scoped>
.bb-tv-local-media-page {
  width: 100%;
  height: 100%;
  padding: 32px 48px 80px;
  overflow: hidden;
  background: #232323;
  color: #e6edf3;
}

.bb-tv-local-media-header {
  display: flex;
  width: 1824px;
  height: 60px;
  align-items: flex-start;
  justify-content: space-between;
}

.bb-tv-local-media-header h1 {
  width: 217px;
  height: 30px;
  margin: 0;
  color: #e6edf3;
  font-size: 24px;
  line-height: 30px;
  font-weight: 700;
  letter-spacing: 0;
}

.bb-tv-local-media-header p {
  height: 18px;
  margin: 12px 0 0;
  color: #a0a6ac;
  font-size: 14px;
  line-height: 18px;
  font-weight: 400;
}

.bb-tv-local-folder-grid {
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

.bb-tv-local-folder-grid::-webkit-scrollbar {
  display: none;
}

.bb-tv-local-folder-card {
  display: flex;
  width: 100%;
  height: 140px;
  align-items: center;
  gap: 20px;
  padding: 24px;
  border: 0;
  border-radius: 8px;
  background: #2f3030;
  color: #e6edf3;
  outline: none;
  text-align: left;
  overflow: hidden;
}

.bb-tv-local-folder-card-action {
  cursor: pointer;
}

.bb-tv-local-folder-swatch {
  display: flex;
  width: 80px;
  height: 80px;
  flex: 0 0 80px;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  color: rgba(255, 255, 255, 0.9);
}

.bb-tv-local-folder-swatch .material-symbols {
  font-size: 38px;
}

.bb-tv-local-folder-swatch-add {
  background: #383838;
  color: #1ad691;
}

.bb-tv-local-folder-copy {
  display: flex;
  min-width: 0;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 4px;
}

.bb-tv-local-folder-name {
  overflow: hidden;
  color: #e6edf3;
  font-size: 22px;
  line-height: 28px;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bb-tv-local-folder-meta {
  overflow: hidden;
  color: #a0a6ac;
  font-size: 14px;
  line-height: 18px;
  font-weight: 400;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bb-tv-local-folder-chevron {
  width: 32px;
  flex: 0 0 32px;
  color: #a0a6ac;
  font-size: 32px;
  line-height: 38px;
}

.bb-tv-local-folder-card:focus,
.bb-tv-local-folder-card.webos-focused {
  box-shadow: inset 0 0 0 3px #1ad691, 0 0 0 5px rgba(26, 214, 145, 0.18);
  transform: none !important;
}

.bb-tv-local-media-empty {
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

.bb-tv-local-media-empty .material-symbols {
  font-size: 32px;
}

.bb-tv-local-media-empty p {
  margin: 0;
  font-size: 18px;
  line-height: 23px;
}
</style>

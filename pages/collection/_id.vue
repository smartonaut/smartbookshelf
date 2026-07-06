<template>
  <div class="w-full h-full bb-tv-collection-detail">
    <header class="bb-tv-collection-detail-header" data-testid="collection-detail-header">
      <h1 data-testid="collection-detail-title">{{ collectionName }}</h1>
      <p data-testid="collection-detail-meta">{{ collectionMeta }}</p>
    </header>

    <section
      v-for="(shelf, shelfIndex) in collectionShelves"
      :key="shelf.id"
      class="bb-tv-collection-shelf"
      :data-testid="`collection-shelf-${shelfIndex + 1}`"
      :aria-label="shelf.label"
    >
      <button
        v-for="(book, bookIndex) in shelf.books"
        :key="book.id"
        type="button"
        class="bb-tv-collection-cover"
        :data-testid="`collection-cover-${shelf.startIndex + bookIndex + 1}`"
        :data-tv-initial-focus="shelfIndex === 0 && bookIndex === 0 ? 'true' : undefined"
        :style="coverStyle(book, shelf.startIndex + bookIndex)"
        @click="openBook(book)"
      >
        <span class="bb-tv-collection-cover-title">{{ bookTitle(book) }}</span>
        <span class="bb-tv-collection-cover-author">{{ bookAuthor(book) }}</span>
      </button>

      <div
        class="bb-tv-collection-shelf-label"
        :class="`bb-tv-collection-shelf-label-${shelfIndex + 1}`"
        :data-testid="`collection-shelf-label-${shelfIndex + 1}`"
      >
        {{ shelf.label }}
      </div>
    </section>

    <div v-show="processingRemove" class="absolute top-0 left-0 w-full h-full z-10 bg-black bg-opacity-40 flex items-center justify-center">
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

    var collection = await app.$nativeHttp.get(`/api/collections/${params.id}`).catch((error) => {
      console.error('Failed', error)
      return false
    })

    if (!collection) {
      return redirect('/bookshelf')
    }

    // Lookup matching local items and attach to collection items
    if (collection.books.length) {
      const localLibraryItems = (await app.$db.getLocalLibraryItems('book')) || []
      if (localLibraryItems.length) {
        collection.books.forEach((collectionItem) => {
          const matchingLocalLibraryItem = localLibraryItems.find((lli) => lli.libraryItemId === collectionItem.id)
          if (!matchingLocalLibraryItem) return
          collectionItem.localLibraryItem = matchingLocalLibraryItem
        })
      }
    }

    return {
      collection
    }
  },
  data() {
    return {
      mediaIdStartingPlayback: null,
      processingRemove: false
    }
  },
  computed: {
    bookCoverAspectRatio() {
      return this.$store.getters['libraries/getBookCoverAspectRatio']
    },
    bookItems() {
      return this.collection.books || []
    },
    collectionName() {
      return this.collection.name || ''
    },
    collectionMeta() {
      if (this.collection.metaLabel) return this.collection.metaLabel
      const count = this.collection.numBooks || this.bookItems.length
      const noun = count === 1 ? 'book' : 'books'
      return `${this.$formatNumber(count)} ${noun}${this.collection.updatedLabel ? ` · ${this.collection.updatedLabel}` : ''}`
    },
    collectionShelves() {
      return [
        {
          id: 'featured',
          label: 'CURATED COLLECTION',
          startIndex: 0,
          books: this.bookItems.slice(0, 8)
        },
        {
          id: 'recent',
          label: 'RECENTLY ADDED',
          startIndex: 8,
          books: this.bookItems.slice(8, 16)
        }
      ].filter((shelf) => shelf.books.length)
    },
    description() {
      return this.collection.description || ''
    },
    playableItems() {
      return this.bookItems.filter((book) => {
        return !book.isMissing && !book.isInvalid && book.media.tracks.length
      })
    },
    playerIsPlaying() {
      return this.$store.state.playerIsPlaying && this.isOpenInPlayer
    },
    isOpenInPlayer() {
      return !!this.playableItems.find((i) => {
        if (i.localLibraryItem && this.$store.getters['getIsMediaStreaming'](i.localLibraryItem.id)) return true
        return this.$store.getters['getIsMediaStreaming'](i.id)
      })
    },
    playerIsStartingPlayback() {
      // Play has been pressed and waiting for native play response
      return this.$store.state.playerIsStartingPlayback
    },
    playerIsStartingForThisMedia() {
      if (!this.mediaIdStartingPlayback) return false
      const mediaId = this.$store.state.playerStartingPlaybackMediaId
      return mediaId === this.mediaIdStartingPlayback
    },
    showPlayButton() {
      return this.playableItems.length
    }
  },
  methods: {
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
      const nextBookNotRead = this.playableItems.find((pb) => {
        const prog = this.$store.getters['user/getUserMediaProgress'](pb.id)
        return !prog?.isFinished
      })
      if (nextBookNotRead) {
        this.mediaIdStartingPlayback = nextBookNotRead.id
        this.$store.commit('setPlayerIsStartingPlayback', nextBookNotRead.id)

        if (nextBookNotRead.localLibraryItem) {
          this.$eventBus.$emit('play-item', { libraryItemId: nextBookNotRead.localLibraryItem.id, serverLibraryItemId: nextBookNotRead.id })
        } else {
          this.$eventBus.$emit('play-item', { libraryItemId: nextBookNotRead.id })
        }
      }
    },
    bookTitle(book) {
      return book?.media?.metadata?.title || book?.title || ''
    },
    bookAuthor(book) {
      return book?.media?.metadata?.authorName || book?.media?.metadata?.author || book?.author || ''
    },
    coverStyle(book, index) {
      const color = book?.coverColor || ['#31556f', '#6a3f65', '#876c3f', '#2f625b', '#5c4b82', '#783e43', '#4f6350', '#36516f'][index % 8]
      return { '--cover-color': color }
    },
    openBook(book) {
      if (book?.id) this.$router.push(`/item/${book.id}`)
    }
  },
  mounted() {}
}
</script>

<style>
html[data-platform='webos'] .bb-tv-collection-detail,
html[data-platform='tizen'] .bb-tv-collection-detail {
  box-sizing: border-box;
  overflow-y: auto;
  overflow-x: hidden;
  width: 100%;
  height: 100%;
  padding: 32px 48px 0;
  background: #232323;
  color: #e6edf3;
}

html[data-platform='webos'] .bb-tv-collection-detail-header,
html[data-platform='tizen'] .bb-tv-collection-detail-header {
  width: 1824px;
  height: 80px;
}

html[data-platform='webos'] .bb-tv-collection-detail-header h1,
html[data-platform='tizen'] .bb-tv-collection-detail-header h1 {
  width: max-content;
  min-width: 188px;
  height: 40px;
  margin: 0;
  color: #e6edf3;
  font-size: 32px;
  font-weight: 700;
  letter-spacing: 0;
  line-height: 40px;
}

html[data-platform='webos'] .bb-tv-collection-detail-header p,
html[data-platform='tizen'] .bb-tv-collection-detail-header p {
  width: max-content;
  min-width: 180px;
  height: 20px;
  margin: 8px 0 0;
  color: #a0a6ac;
  font-size: 16px;
  font-weight: 400;
  letter-spacing: 0;
  line-height: 20px;
}

html[data-platform='webos'] .bb-tv-collection-shelf,
html[data-platform='tizen'] .bb-tv-collection-shelf {
  position: relative;
  box-sizing: border-box;
  display: flex;
  width: 1824px;
  height: 340px;
  margin-top: 24px;
  padding: 24px 16px 0;
  gap: 80px;
  border-radius: 8px;
  background: #262727;
}

html[data-platform='webos'] .bb-tv-collection-shelf + .bb-tv-collection-shelf,
html[data-platform='tizen'] .bb-tv-collection-shelf + .bb-tv-collection-shelf {
  margin-top: 40px;
}

html[data-platform='webos'] .bb-tv-collection-cover,
html[data-platform='tizen'] .bb-tv-collection-cover {
  position: relative;
  box-sizing: border-box;
  overflow: hidden;
  width: 140px;
  height: 220px;
  flex: 0 0 140px;
  padding: 16px 12px;
  border: 0;
  border-radius: 2px;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.16), rgba(255, 255, 255, 0) 32%),
    linear-gradient(135deg, var(--cover-color), #171818 74%);
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.32);
  color: #f6f7f8;
  text-align: left;
  transform: none !important;
}

html[data-platform='webos'] .bb-tv-collection-cover::before,
html[data-platform='tizen'] .bb-tv-collection-cover::before {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: 10px;
  background: rgba(0, 0, 0, 0.22);
  content: '';
}

html[data-platform='webos'] .bb-tv-collection-cover:focus,
html[data-platform='webos'] .bb-tv-collection-cover.webos-focused,
html[data-platform='tizen'] .bb-tv-collection-cover:focus,
html[data-platform='tizen'] .bb-tv-collection-cover.webos-focused {
  box-shadow: 0 0 0 4px #1ad691, 0 14px 28px rgba(0, 0, 0, 0.38);
}

html[data-platform='webos'] .bb-tv-collection-cover-title,
html[data-platform='tizen'] .bb-tv-collection-cover-title {
  position: relative;
  z-index: 1;
  display: block;
  overflow: hidden;
  max-height: 92px;
  margin-top: 72px;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 0;
  line-height: 23px;
}

html[data-platform='webos'] .bb-tv-collection-cover-author,
html[data-platform='tizen'] .bb-tv-collection-cover-author {
  position: absolute;
  z-index: 1;
  right: 12px;
  bottom: 14px;
  left: 12px;
  overflow: hidden;
  color: rgba(246, 247, 248, 0.82);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0;
  line-height: 16px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

html[data-platform='webos'] .bb-tv-collection-shelf-label,
html[data-platform='tizen'] .bb-tv-collection-shelf-label {
  position: absolute;
  bottom: 6px;
  left: 12px;
  box-sizing: border-box;
  height: 22px;
  padding: 3px 10px 0;
  border-radius: 4px;
  background: #343535;
  color: #a0a6ac;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0;
  line-height: 16px;
  white-space: nowrap;
}

html[data-platform='webos'] .bb-tv-collection-shelf-label-1,
html[data-platform='tizen'] .bb-tv-collection-shelf-label-1 {
  width: 175px;
}

html[data-platform='webos'] .bb-tv-collection-shelf-label-2,
html[data-platform='tizen'] .bb-tv-collection-shelf-label-2 {
  width: 142px;
}
</style>

<template>
  <main id="bookshelf" class="bb-tv-authors-page" data-testid="authors-page">
    <section v-if="loading" class="bb-tv-authors-state" data-testid="authors-loading" aria-label="Loading authors">
      Loading authors
    </section>

    <section v-else-if="authors.length" class="bb-tv-authors-grid" data-testid="authors-grid" aria-label="Authors">
      <cards-tv-author-card
        v-for="(author, index) in authors"
        :key="author.id"
        :author="author"
        :index="index"
        :data-testid="`authors-card-${index + 1}`"
      />
    </section>

    <section v-else class="bb-tv-authors-state" data-testid="authors-empty" aria-label="No authors">
      No authors found
    </section>
  </main>
</template>

<script>
export default {
  data() {
    return {
      loading: true,
      authors: [],
      loadedLibraryId: null
    }
  },
  computed: {
    currentLibraryId() {
      return this.$store.state.libraries.currentLibraryId
    }
  },
  methods: {
    async init() {
      if (!this.currentLibraryId) {
        return
      }
      this.loading = true
      this.loadedLibraryId = this.currentLibraryId
      this.authors = await this.$nativeHttp
        .get(`/api/libraries/${this.currentLibraryId}/authors`)
        .then((response) => response.authors)
        .catch((error) => {
          console.error('Failed to load authors', error)
          return []
        })
      this.$eventBus.$emit('bookshelf-total-entities', this.authors.length)
      this.loading = false
    },
    authorAdded(author) {
      if (!this.authors.some((au) => au.id === author.id)) {
        this.authors.push(author)
        this.$eventBus.$emit('bookshelf-total-entities', this.authors.length)
      }
    },
    authorUpdated(author) {
      this.authors = this.authors.map((au) => {
        if (au.id === author.id) {
          return author
        }
        return au
      })
    },
    authorRemoved(author) {
      this.authors = this.authors.filter((au) => au.id !== author.id)
      this.$eventBus.$emit('bookshelf-total-entities', this.authors.length)
    },
    libraryChanged(libraryId) {
      if (libraryId !== this.loadedLibraryId) {
        if (this.$store.getters['libraries/getCurrentLibraryMediaType'] === 'book') {
          this.init()
        } else {
          this.$router.replace('/bookshelf')
        }
      }
    }
  },
  mounted() {
    this.init()
    this.$socket.$on('author_added', this.authorAdded)
    this.$socket.$on('author_updated', this.authorUpdated)
    this.$socket.$on('author_removed', this.authorRemoved)
    this.$eventBus.$on('library-changed', this.libraryChanged)
  },
  beforeDestroy() {
    this.$socket.$off('author_added', this.authorAdded)
    this.$socket.$off('author_updated', this.authorUpdated)
    this.$socket.$off('author_removed', this.authorRemoved)
    this.$eventBus.$off('library-changed', this.libraryChanged)
  }
}
</script>

<style scoped>
.bb-tv-authors-page {
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 0 48px 44px;
  background: #232323;
  color: #e6edf3;
}

.bb-tv-authors-grid {
  display: grid;
  width: 1824px;
  height: 880px;
  grid-template-columns: repeat(7, 246px);
  grid-auto-rows: 280px;
  align-content: start;
  gap: 16px;
  overflow-y: auto;
  scrollbar-width: none;
}

.bb-tv-authors-grid::-webkit-scrollbar {
  display: none;
}

.bb-tv-authors-state {
  display: flex;
  width: 1824px;
  height: 220px;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  background: #2f3030;
  color: #aab0b6;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 0;
  line-height: 24px;
}

@media (max-width: 1919px) {
  .bb-tv-authors-page {
    padding-right: 32px;
    padding-left: 32px;
  }

  .bb-tv-authors-grid,
  .bb-tv-authors-state {
    width: 100%;
  }

  .bb-tv-authors-grid {
    grid-template-columns: repeat(auto-fill, 246px);
  }
}
</style>

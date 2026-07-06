<template>
  <main class="bb-tv-bookshelf-entity-page" :data-testid="`${kind}-page`">
    <p class="bb-tv-bookshelf-entity-eyebrow" :data-testid="`${kind}-count-label`">{{ countLabel }}</p>

    <section v-if="loading" class="bb-tv-bookshelf-entity-state" :data-testid="`${kind}-loading`">
      Loading {{ pluralLabel }}
    </section>

    <section v-else-if="entities.length" class="bb-tv-bookshelf-entity-list" :data-testid="`${kind}-list`" :aria-label="pluralLabel">
      <tv-list-row
        v-for="(entity, index) in entities"
        :key="entity.id"
        class="bb-tv-bookshelf-entity-row"
        :data-testid="`${kind}-row-${index + 1}`"
        @click="openEntity(entity)"
      >
        <span class="bb-tv-bookshelf-entity-dot" :style="{ backgroundColor: entityColor(entity, index) }" aria-hidden="true" />
        <span class="bb-tv-bookshelf-entity-copy">
          <span class="bb-tv-bookshelf-entity-title" :data-testid="`${kind}-row-title-${index + 1}`">{{ entity.name }}</span>
          <span class="bb-tv-bookshelf-entity-meta" :data-testid="`${kind}-row-meta-${index + 1}`">{{ metaLabel(entity) }}</span>
        </span>
        <span
          class="bb-tv-bookshelf-entity-badge"
          :class="{ 'bb-tv-bookshelf-entity-badge-wide': itemCount(entity) >= 10 }"
          :data-testid="`${kind}-row-count-${index + 1}`"
        >
          {{ itemCount(entity) }}
        </span>
        <span class="material-symbols bb-tv-bookshelf-entity-chevron" aria-hidden="true">chevron_right</span>
      </tv-list-row>
    </section>

    <section v-else class="bb-tv-bookshelf-entity-state" :data-testid="`${kind}-empty`">
      No {{ pluralLabel }}
    </section>
  </main>
</template>

<script>
export default {
  props: {
    kind: {
      type: String,
      required: true,
      validator: (value) => ['collections', 'playlists', 'series'].includes(value)
    }
  },
  data() {
    return {
      loading: true,
      entities: [],
      totalEntities: 0,
      loadedLibraryId: null
    }
  },
  computed: {
    currentLibraryId() {
      return this.$store.state.libraries.currentLibraryId
    },
    pluralLabel() {
      if (this.kind === 'collections') return 'collections'
      if (this.kind === 'playlists') return 'playlists'
      return 'series'
    },
    countLabel() {
      return `${this.$formatNumber(this.totalEntities || this.entities.length)} ${this.pluralLabel}`.toUpperCase()
    },
    routePrefix() {
      if (this.kind === 'collections') return 'collection'
      if (this.kind === 'playlists') return 'playlist'
      return 'bookshelf/series'
    }
  },
  methods: {
    async init() {
      if (!this.currentLibraryId) return
      this.loading = true
      this.loadedLibraryId = this.currentLibraryId

      const query = '?limit=20&page=0&minified=1&include=rssfeed,numEpisodesIncomplete'
      const payload = await this.$nativeHttp.get(`/api/libraries/${this.currentLibraryId}/${this.kind}${query}`).catch((error) => {
        console.error(`Failed to load ${this.kind}`, error)
        return null
      })

      this.entities = Array.isArray(payload?.results) ? payload.results : []
      this.totalEntities = Number(payload?.total || this.entities.length)
      this.$eventBus.$emit('bookshelf-total-entities', this.totalEntities)
      this.loading = false
    },
    itemCount(entity) {
      if (this.kind === 'collections') {
        return Number(entity.numBooks || entity.bookCount || entity.books?.length || 0)
      }
      if (this.kind === 'series') {
        return Number(entity.numBooks || entity.bookCount || entity.books?.length || 0)
      }
      return Number(entity.numItems || entity.itemCount || entity.items?.length || 0)
    },
    metaLabel(entity) {
      const count = this.itemCount(entity)
      const noun = count === 1 ? 'book' : 'books'
      if (this.kind === 'series') {
        const author = entity.author || entity.primaryAuthor || entity.books?.[0]?.media?.metadata?.author
        return author ? `${this.$formatNumber(count)} ${noun} by ${author}` : `${this.$formatNumber(count)} ${noun}`
      }
      const dateLabel = entity.updatedLabel || entity.createdLabel || 'Updated recently'
      return `${this.$formatNumber(count)} ${noun} · ${dateLabel}`
    },
    entityColor(entity, index) {
      const palette = ['#16a085', '#e27e22', '#7c5cff', '#28a1c5', '#dd5f72', '#84b547', '#f1c40f']
      return entity.color || palette[index % palette.length]
    },
    openEntity(entity) {
      if (!entity?.id) return
      this.$router.push(`/${this.routePrefix}/${entity.id}`)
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
    this.$eventBus.$on('library-changed', this.libraryChanged)
  },
  beforeDestroy() {
    this.$eventBus.$off('library-changed', this.libraryChanged)
  }
}
</script>

<style>
html[data-platform='webos'] .bb-tv-bookshelf-entity-page,
html[data-platform='tizen'] .bb-tv-bookshelf-entity-page {
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 32px 48px 0;
  background: #232323;
  color: #e6edf3;
}

html[data-platform='webos'] .bb-tv-bookshelf-entity-eyebrow,
html[data-platform='tizen'] .bb-tv-bookshelf-entity-eyebrow {
  width: max-content;
  height: 15px;
  margin: 0 0 19px;
  color: #a0a6ac;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 2px;
  line-height: 15px;
}

html[data-platform='webos'] .bb-tv-bookshelf-entity-list,
html[data-platform='tizen'] .bb-tv-bookshelf-entity-list {
  display: flex;
  width: 1824px;
  flex-direction: column;
  gap: 8px;
}

html[data-platform='webos'] .bb-tv-bookshelf-entity-row.bb-tv-list-row,
html[data-platform='tizen'] .bb-tv-bookshelf-entity-row.bb-tv-list-row {
  box-sizing: border-box;
  display: flex;
  width: 1824px;
  height: 70px;
  min-height: 70px;
  align-items: center;
  padding: 0 24px 0 16px;
  border: 0;
  border-radius: 8px;
  background: #2f3030;
  color: #e6edf3;
  transform: none !important;
}

html[data-platform='webos'] .bb-tv-bookshelf-entity-row.bb-tv-list-row:focus,
html[data-platform='webos'] .bb-tv-bookshelf-entity-row.bb-tv-list-row.webos-focused,
html[data-platform='tizen'] .bb-tv-bookshelf-entity-row.bb-tv-list-row:focus,
html[data-platform='tizen'] .bb-tv-bookshelf-entity-row.bb-tv-list-row.webos-focused {
  background: #383838;
  box-shadow: inset 0 0 0 2px #1ad691;
}

html[data-platform='webos'] .bb-tv-bookshelf-entity-dot,
html[data-platform='tizen'] .bb-tv-bookshelf-entity-dot {
  width: 48px;
  height: 48px;
  flex: 0 0 48px;
  margin-right: 16px;
  border-radius: 9999px;
}

html[data-platform='webos'] .bb-tv-bookshelf-entity-copy,
html[data-platform='tizen'] .bb-tv-bookshelf-entity-copy {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  gap: 2px;
}

html[data-platform='webos'] .bb-tv-bookshelf-entity-title,
html[data-platform='tizen'] .bb-tv-bookshelf-entity-title {
  overflow: hidden;
  color: #e6edf3;
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0;
  line-height: 20px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

html[data-platform='webos'] .bb-tv-bookshelf-entity-meta,
html[data-platform='tizen'] .bb-tv-bookshelf-entity-meta {
  overflow: hidden;
  color: #a0a6ac;
  font-size: 13px;
  font-weight: 400;
  letter-spacing: 0;
  line-height: 16px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

html[data-platform='webos'] .bb-tv-bookshelf-entity-badge,
html[data-platform='tizen'] .bb-tv-bookshelf-entity-badge {
  box-sizing: border-box;
  display: inline-flex;
  height: 23px;
  min-width: 27px;
  align-items: center;
  justify-content: center;
  margin-left: 16px;
  padding: 0 10px;
  border-radius: 12px;
  background: #1ad691;
  color: #232323;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0;
  line-height: 15px;
}

html[data-platform='webos'] .bb-tv-bookshelf-entity-badge-wide,
html[data-platform='tizen'] .bb-tv-bookshelf-entity-badge-wide {
  min-width: 33px;
}

html[data-platform='webos'] .bb-tv-bookshelf-entity-chevron,
html[data-platform='tizen'] .bb-tv-bookshelf-entity-chevron {
  width: 24px;
  height: 29px;
  margin-left: 16px;
  color: #a0a6ac;
  font-size: 24px;
  line-height: 29px;
}

html[data-platform='webos'] .bb-tv-bookshelf-entity-state,
html[data-platform='tizen'] .bb-tv-bookshelf-entity-state {
  display: flex;
  width: 1824px;
  height: 160px;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  background: #2f3030;
  color: #a0a6ac;
  font-size: 18px;
  font-weight: 700;
}
</style>

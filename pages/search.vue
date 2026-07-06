<template>
  <div class="w-full h-full bb-tv-search-page" data-testid="search-page">
    <div class="bb-tv-search-bar" data-testid="search-bar">
      <tv-text-input-control
        v-if="isTvPlatform"
        ref="tvSearchControl"
        data-testid="search-input-control"
        :value="search || ''"
        :placeholder="$strings.ButtonSearch"
        :aria-label="$strings.ButtonSearch"
        prepend-icon="search"
        clearable
        native-input
        native-input-test-id="search-native-input"
        @input="updateKeyboardValue"
        @clear="clearSearch"
      />
      <ui-text-input
        v-else
        ref="input"
        v-model="search"
        @input="updateSearch"
        borderless
        :placeholder="$strings.ButtonSearch"
        bg="white bg-opacity-10"
        rounded="md"
        prepend-icon="search"
        text-size="base"
        clearable
        class="w-full text-lg"
      />
    </div>
    <div class="bb-tv-search-content" data-testid="search-results" @click.stop>
      <div v-show="isFetching" class="w-full py-8 flex justify-center">
        <p class="text-lg text-fg-muted">{{ $strings.MessageFetching }}</p>
      </div>
      <div v-if="!isFetching && lastSearch && !totalResults" class="w-full py-8 flex justify-center">
        <p class="text-lg text-fg-muted">{{ $strings.MessageNoItemsFound }}</p>
      </div>

      <section v-if="bookResults.length" class="bb-tv-search-section bb-tv-search-section-books" data-testid="search-section-books">
        <p class="bb-tv-search-section-label" data-testid="search-label-books">{{ $strings.LabelBooks }}</p>
        <div class="bb-tv-search-rows">
          <nuxt-link
            v-for="(item, index) in bookResults"
            :key="item.libraryItem.id"
            :to="`/item/${item.libraryItem.id}`"
            class="bb-tv-search-result-row"
            data-focusable
            :data-testid="`search-book-row-${index + 1}`"
          >
            <cards-item-search-card :library-item="item.libraryItem" :search="lastSearch" />
          </nuxt-link>
        </div>
      </section>

      <section v-if="authorResults.length" class="bb-tv-search-section" data-testid="search-section-authors">
        <p class="bb-tv-search-section-label" data-testid="search-label-authors">{{ $strings.LabelAuthors }}</p>
        <div class="bb-tv-search-rows">
          <nuxt-link
            v-for="(authorResult, index) in authorResults"
            :key="authorResult.id"
            :to="`/bookshelf/library?filter=authors.${$encode(authorResult.id)}`"
            class="bb-tv-search-result-row"
            data-focusable
            :data-testid="`search-author-row-${index + 1}`"
          >
            <cards-author-search-card :author="authorResult" />
          </nuxt-link>
        </div>
      </section>

      <section v-if="seriesResults.length" class="bb-tv-search-section" data-testid="search-section-series">
        <p class="bb-tv-search-section-label" data-testid="search-label-series">{{ $strings.LabelSeries }}</p>
        <div class="bb-tv-search-rows">
          <nuxt-link
            v-for="(seriesResult, index) in seriesResults"
            :key="seriesResult.series.id"
            :to="`/bookshelf/series/${seriesResult.series.id}`"
            class="bb-tv-search-result-row"
            data-focusable
            :data-testid="`search-series-row-${index + 1}`"
          >
            <cards-series-search-card :series="seriesResult.series" :book-items="seriesResult.books" />
          </nuxt-link>
        </div>
      </section>

      <section v-if="narratorResults.length" class="bb-tv-search-section" data-testid="search-section-narrators">
        <p class="bb-tv-search-section-label" data-testid="search-label-narrators">{{ $strings.LabelNarrators }}</p>
        <div class="bb-tv-search-rows">
          <nuxt-link
            v-for="(narrator, index) in narratorResults"
            :key="narrator.name"
            :to="`/bookshelf/library?filter=narrators.${$encode(narrator.name)}`"
            class="bb-tv-search-result-row"
            data-focusable
            :data-testid="`search-narrator-row-${index + 1}`"
          >
            <cards-narrator-search-card :narrator="narrator.name" />
          </nuxt-link>
        </div>
      </section>

      <section v-if="podcastResults.length" class="bb-tv-search-section" data-testid="search-section-podcasts">
        <p class="bb-tv-search-section-label" data-testid="search-label-podcasts">{{ $strings.LabelPodcasts }}</p>
        <div class="bb-tv-search-rows">
          <nuxt-link
            v-for="(item, index) in podcastResults"
            :key="item.libraryItem.id"
            :to="`/item/${item.libraryItem.id}`"
            class="bb-tv-search-result-row"
            data-focusable
            :data-testid="`search-podcast-row-${index + 1}`"
          >
            <cards-item-search-card :library-item="item.libraryItem" :search="lastSearch" />
          </nuxt-link>
        </div>
      </section>

      <section v-if="episodeResults.length" class="bb-tv-search-section" data-testid="search-section-episodes">
        <p class="bb-tv-search-section-label" data-testid="search-label-episodes">{{ $strings.HeaderEpisodes }}</p>
        <div class="bb-tv-search-rows">
          <nuxt-link
            v-for="(item, index) in episodeResults"
            :key="item.libraryItem.recentEpisode.id"
            :to="`/item/${item.libraryItem.id}/${item.libraryItem.recentEpisode.id}`"
            class="bb-tv-search-result-row"
            data-focusable
            :data-testid="`search-episode-row-${index + 1}`"
          >
            <cards-episode-search-card :episode="item.libraryItem.recentEpisode" :library-item="item.libraryItem" />
          </nuxt-link>
        </div>
      </section>

      <section v-if="tagResults.length" class="bb-tv-search-section" data-testid="search-section-tags">
        <p class="bb-tv-search-section-label" data-testid="search-label-tags">{{ $strings.LabelTags }}</p>
        <div class="bb-tv-search-rows">
          <nuxt-link
            v-for="(tag, index) in tagResults"
            :key="tag.name"
            :to="`/bookshelf/library?filter=tags.${$encode(tag.name)}`"
            class="bb-tv-search-result-row"
            data-focusable
            :data-testid="`search-tag-row-${index + 1}`"
          >
            <cards-tag-search-card :tag="tag.name" />
          </nuxt-link>
        </div>
      </section>
    </div>
  </div>
</template>

<script>
export default {
  data() {
    return {
      search: null,
      searchTimeout: null,
      lastSearch: null,
      isFetching: false,
      bookResults: [],
      podcastResults: [],
      episodeResults: [],
      seriesResults: [],
      authorResults: [],
      narratorResults: [],
      tagResults: []
    }
  },
  computed: {
    isTvPlatform() {
      if (['webos', 'tizen'].includes(this.$platform)) return true
      return ['webos', 'tizen'].includes(document.documentElement.dataset.platform)
    },
    currentLibraryId() {
      return this.$store.state.libraries.currentLibraryId
    },
    bookCoverAspectRatio() {
      return this.$store.getters['libraries/getBookCoverAspectRatio']
    },
    totalResults() {
      return this.bookResults.length + this.seriesResults.length + this.authorResults.length + this.podcastResults.length + this.narratorResults.length + this.tagResults.length + this.episodeResults.length
    }
  },
  methods: {
    async runSearch(value) {
      if (this.isFetching && this.lastSearch === value) return

      this.lastSearch = value
      this.$store.commit('globals/setLastSearch', value)

      if (!this.lastSearch) {
        this.bookResults = []
        this.podcastResults = []
        this.episodeResults = []
        this.seriesResults = []
        this.authorResults = []
        this.narratorResults = []
        this.tagResults = []
        return
      }
      this.isFetching = true
      const results = await this.$nativeHttp.get(`/api/libraries/${this.currentLibraryId}/search?q=${value}&limit=5`).catch((error) => {
        console.error('Search error', error)
        return null
      })
      if (value !== this.lastSearch) {
        console.log(`runSearch: New search was made for ${this.lastSearch} - results are from ${value}`)
        return
      }
      console.log('RESULTS', results)

      this.isFetching = false

      this.bookResults = results?.book || []
      this.podcastResults = results?.podcast || []
      this.episodeResults = results?.episodes || []
      this.seriesResults = results?.series || []
      this.authorResults = results?.authors || []
      this.narratorResults = results?.narrators || []
      this.tagResults = results?.tags || []
    },
    updateSearch(val) {
      clearTimeout(this.searchTimeout)
      this.searchTimeout = setTimeout(() => {
        this.runSearch(val)
      }, 500)
    },
    updateKeyboardValue(value) {
      this.search = value
      this.updateSearch(value)
    },
    clearSearch() {
      this.search = ''
      this.runSearch('')
      this.$nextTick(this.focusSearchControl)
    },
    focusSearchControl() {
      if (!this.isTvPlatform) return
      this.$refs.tvSearchControl?.focus?.()
    },
    setFocus() {
      setTimeout(() => {
        if (this.$refs.input) {
          this.$refs.input.focus()
        }
      }, 100)
    }
  },
  mounted() {
    if (this.$store.state.globals.lastSearch) {
      this.search = this.$store.state.globals.lastSearch
      this.runSearch(this.search)
      this.$nextTick(this.focusSearchControl)
    } else {
      this.$nextTick(() => {
        if (this.isTvPlatform) this.focusSearchControl()
        else this.setFocus()
      })
    }
  }
}
</script>

<style>
.bb-tv-search-bar {
  width: calc(100% - 96px);
  height: 60px;
  margin: 46px 48px 15px;
}

html[data-platform='webos'] .bb-tv-search-page .bb-tv-text-input-control.webos-focused,
html[data-platform='webos'] .bb-tv-search-page .bb-tv-text-input-control:focus,
html[data-platform='tizen'] .bb-tv-search-page .bb-tv-text-input-control.webos-focused,
html[data-platform='tizen'] .bb-tv-search-page .bb-tv-text-input-control:focus,
html[data-platform='webos'] .bb-tv-search-page .bb-tv-search-result-row.webos-focused,
html[data-platform='webos'] .bb-tv-search-page .bb-tv-search-result-row:focus,
html[data-platform='tizen'] .bb-tv-search-page .bb-tv-search-result-row.webos-focused,
html[data-platform='tizen'] .bb-tv-search-page .bb-tv-search-result-row:focus {
  box-shadow: none !important;
  transform: none !important;
}

.bb-tv-search-content {
  width: calc(100% - 96px);
  height: calc(100% - 136px);
  max-height: calc(100% - 136px);
  margin: 0 48px;
  overflow-x: hidden;
  overflow-y: auto;
}

.bb-tv-search-section {
  margin-top: 1px;
}

.bb-tv-search-section:first-of-type {
  margin-top: 0;
}

.bb-tv-search-section-books + .bb-tv-search-section {
  margin-top: 9px;
}

.bb-tv-search-section-label {
  width: auto;
  height: 16px;
  display: inline-block;
  margin: 0 0 18px;
  color: #a0a6ac;
  font-size: 13px;
  font-weight: 700;
  line-height: 16px;
  letter-spacing: 2px;
  text-transform: uppercase;
}

.bb-tv-search-rows {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.bb-tv-search-result-row {
  width: 100%;
  height: 72px;
  display: block;
  overflow: hidden;
  color: #e6edf3;
  background: #2f3030;
  border: 2px solid transparent;
  border-radius: 8px;
  outline: none;
  text-decoration: none;
}

.bb-tv-search-result-row.webos-focused,
.bb-tv-search-result-row:focus {
  border-color: #1ad691;
  background: #383838;
}

.bb-tv-search-result-row > * {
  height: 100%;
}
</style>

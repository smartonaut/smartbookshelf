<template>
  <div class="bb-tv-add-podcast-page" data-testid="add-podcast-page">
    <template v-if="!showSelectedFeed">
      <section class="bb-tv-add-podcast-card" data-testid="add-podcast-card">
        <header class="bb-tv-add-podcast-header" data-testid="add-podcast-header">
          <h1 data-testid="add-podcast-title">Add a Podcast</h1>
          <p data-testid="add-podcast-meta">Search the podcast directory, browse popular shows, or paste an RSS feed URL.</p>
        </header>

        <p class="bb-tv-add-podcast-section-label bb-tv-add-podcast-search-label" data-testid="add-podcast-search-label">Search Podcast Directory</p>

        <form class="bb-tv-add-podcast-search" data-testid="add-podcast-search-row" @submit.prevent="submit">
          <tv-text-input-control
            v-if="isTvPlatform"
            ref="tvSearchControl"
            class="bb-tv-add-podcast-input"
            data-testid="add-podcast-search-input"
            data-tv-initial-focus
            :value="searchInput"
            placeholder="Podcast title, creator, or RSS feed URL"
            aria-label="Podcast search or RSS feed URL"
            prepend-icon="search"
            clearable
            native-input
            native-input-test-id="add-podcast-native-input"
            data-tv-down-target="[data-testid='add-podcast-result-1']"
            @input="updateSearchInput"
            @confirm="submit"
            @clear="clearSearch"
          />
          <ui-text-input
            v-else
            ref="input"
            v-model="searchInput"
            :disabled="processing || !socketConnected"
            placeholder="Podcast title, creator, or RSS feed URL"
            text-size="sm"
            class="bb-tv-add-podcast-native-input"
          />
          <tv-button
            v-if="!isTvPlatform"
            class="bb-tv-add-podcast-search-button"
            data-testid="add-podcast-search-button"
            icon="search"
            :loading="processing"
            :disabled="!socketConnected || !searchInput"
            @click="submit"
          >
            Search
          </tv-button>
        </form>

        <div v-if="!socketConnected" class="bb-tv-add-podcast-offline" data-testid="add-podcast-offline">
          <span class="material-symbols" aria-hidden="true">cloud_off</span>
          <p>{{ $strings.MessageNoNetworkConnection }}</p>
        </div>

        <section v-else class="bb-tv-add-podcast-results" data-testid="add-podcast-results-panel">
          <p class="bb-tv-add-podcast-section-label" data-testid="add-podcast-results-label">{{ resultCountLabel }}</p>

          <div v-if="termSearched && !processing && !visibleResults.length" class="bb-tv-add-podcast-empty" data-testid="add-podcast-empty">
            <span class="material-symbols" aria-hidden="true">travel_explore</span>
            <p>{{ $strings.MessageNoPodcastsFound }}</p>
          </div>

          <div v-else class="bb-tv-add-podcast-result-list" data-testid="add-podcast-results-list">
            <tv-list-row
              v-for="(podcast, index) in visibleResults"
              :key="podcast.id || podcast.feedUrl || index"
              class="bb-tv-add-podcast-result-row"
              :data-testid="`add-podcast-result-${index + 1}`"
              :aria-label="`${podcast.title} by ${podcast.artistName || podcast.author || 'Unknown creator'}`"
              @click="selectPodcast(podcast)"
            >
              <span class="bb-tv-add-podcast-cover" :style="coverStyle(podcast)" aria-hidden="true">
                <img v-if="podcast.cover" :src="podcast.cover" alt="" />
                <span v-else-if="!termSearched" class="material-symbols">podcasts</span>
              </span>
              <span class="bb-tv-add-podcast-result-main">
                <span class="bb-tv-add-podcast-result-title" :data-testid="`add-podcast-result-title-${index + 1}`">{{ podcast.title }}</span>
                <span class="bb-tv-add-podcast-result-artist" :data-testid="`add-podcast-result-artist-${index + 1}`">{{ podcast.artistName || podcast.author || 'Unknown creator' }}</span>
              </span>
              <span class="bb-tv-add-podcast-result-genres" :data-testid="`add-podcast-result-genres-${index + 1}`">{{ genreLabel(podcast) }}</span>
              <span class="bb-tv-add-podcast-result-count" :data-testid="`add-podcast-result-count-${index + 1}`">{{ episodeCountLabel(podcast) }}</span>
              <span class="material-symbols bb-tv-add-podcast-chevron" aria-hidden="true">chevron_right</span>
            </tv-list-row>
          </div>
        </section>
      </section>
    </template>

    <template v-else>
      <header class="bb-tv-add-podcast-review-header" data-testid="add-podcast-review-header">
        <tv-button
          ref="backButton"
          variant="secondary"
          class="bb-tv-add-podcast-back"
          data-testid="add-podcast-back"
          icon="arrow_back"
          @click="clearSelected"
        >
          Back
        </tv-button>
        <div class="bb-tv-add-podcast-review-heading">
          <h1 data-testid="add-podcast-review-title">Review Podcast</h1>
          <p data-testid="add-podcast-review-meta">Confirm the feed before adding it to this library</p>
        </div>
      </header>

      <section class="bb-tv-add-podcast-review" data-testid="add-podcast-review-panel">
        <span class="bb-tv-add-podcast-review-cover" :style="coverStyle(selectedPodcastSummary)" aria-hidden="true">
          <img v-if="selectedPodcastSummary.cover" :src="selectedPodcastSummary.cover" alt="" />
          <span v-else class="material-symbols">podcasts</span>
        </span>
        <div class="bb-tv-add-podcast-review-copy">
          <h2 data-testid="add-podcast-review-name">{{ selectedPodcastSummary.title }}</h2>
          <p data-testid="add-podcast-review-author">{{ selectedPodcastSummary.artistName }}</p>
          <p data-testid="add-podcast-review-description">{{ selectedPodcastSummary.description }}</p>
        </div>
        <div class="bb-tv-add-podcast-review-stats" data-testid="add-podcast-review-stats">
          <span>{{ selectedEpisodeCountLabel }}</span>
          <span>{{ selectedGenreLabel }}</span>
        </div>
      </section>

      <section class="bb-tv-add-podcast-review-settings" data-testid="add-podcast-review-settings">
        <p class="bb-tv-add-podcast-section-label">Import Settings</p>
        <tv-list-row class="bb-tv-add-podcast-setting-row" data-testid="add-podcast-folder-row">
          <span class="bb-tv-add-podcast-setting-label">Destination</span>
          <span class="bb-tv-add-podcast-setting-value">{{ selectedFolderPath || 'Podcast library root' }}</span>
        </tv-list-row>
        <tv-list-row
          class="bb-tv-add-podcast-setting-row"
          :class="{ 'bb-tv-add-podcast-setting-active': autoDownloadEpisodes }"
          role="switch"
          :aria-checked="autoDownloadEpisodes ? 'true' : 'false'"
          data-testid="add-podcast-auto-download-row"
          @click="autoDownloadEpisodes = !autoDownloadEpisodes"
        >
          <span class="bb-tv-add-podcast-setting-label">Auto-download episodes</span>
          <span class="bb-tv-add-podcast-switch" aria-hidden="true">
            <span />
          </span>
        </tv-list-row>
        <tv-list-row class="bb-tv-add-podcast-setting-row" data-testid="add-podcast-feed-row">
          <span class="bb-tv-add-podcast-setting-label">Feed URL</span>
          <span class="bb-tv-add-podcast-setting-value">{{ selectedFeedUrl }}</span>
        </tv-list-row>
      </section>

      <footer class="bb-tv-add-podcast-review-actions" data-testid="add-podcast-review-actions">
        <tv-button variant="secondary" data-testid="add-podcast-review-cancel" @click="clearSelected">Cancel</tv-button>
        <tv-button data-testid="add-podcast-submit" icon="add" :loading="processing" :disabled="!canSubmitSelectedPodcast" @click="submitSelectedPodcast">Add Podcast</tv-button>
      </footer>
    </template>

    <div v-show="processing" class="bb-tv-add-podcast-processing" data-testid="add-podcast-processing">
      <ui-loading-indicator />
    </div>
  </div>
</template>

<script>
const FEATURED_PODCASTS = [
  {
    id: 'featured-1',
    title: 'Bigbookshelf Radio',
    artistName: 'Studio Team',
    trackCount: 12,
    genres: ['Technology', 'Books'],
    feedUrl: 'https://example.test/bigbookshelf.xml',
    description: 'Interviews and release notes from the Bigbookshelf studio.',
    coverColor: '#285e5d'
  },
  {
    id: 'featured-2',
    title: 'Chapter Markers',
    artistName: 'Nora Vale',
    trackCount: 38,
    genres: ['Arts', 'Fiction'],
    feedUrl: 'https://example.test/chapter-markers.xml',
    description: 'Weekly conversations with audiobook narrators and authors.',
    coverColor: '#72553b'
  },
  {
    id: 'featured-3',
    title: 'Speculative Shelf',
    artistName: 'Jun Park',
    trackCount: 21,
    genres: ['Science Fiction'],
    feedUrl: 'https://example.test/speculative-shelf.xml',
    description: 'Deep dives into speculative fiction and serialized audio.',
    coverColor: '#4b5f86'
  }
]

export default {
  data() {
    return {
      searchInput: '',
      termSearched: '',
      processing: false,
      results: [],
      selectedPodcastFeed: null,
      selectedPodcast: null,
      selectedFeedUrl: '',
      showSelectedFeed: false,
      autoDownloadEpisodes: false
    }
  },
  computed: {
    socketConnected() {
      return this.$store.state.socketConnected
    },
    isTvPlatform() {
      if (['webos', 'tizen'].includes(this.$platform)) return true
      return ['webos', 'tizen'].includes(document.documentElement.dataset.platform)
    },
    visibleResults() {
      if (this.termSearched) return this.results
      return FEATURED_PODCASTS
    },
    resultCountLabel() {
      const count = this.visibleResults.length
      if (this.termSearched) return `Search Results  ·  ${count} ${count === 1 ? 'Match' : 'Matches'}`
      return 'Featured Podcasts'
    },
    currentLibrary() {
      return this.$store.getters['libraries/getCurrentLibrary']
    },
    selectedFolderPath() {
      const folder = this.currentLibrary?.folders?.[0]
      return folder?.fullPath || ''
    },
    selectedPodcastSummary() {
      const metadata = this.selectedPodcastFeed?.metadata || {}
      return {
        title: this.selectedPodcast?.title || metadata.title || 'Untitled Podcast',
        artistName: this.selectedPodcast?.artistName || metadata.author || 'Unknown creator',
        description: this.selectedPodcast?.description || metadata.descriptionPlain || metadata.description || 'No podcast description was provided by the feed.',
        genres: this.selectedPodcast?.genres || metadata.categories || [],
        trackCount: this.selectedPodcast?.trackCount || this.selectedPodcastFeed?.episodes?.length || this.selectedPodcastFeed?.numEpisodes || 0,
        cover: this.selectedPodcast?.cover || metadata.image || metadata.imageUrl || '',
        feedUrl: this.selectedPodcast?.feedUrl || metadata.feedUrl || this.selectedFeedUrl,
        coverColor: this.selectedPodcast?.coverColor || '#285e5d'
      }
    },
    selectedEpisodeCountLabel() {
      return this.episodeCountLabel(this.selectedPodcastSummary)
    },
    selectedGenreLabel() {
      return this.genreLabel(this.selectedPodcastSummary)
    },
    canSubmitSelectedPodcast() {
      return !!this.selectedPodcastSummary.title && !!this.selectedFeedUrl
    }
  },
  methods: {
    coverStyle(podcast = {}) {
      const color = podcast.coverColor || '#285e5d'
      return {
        background: `linear-gradient(135deg, ${color}, #1f2f32)`
      }
    },
    genreLabel(podcast = {}) {
      const genres = podcast.genres || []
      if (!genres.length) return 'Podcast'
      return genres.slice(0, 2).join(' / ')
    },
    episodeCountLabel(podcast = {}) {
      const count = Number(podcast.trackCount || podcast.numEpisodes || podcast.episodes?.length || 0)
      if (!count) return 'Episodes'
      return `${count} ${count === 1 ? 'Episode' : 'Episodes'}`
    },
    focusSearchControl() {
      if (!this.isTvPlatform) return
      this.$refs.tvSearchControl?.focus?.()
    },
    updateSearchInput(value) {
      this.searchInput = value
    },
    clearSearch() {
      this.searchInput = ''
      this.termSearched = ''
      this.results = []
      this.$nextTick(this.focusSearchControl)
    },
    clearSelected() {
      this.selectedPodcastFeed = null
      this.selectedPodcast = null
      this.selectedFeedUrl = ''
      this.showSelectedFeed = false
      this.autoDownloadEpisodes = false
      this.$nextTick(this.focusSearchControl)
    },
    submit() {
      const term = this.searchInput.trim()
      if (!term || this.processing || !this.socketConnected) return

      if (term.startsWith('http:') || term.startsWith('https:')) {
        this.termSearched = ''
        this.results = []
        this.checkRSSFeed(term)
      } else {
        this.submitSearch(term)
      }
    },
    async checkRSSFeed(rssFeed) {
      this.processing = true
      const payload = await this.$nativeHttp.post('/api/podcasts/feed', { rssFeed }).catch((error) => {
        console.error('Failed to get feed', error)
        this.$toast.error('Failed to get podcast feed')
        return null
      })
      this.processing = false
      if (!payload) return

      this.selectedPodcastFeed = payload.podcast
      this.selectedPodcast = null
      this.selectedFeedUrl = rssFeed
      this.showSelectedFeed = true
      this.focusReviewAction()
    },
    async submitSearch(term) {
      this.processing = true
      this.termSearched = ''
      const results = await this.$nativeHttp.get(`/api/search/podcast?term=${encodeURIComponent(term)}`).catch((error) => {
        console.error('Search request failed', error)
        return []
      })
      this.results = Array.isArray(results) ? results : []
      this.termSearched = term
      this.processing = false
      this.$nextTick(this.focusSearchControl)
    },
    async selectPodcast(podcast) {
      if (!podcast.feedUrl) {
        this.$toast.error('Invalid podcast - no feed')
        return
      }
      this.processing = true
      const payload = await this.$nativeHttp.post('/api/podcasts/feed', { rssFeed: podcast.feedUrl }).catch((error) => {
        console.error('Failed to get feed', error)
        this.$toast.error('Failed to get podcast feed')
        return null
      })
      this.processing = false
      if (!payload) return

      this.selectedPodcastFeed = payload.podcast
      this.selectedPodcast = podcast
      this.selectedFeedUrl = podcast.feedUrl
      this.showSelectedFeed = true
      this.focusReviewAction()
    },
    focusReviewAction() {
      this.$nextTick(() => {
        const target = this.$el.querySelector('[data-testid="add-podcast-submit"]')
        if (this.$tvRemote && target) this.$tvRemote.setFocus(target)
        else target?.focus?.()
      })
    },
    async submitSelectedPodcast() {
      if (!this.canSubmitSelectedPodcast || this.processing) return
      const summary = this.selectedPodcastSummary
      const folderPath = this.selectedFolderPath || '/Podcasts'
      const payload = {
        path: `${folderPath}/${this.$sanitizeFilename(summary.title)}`,
        folderId: this.currentLibrary?.folders?.[0]?.id || null,
        libraryId: this.currentLibrary?.id,
        media: {
          metadata: {
            title: summary.title,
            author: summary.artistName,
            description: summary.description,
            genres: [...(summary.genres || [])],
            feedUrl: this.selectedFeedUrl,
            imageUrl: summary.cover
          },
          autoDownloadEpisodes: this.autoDownloadEpisodes
        }
      }

      this.processing = true
      const libraryItem = await this.$nativeHttp.post('/api/podcasts', payload).catch((error) => {
        const message = error.response?.data || this.$strings.ToastPodcastCreateFailed
        console.error('Failed to create podcast', error)
        this.$toast.error(message)
        return null
      })
      this.processing = false
      if (!libraryItem) return

      this.$toast.success(this.$strings.ToastPodcastCreateSuccess)
      this.$router.push(`/item/${libraryItem.id}`)
    },
    libraryChanged() {
      const libraryMediaType = this.$store.getters['libraries/getCurrentLibraryMediaType']
      if (libraryMediaType !== 'podcast') {
        this.$router.replace('/bookshelf')
      }
    }
  },
  mounted() {
    this.$eventBus.$on('library-changed', this.libraryChanged)
    this.$nextTick(this.focusSearchControl)
  },
  beforeDestroy() {
    this.$eventBus.$off('library-changed', this.libraryChanged)
  }
}
</script>

<style>
.bb-tv-add-podcast-page {
  width: 100%;
  height: 100%;
  overflow: hidden;
  color: #e6edf3;
  font-family: var(--font-sans);
}

.bb-tv-add-podcast-card {
  width: 1600px;
  height: 920px;
  margin: 32px auto 0;
  padding: 40px 48px;
  overflow: hidden;
  border-radius: 12px;
  background: #2f3030;
  box-sizing: border-box;
}

.bb-tv-add-podcast-header {
  width: 1504px;
  height: 109px;
  margin: 0;
}

.bb-tv-add-podcast-header h1 {
  display: table;
  height: 45px;
  margin: 0;
  color: #e6edf3;
  font-size: 36px;
  font-weight: 700;
  line-height: 45px;
  letter-spacing: 0;
}

.bb-tv-add-podcast-header p {
  display: table;
  height: 20px;
  margin: 24px 0 0;
  color: #a0a6ac;
  font-size: 16px;
  font-weight: 400;
  line-height: 20px;
  letter-spacing: 0;
}

.bb-tv-add-podcast-review-heading h1 {
  height: 40px;
  margin: 0;
  color: #ffffff;
  font-size: 34px;
  font-weight: 700;
  line-height: 40px;
  letter-spacing: 0;
}

.bb-tv-add-podcast-review-heading p {
  height: 20px;
  margin: 8px 0 0;
  color: #a0a6ac;
  font-size: 15px;
  font-weight: 500;
  line-height: 20px;
}

.bb-tv-add-podcast-search {
  display: flex;
  gap: 0;
  width: 1504px;
  height: 56px;
  margin: 14px 0 0;
}

.bb-tv-add-podcast-input {
  width: 1504px;
  height: 56px;
  flex: 1 1 auto;
  min-width: 0;
}

.bb-tv-add-podcast-input.bb-tv-text-input-control {
  height: 56px;
  border: 2px solid #1ad691;
  border-radius: 8px;
  background: #383838;
  box-shadow: none;
}

.bb-tv-add-podcast-input .bb-tv-text-input-icon {
  width: 56px;
  flex-basis: 56px;
  color: #1ad691;
  font-size: 24px;
}

.bb-tv-add-podcast-input .bb-tv-text-input-value {
  color: #e6edf3;
  font-size: 18px;
  line-height: 23px;
}

.bb-tv-add-podcast-input .bb-tv-text-input-clear {
  color: #a0a6ac;
}

.bb-tv-add-podcast-search-button.bb-tv-button {
  width: 196px;
  min-width: 196px;
  height: 60px;
  min-height: 60px;
}

html[data-platform='webos'] .bb-tv-add-podcast-page .bb-tv-text-input-control.webos-focused,
html[data-platform='webos'] .bb-tv-add-podcast-page .bb-tv-text-input-control:focus,
html[data-platform='tizen'] .bb-tv-add-podcast-page .bb-tv-text-input-control.webos-focused,
html[data-platform='tizen'] .bb-tv-add-podcast-page .bb-tv-text-input-control:focus {
  transform: none !important;
  box-shadow: none !important;
}

.bb-tv-add-podcast-results {
  width: 1504px;
  height: 650px;
  margin: 24px 0 0;
  overflow: hidden;
}

.bb-tv-add-podcast-section-label {
  display: table;
  height: 16px;
  margin: 0 0 24px;
  color: #a0a6ac;
  font-size: 13px;
  font-weight: 700;
  line-height: 16px;
  text-transform: uppercase;
  letter-spacing: 2px;
}

.bb-tv-add-podcast-search-label {
  margin-top: 4px;
  margin-bottom: 0;
}

.bb-tv-add-podcast-result-list {
  display: flex;
  flex-direction: row;
  gap: 16px;
  width: 1504px;
  height: 112px;
}

html[data-platform='webos'] .bb-tv-add-podcast-result-row.bb-tv-list-row,
html[data-platform='tizen'] .bb-tv-add-podcast-result-row.bb-tv-list-row {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 112px;
  height: 112px;
  min-width: 112px;
  min-height: 112px;
  padding: 16px;
  border: 1px solid #4b5559;
  border-radius: 8px;
  background: #383838;
}

html[data-platform='webos'] .bb-tv-add-podcast-result-row.bb-tv-list-row:focus,
html[data-platform='webos'] .bb-tv-add-podcast-result-row.bb-tv-list-row.webos-focused,
html[data-platform='tizen'] .bb-tv-add-podcast-result-row.bb-tv-list-row:focus,
html[data-platform='tizen'] .bb-tv-add-podcast-result-row.bb-tv-list-row.webos-focused {
  border-color: #1ad691;
  background: #383838;
  box-shadow: inset 0 0 0 2px #1ad691;
}

.bb-tv-add-podcast-cover,
.bb-tv-add-podcast-review-cover {
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-radius: 8px;
  color: rgba(255, 255, 255, 0.9);
}

.bb-tv-add-podcast-cover {
  width: 80px;
  height: 80px;
  flex: 0 0 80px;
  border-radius: 4px;
}

.bb-tv-add-podcast-cover img,
.bb-tv-add-podcast-review-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.bb-tv-add-podcast-cover .material-symbols {
  font-size: 30px;
}

.bb-tv-add-podcast-result-main {
  display: none;
  min-width: 0;
  width: 620px;
  flex: 0 0 620px;
  flex-direction: column;
  margin-left: 22px;
}

.bb-tv-add-podcast-result-title {
  overflow: hidden;
  color: #ffffff;
  font-size: 20px;
  font-weight: 700;
  line-height: 24px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bb-tv-add-podcast-result-artist {
  overflow: hidden;
  margin-top: 6px;
  color: #a0a6ac;
  font-size: 15px;
  font-weight: 500;
  line-height: 20px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bb-tv-add-podcast-result-genres {
  display: none;
  width: 420px;
  flex: 0 0 420px;
  overflow: hidden;
  color: #c8d0d5;
  font-size: 15px;
  font-weight: 600;
  line-height: 20px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bb-tv-add-podcast-result-count {
  display: none;
  width: 170px;
  flex: 0 0 170px;
  margin-left: auto;
  color: #e6edf3;
  font-size: 15px;
  font-weight: 700;
  line-height: 20px;
  text-align: right;
}

.bb-tv-add-podcast-chevron {
  display: none;
  width: 32px;
  flex: 0 0 32px;
  margin-left: 18px;
  color: #a0a6ac;
  font-size: 28px;
  line-height: 28px;
}

.bb-tv-add-podcast-empty,
.bb-tv-add-podcast-offline {
  display: flex;
  align-items: center;
  gap: 16px;
  width: 1504px;
  height: 90px;
  color: #c8d0d5;
  font-size: 18px;
  font-weight: 600;
}

.bb-tv-add-podcast-empty .material-symbols,
.bb-tv-add-podcast-offline .material-symbols {
  color: #1ad691;
  font-size: 34px;
}

.bb-tv-add-podcast-offline {
  margin: 48px 0 0;
}

.bb-tv-add-podcast-review-header {
  display: flex;
  align-items: center;
  width: 1824px;
  height: 80px;
  margin: 32px 48px 0;
}

.bb-tv-add-podcast-back.bb-tv-button {
  width: 132px;
  min-width: 132px;
  height: 52px;
  min-height: 52px;
  padding: 0 24px;
}

.bb-tv-add-podcast-review-heading {
  min-width: 0;
  margin-left: 28px;
}

.bb-tv-add-podcast-review {
  display: flex;
  align-items: center;
  width: 1824px;
  height: 190px;
  margin: 40px 48px 0;
  padding: 24px;
  border-radius: 8px;
  background: #2f3030;
}

.bb-tv-add-podcast-review-cover {
  width: 140px;
  height: 140px;
  flex: 0 0 140px;
}

.bb-tv-add-podcast-review-cover .material-symbols {
  font-size: 64px;
}

.bb-tv-add-podcast-review-copy {
  min-width: 0;
  width: 1120px;
  flex: 0 0 1120px;
  margin-left: 28px;
}

.bb-tv-add-podcast-review-copy h2 {
  margin: 0;
  overflow: hidden;
  color: #ffffff;
  font-size: 28px;
  font-weight: 700;
  line-height: 34px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bb-tv-add-podcast-review-copy p {
  margin: 0;
}

.bb-tv-add-podcast-review-copy p:nth-of-type(1) {
  margin-top: 8px;
  color: #a0a6ac;
  font-size: 17px;
  font-weight: 600;
  line-height: 22px;
}

.bb-tv-add-podcast-review-copy p:nth-of-type(2) {
  display: -webkit-box;
  height: 46px;
  margin-top: 14px;
  overflow: hidden;
  color: #c8d0d5;
  font-size: 15px;
  font-weight: 500;
  line-height: 23px;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.bb-tv-add-podcast-review-stats {
  display: flex;
  min-width: 0;
  flex: 1 1 auto;
  flex-direction: column;
  align-items: flex-end;
  gap: 12px;
  color: #e6edf3;
  font-size: 15px;
  font-weight: 700;
  line-height: 20px;
}

.bb-tv-add-podcast-review-settings {
  width: 1824px;
  margin: 36px 48px 0;
}

html[data-platform='webos'] .bb-tv-add-podcast-setting-row.bb-tv-list-row,
html[data-platform='tizen'] .bb-tv-add-podcast-setting-row.bb-tv-list-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 1824px;
  height: 60px;
  min-height: 60px;
  margin-top: 8px;
  padding: 0 20px;
  border-color: transparent;
  background: #2f3030;
}

.bb-tv-add-podcast-setting-label {
  color: #ffffff;
  font-size: 17px;
  font-weight: 700;
  line-height: 22px;
}

.bb-tv-add-podcast-setting-value {
  max-width: 1180px;
  overflow: hidden;
  color: #a0a6ac;
  font-size: 15px;
  font-weight: 600;
  line-height: 20px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bb-tv-add-podcast-switch {
  position: relative;
  width: 56px;
  height: 32px;
  border-radius: 999px;
  background: #59666a;
}

.bb-tv-add-podcast-switch span {
  position: absolute;
  top: 4px;
  left: 4px;
  width: 24px;
  height: 24px;
  border-radius: 999px;
  background: #ffffff;
  transition: left 160ms ease-out;
}

.bb-tv-add-podcast-setting-active .bb-tv-add-podcast-switch {
  background: #1ad691;
}

.bb-tv-add-podcast-setting-active .bb-tv-add-podcast-switch span {
  left: 28px;
  background: #06130f;
}

.bb-tv-add-podcast-review-actions {
  display: flex;
  justify-content: flex-end;
  gap: 16px;
  width: 1824px;
  height: 60px;
  margin: 36px 48px 0;
}

.bb-tv-add-podcast-review-actions .bb-tv-button {
  height: 56px;
  min-height: 56px;
}

.bb-tv-add-podcast-processing {
  position: absolute;
  inset: 64px 0 0;
  z-index: 40;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.35);
}
</style>

<template>
  <tv-modal-shell
    v-model="show"
    aria-label="Sort & Filter"
    variant="sheet"
    shell-test-id="sort-filter-sheet-shell"
    panel-test-id="sort-filter-sheet"
    initial-focus="[data-selected-sort='true'], [data-testid='sort-filter-sort-recently-added']"
    :left="0"
    :top="360"
    :width="1920"
    :height="720"
  >
    <div class="bb-tv-sort-handle" data-testid="sort-filter-handle" />
    <header class="bb-tv-sort-header" data-testid="sort-filter-header">
      <h2>{{ $strings.HeaderSortFilter }}</h2>
      <button type="button" class="bb-tv-sort-close" data-testid="sort-filter-close" @click="close">
        <span class="material-symbols">close</span>
        <span>{{ $strings.ButtonClose }}</span>
      </button>
    </header>

    <section class="bb-tv-sort-column" data-testid="sort-filter-sort-column">
      <p class="bb-tv-sort-eyebrow">{{ $strings.HeaderSortBy }}</p>
      <button
        v-for="(item, index) in sortOptions"
        :key="item.key"
        type="button"
        class="bb-tv-sort-row"
        :class="{ 'bb-tv-sort-row-selected': item.key === selectedSortKey }"
        :style="{ top: `${24 + index * 58}px` }"
        :data-testid="`sort-filter-sort-${item.key}`"
        :data-selected-sort="item.key === selectedSortKey ? 'true' : 'false'"
        @click="selectSort(item)"
      >
        <span class="bb-tv-sort-radio" aria-hidden="true">
          <span v-if="item.key === selectedSortKey" class="material-symbols">check</span>
        </span>
        <span class="bb-tv-sort-label">{{ item.text }}</span>
      </button>
    </section>

    <section class="bb-tv-filter-column" data-testid="sort-filter-filter-column">
      <p class="bb-tv-sort-eyebrow">{{ $strings.HeaderFilter }}</p>
      <button
        v-for="(item, index) in filterOptions"
        :key="item.value"
        type="button"
        class="bb-tv-sort-row"
        :class="{ 'bb-tv-sort-row-selected': item.value === selectedFilter }"
        :style="{ top: `${24 + index * 58}px` }"
        :data-testid="`sort-filter-filter-${item.testId}`"
        @click="selectFilter(item)"
      >
        <span class="bb-tv-sort-radio" aria-hidden="true">
          <span v-if="item.value === selectedFilter" class="material-symbols">check</span>
        </span>
        <span class="bb-tv-sort-label">{{ item.text }}</span>
      </button>
    </section>
  </tv-modal-shell>
</template>

<script>
export default {
  props: {
    value: Boolean,
    orderBy: String,
    descending: Boolean,
    filterBy: String
  },
  computed: {
    show: {
      get() {
        return this.value
      },
      set(val) {
        this.$emit('input', val)
      }
    },
    sortOptions() {
      return [
        { key: 'recently-added', text: this.$strings.LabelRecentlyAdded, orderBy: 'addedAt', descending: true },
        { key: 'title-asc', text: `${this.$strings.LabelTitle} (A-Z)`, orderBy: 'media.metadata.title', descending: false },
        { key: 'title-desc', text: `${this.$strings.LabelTitle} (Z-A)`, orderBy: 'media.metadata.title', descending: true },
        { key: 'author-asc', text: `${this.$strings.LabelAuthor} (A-Z)`, orderBy: 'media.metadata.authorNameLF', descending: false },
        { key: 'progress', text: this.$strings.LabelProgress, orderBy: 'progress', descending: false },
        { key: 'duration', text: this.$strings.LabelDuration, orderBy: 'media.duration', descending: true }
      ]
    },
    filterOptions() {
      return [
        { testId: 'all', text: this.$strings.LabelAll, value: 'all' },
        { testId: 'downloaded', text: this.$strings.LabelDownloaded, value: 'downloaded' },
        { testId: 'unfinished', text: this.$strings.LabelNotFinished, value: 'progress.not-finished' },
        { testId: 'finished', text: this.$strings.LabelFinished, value: 'progress.finished' },
        { testId: 'favorites', text: this.$strings.LabelFavorites, value: 'favorites' },
        { testId: 'books', text: this.$strings.LabelBooks, value: 'mediaType.book' },
        { testId: 'podcasts', text: this.$strings.LabelPodcasts, value: 'mediaType.podcast' }
      ]
    },
    selectedSortKey() {
      const orderBy = this.orderBy || 'addedAt'
      const descending = this.descending !== false
      const selected = this.sortOptions.find((item) => item.orderBy === orderBy && item.descending === descending)
      return selected?.key || 'recently-added'
    },
    selectedFilter() {
      return this.filterBy || 'all'
    }
  },
  methods: {
    close() {
      this.show = false
    },
    async selectSort(item) {
      await this.$hapticsImpact()
      this.$emit('update:orderBy', item.orderBy)
      this.$emit('update:descending', item.descending)
      this.$nextTick(() => this.$emit('change', { type: 'sort', value: item.key }))
    },
    async selectFilter(item) {
      await this.$hapticsImpact()
      this.$emit('update:filterBy', item.value)
      this.$nextTick(() => this.$emit('change', { type: 'filter', value: item.value }))
    }
  }
}
</script>

<style>
.bb-tv-sort-handle {
  position: absolute;
  top: 16px;
  left: 930px;
  width: 60px;
  height: 4px;
  border-radius: 2px;
  background: #647073;
}

.bb-tv-sort-header {
  position: absolute;
  top: 36px;
  left: 0;
  width: 1920px;
  height: 70px;
}

.bb-tv-sort-header h2 {
  position: absolute;
  top: 17.5px;
  left: 64px;
  width: 150px;
  height: 35px;
  margin: 0;
  color: #f3f4f4;
  font-size: 28px;
  line-height: 35px;
  font-weight: 800;
}

.bb-tv-sort-close {
  position: absolute;
  top: 13px;
  left: 1763px;
  width: 93px;
  height: 44px;
  border: 0;
  border-radius: 22px;
  background: rgba(0, 0, 0, 0.18);
  color: #f2f4f4;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 11px;
  line-height: 15px;
  font-weight: 800;
  letter-spacing: 1.8px;
  outline: none;
}

.bb-tv-sort-close .material-symbols {
  font-size: 16px;
}

html[data-platform='webos'] .bb-tv-sort-row:focus,
html[data-platform='webos'] .bb-tv-sort-row.webos-focused,
html[data-platform='webos'] .bb-tv-sort-close:focus,
html[data-platform='webos'] .bb-tv-sort-close.webos-focused,
html[data-platform='tizen'] .bb-tv-sort-row:focus,
html[data-platform='tizen'] .bb-tv-sort-row.webos-focused,
html[data-platform='tizen'] .bb-tv-sort-close:focus,
html[data-platform='tizen'] .bb-tv-sort-close.webos-focused {
  transform: none !important;
}

.bb-tv-sort-column,
.bb-tv-filter-column {
  position: absolute;
  top: 106px;
  width: 420px;
}

.bb-tv-sort-column {
  left: 64px;
  height: 363px;
}

.bb-tv-filter-column {
  left: 532px;
  height: 421px;
}

.bb-tv-sort-eyebrow {
  position: absolute;
  top: 0;
  left: 0;
  height: 15px;
  margin: 0;
  color: rgba(255, 255, 255, 0.62);
  font-size: 11px;
  line-height: 15px;
  font-weight: 800;
  letter-spacing: 4px;
}

.bb-tv-sort-row {
  position: absolute;
  left: 0;
  width: 420px;
  height: 50px;
  padding: 0;
  border: 2px solid transparent;
  border-radius: 6px;
  background: transparent;
  color: #e7ebeb;
  text-align: left;
  outline: none;
}

.bb-tv-sort-row-selected,
.bb-tv-sort-row:focus,
.bb-tv-sort-row.webos-focused {
  border-color: #1ad691;
}

.bb-tv-sort-radio {
  position: absolute;
  top: 16px;
  left: 20px;
  width: 16px;
  height: 16px;
  border: 2px solid #a7b0b3;
  border-radius: 50%;
  color: #1ad691;
  display: flex;
  align-items: center;
  justify-content: center;
}

.bb-tv-sort-row-selected .bb-tv-sort-radio {
  border-color: #1ad691;
}

.bb-tv-sort-radio .material-symbols {
  font-size: 12px;
  line-height: 1;
  font-weight: 800;
}

.bb-tv-sort-label {
  position: absolute;
  top: 15px;
  left: 52px;
  right: 20px;
  color: #e6e9e9;
  font-size: 14px;
  line-height: 20px;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bb-tv-sort-row-selected .bb-tv-sort-label {
  color: #ffffff;
  font-weight: 700;
}

.bb-tv-sort-close:focus,
.bb-tv-sort-close.webos-focused {
  box-shadow: 0 0 0 3px rgba(26, 214, 145, 0.22);
}
</style>

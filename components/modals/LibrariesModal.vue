<template>
  <div>
    <tv-modal-shell
      v-if="isTvPlatform"
      v-model="show"
      aria-label="Libraries"
      shell-test-id="libraries-shell"
      panel-test-id="libraries-modal"
      initial-focus="[data-testid^='library-row-']"
      :left="600"
      :top="240"
      :width="720"
      :height="tvHeight"
    >
      <header class="bb-tv-libraries-header" data-testid="libraries-header">
        <h2>{{ modalHeaderTitle }}</h2>
        <button type="button" class="bb-tv-libraries-close" data-testid="libraries-close" aria-label="Close libraries" @click="show = false">
          <span class="material-symbols">close</span>
        </button>
      </header>

      <section class="bb-tv-libraries-list" role="listbox" aria-label="Libraries">
        <tv-list-row v-for="library in librariesToShow" :key="library.id" class="bb-tv-libraries-row" role="option" :selected="currentLibraryId === library.id" :data-testid="`library-row-${library.id}`" @click="clickedOption(library)">
          <ui-library-icon :icon="library.icon" />
          <span class="bb-tv-libraries-row-name">{{ library.name }}</span>
          <span v-if="currentLibraryId === library.id" class="material-symbols bb-tv-libraries-row-check" aria-hidden="true">check</span>
        </tv-list-row>
      </section>
    </tv-modal-shell>

    <modals-modal v-else v-model="show" :width="300" :processing="processing" height="100%" initial-focus="[role='option']">
      <template #outer>
        <div class="absolute top-11 left-4 z-40" style="max-width: 80%">
          <p class="text-white text-2xl truncate">{{ modalHeaderTitle }}</p>
        </div>
      </template>

      <div class="w-full h-full overflow-hidden absolute top-0 left-0 flex items-center justify-center" @click="show = false">
        <div class="w-full overflow-x-hidden overflow-y-auto bg-secondary rounded-lg border border-border" style="max-height: 75%" @click.stop>
          <ul class="h-full w-full" role="listbox" aria-labelledby="listbox-label">
            <template v-for="library in librariesToShow">
              <li :key="library.id" class="text-fg select-none relative py-3 cursor-pointer" :class="currentLibraryId === library.id ? 'bg-primary bg-opacity-80' : ''" role="option" data-focusable @click="clickedOption(library)">
                <div v-show="currentLibraryId === library.id" class="absolute top-0 left-0 w-0.5 bg-warning h-full" />
                <div class="flex items-center px-3">
                  <ui-library-icon :icon="library.icon" />
                  <span class="font-normal block truncate text-lg ml-4">{{ library.name }}</span>
                </div>
              </li>
            </template>
          </ul>
        </div>
      </div>
    </modals-modal>
  </div>
</template>

<script>
export default {
  data() {
    return {
      processing: false
    }
  },
  computed: {
    show: {
      get() {
        return this.$store.state.libraries.showModal
      },
      set(val) {
        this.$store.commit('libraries/setShowModal', val)
        if (!val) this.$store.commit('libraries/setModalMediaTypeFilter', null)
      }
    },
    isTvPlatform() {
      if (['webos', 'tizen'].includes(this.$platform)) return true
      if (typeof document === 'undefined') return false
      return ['webos', 'tizen'].includes(document.documentElement.dataset.platform)
    },
    currentLibraryId() {
      return this.$store.state.libraries.currentLibraryId
    },
    libraries() {
      return this.$store.state.libraries.libraries
    },
    modalMediaTypeFilter() {
      return this.$store.state.libraries.modalMediaTypeFilter
    },
    librariesToShow() {
      if (!this.modalMediaTypeFilter) return this.libraries
      return this.libraries.filter((lib) => lib.mediaType === this.modalMediaTypeFilter)
    },
    modalHeaderTitle() {
      if (this.modalMediaTypeFilter === 'podcast') return this.$strings.LabelPodcasts || 'Podcasts'
      if (this.modalMediaTypeFilter === 'book') return this.$strings.LabelBooks || 'Audiobooks'
      return this.$strings.HeaderLibraries
    },
    tvHeight() {
      const headerHeight = 76
      const rowsHeight = this.librariesToShow.length * 66
      return Math.min(headerHeight + rowsHeight + 40, 860)
    }
  },
  methods: {
    async clickedOption(lib) {
      await this.$hapticsImpact()
      this.show = false
      await this.$store.dispatch('libraries/selectLibrary', lib.id)
    }
  },
  mounted() {}
}
</script>

<style>
.bb-tv-libraries-header {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 76px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.bb-tv-libraries-header h2 {
  min-width: 0;
  margin: 0;
  color: #f3f4f4;
  font-size: 22px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bb-tv-libraries-close {
  width: 42px;
  height: 42px;
  flex-shrink: 0;
  border: 0;
  border-radius: 21px;
  background: rgba(255, 255, 255, 0.06);
  color: rgba(255, 255, 255, 0.78);
  display: flex;
  align-items: center;
  justify-content: center;
}

.bb-tv-libraries-list {
  position: absolute;
  top: 76px;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 16px 24px;
  overflow-x: hidden;
  overflow-y: auto;
}

.bb-tv-libraries-row {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 8px;
  padding: 0 16px;
}

.bb-tv-libraries-row-name {
  flex: 1;
  min-width: 0;
  color: #f3f4f4;
  font-size: 16px;
  font-weight: 600;
  text-align: left;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bb-tv-libraries-row-check {
  color: #1ad691;
  font-size: 20px;
}

html[data-platform='webos'] .bb-tv-libraries-row:focus,
html[data-platform='webos'] .bb-tv-libraries-row.webos-focused,
html[data-platform='webos'] .bb-tv-libraries-close:focus,
html[data-platform='webos'] .bb-tv-libraries-close.webos-focused,
html[data-platform='tizen'] .bb-tv-libraries-row:focus,
html[data-platform='tizen'] .bb-tv-libraries-row.webos-focused,
html[data-platform='tizen'] .bb-tv-libraries-close:focus,
html[data-platform='tizen'] .bb-tv-libraries-close.webos-focused {
  transform: none !important;
}
</style>

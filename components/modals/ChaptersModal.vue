<template>
  <div>
    <tv-modal-shell
      v-if="isTvPlatform"
      v-model="show"
      aria-label="Chapters"
      shell-test-id="chapters-shell"
      panel-test-id="chapters-modal"
      initial-focus="[data-testid^='chapter-row-']"
      :left="360"
      :top="140"
      :width="1200"
      :height="800"
    >
      <header class="bb-tv-chapters-header" data-testid="chapters-header">
        <div class="bb-tv-chapters-title">
          <span class="material-symbols" aria-hidden="true">format_list_bulleted</span>
          <h2>{{ $strings.LabelChapters }}</h2>
          <span class="bb-tv-chapters-count">{{ chapters.length }}</span>
        </div>
        <button type="button" class="bb-tv-chapters-close" data-testid="chapters-close" aria-label="Close chapters" @click="show = false">
          <span class="material-symbols">close</span>
        </button>
      </header>

      <div class="bb-tv-chapters-columns" aria-hidden="true">
        <span />
        <span>{{ $strings.LabelStart }}</span>
        <span>{{ $strings.LabelDuration }}</span>
      </div>

      <section ref="tvContainer" class="bb-tv-chapters-list" role="listbox" aria-label="Chapters">
        <tv-list-row
          v-for="chapter in chapters"
          :key="chapter.id"
          :id="`tv-chapter-row-${chapter.id}`"
          class="bb-tv-chapters-row"
          role="option"
          :selected="currentChapterId === chapter.id"
          :data-testid="`chapter-row-${chapter.id}`"
          @click="clickedOption(chapter)"
        >
          <p class="bb-tv-chapters-row-title">{{ chapter.title }}</p>
          <span class="bb-tv-chapters-row-time">{{ $secondsToTimestamp(chapter.start / _playbackRate) }}</span>
          <span class="bb-tv-chapters-row-time">{{ $secondsToTimestamp(Math.max(0, chapter.end - chapter.start) / _playbackRate) }}</span>
        </tv-list-row>
      </section>
    </tv-modal-shell>

    <modals-modal v-else v-model="show" :width="400" max-width="95%" height="100%" initial-focus="[role='option']">
      <template #outer>
        <div v-if="currentChapter" class="absolute top-10 left-4 z-40 pt-1" style="max-width: 80%">
          <p class="text-white text-lg truncate">{{ chapters.length }} {{ $strings.LabelChapters }}</p>
        </div>
      </template>

      <div class="w-full h-full overflow-hidden absolute top-0 left-0 flex items-center justify-center" @click="show = false">
        <div ref="container" class="w-full overflow-x-hidden overflow-y-auto bg-secondary rounded-lg border border-fg/20" style="max-height: 75%" @click.stop>
          <div class="sticky top-0 z-10 bg-secondary grid grid-cols-[1fr_auto_auto] gap-2 px-3 py-2 border-b border-fg/10 transition-shadow" :class="{ 'shadow-md': isScrolled }">
            <div>
              <p class="text-fg-muted text-sm">{{ $strings.LabelChapters }}</p>
            </div>
            <div class="text-right" style="min-width: 60px">
              <p class="text-fg-muted text-sm" style="letter-spacing: -0.5px">{{ $strings.LabelStart }}</p>
            </div>
            <div class="text-right" style="min-width: 60px">
              <p class="text-fg-muted text-sm" style="letter-spacing: -0.5px">{{ $strings.LabelDuration }}</p>
            </div>
          </div>
          <ul class="h-full w-full" role="listbox" aria-labelledby="listbox-label">
            <li v-for="chapter in chapters" :key="chapter.id" :id="`chapter-row-${chapter.id}`" class="text-fg select-none relative cursor-pointer" :class="currentChapterId === chapter.id ? 'bg-primary bg-opacity-80' : ''" role="option" data-focusable :data-testid="`chapter-row-${chapter.id}`" @click="clickedOption(chapter)">
              <div class="grid grid-cols-[1fr_auto_auto] gap-2 px-3 py-3 items-start">
                <p class="font-normal line-clamp-2 text-sm text-fg/80">{{ chapter.title }}</p>
                <div class="text-right" style="min-width: 60px">
                  <span class="font-mono text-fg-muted text-sm" style="letter-spacing: -0.5px">{{ $secondsToTimestamp(chapter.start / _playbackRate) }}</span>
                </div>
                <div class="text-right" style="min-width: 60px">
                  <span class="font-mono text-fg-muted text-sm" style="letter-spacing: -0.5px">{{ $secondsToTimestamp(Math.max(0, chapter.end - chapter.start) / _playbackRate) }}</span>
                </div>
              </div>

              <div v-show="chapter.id === currentChapterId" class="w-0.5 h-full absolute top-0 left-0 bg-yellow-400" />
            </li>
          </ul>
        </div>
      </div>
    </modals-modal>
  </div>
</template>

<script>
export default {
  props: {
    value: Boolean,
    chapters: {
      type: Array,
      default: () => []
    },
    currentChapter: {
      type: Object,
      default: () => null
    },
    playbackRate: Number
  },
  data() {
    return {
      isScrolled: false
    }
  },
  watch: {
    value(newVal) {
      if (newVal) {
        this.$nextTick(this.scrollToChapter)
      }
    }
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
    isTvPlatform() {
      if (['webos', 'tizen'].includes(this.$platform)) return true
      if (typeof document === 'undefined') return false
      return ['webos', 'tizen'].includes(document.documentElement.dataset.platform)
    },
    _playbackRate() {
      if (!this.playbackRate || isNaN(this.playbackRate)) return 1
      return this.playbackRate
    },
    currentChapterId() {
      return this.currentChapter?.id
    },
    currentChapterTitle() {
      return this.currentChapter?.title || null
    }
  },
  methods: {
    clickedOption(chapter) {
      this.$emit('select', chapter)
    },
    scrollToChapter() {
      if (!this.currentChapterId) return

      const container = this.$refs.container || this.$refs.tvContainer
      if (container) {
        const idPrefix = this.$refs.tvContainer ? 'tv-chapter-row-' : 'chapter-row-'
        const currChapterEl = document.getElementById(`${idPrefix}${this.currentChapterId}`)
        if (currChapterEl) {
          const offsetTop = currChapterEl.offsetTop
          const containerHeight = container.clientHeight
          container.scrollTo({ top: offsetTop - containerHeight / 2 })
        }
      }
    },
    handleScroll() {
      const container = this.$refs.container
      if (container) {
        this.isScrolled = container.scrollTop > 0
      }
    }
  },
  mounted() {
    const container = this.$refs.container
    if (container) {
      container.addEventListener('scroll', this.handleScroll)
    }
  },
  beforeDestroy() {
    const container = this.$refs.container
    if (container) {
      container.removeEventListener('scroll', this.handleScroll)
    }
  }
}
</script>

<style>
.bb-tv-chapters-header {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 76px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 32px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.bb-tv-chapters-title {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.bb-tv-chapters-title .material-symbols {
  color: #1ad691;
  font-size: 24px;
}

.bb-tv-chapters-title h2 {
  margin: 0;
  color: #f3f4f4;
  font-size: 22px;
  font-weight: 700;
}

.bb-tv-chapters-count {
  color: rgba(255, 255, 255, 0.62);
  font-size: 15px;
  font-weight: 600;
}

.bb-tv-chapters-close {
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

.bb-tv-chapters-columns {
  position: absolute;
  top: 76px;
  left: 0;
  width: 100%;
  height: 32px;
  display: grid;
  grid-template-columns: 1fr 140px 140px;
  gap: 16px;
  align-items: center;
  padding: 0 32px;
}

.bb-tv-chapters-columns span {
  color: rgba(255, 255, 255, 0.5);
  font-size: 13px;
  font-weight: 700;
  text-align: right;
}

.bb-tv-chapters-columns span:first-child {
  text-align: left;
}

.bb-tv-chapters-list {
  position: absolute;
  top: 108px;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 12px 32px 24px;
  overflow-x: hidden;
  overflow-y: auto;
}

.bb-tv-chapters-row {
  width: 100%;
  display: grid;
  grid-template-columns: 1fr 140px 140px;
  gap: 16px;
  align-items: center;
  margin-bottom: 8px;
}

.bb-tv-chapters-row-title {
  min-width: 0;
  margin: 0;
  color: #f3f4f4;
  font-size: 16px;
  font-weight: 600;
  text-align: left;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bb-tv-chapters-row-time {
  color: rgba(255, 255, 255, 0.62);
  font-family: var(--font-mono);
  font-size: 14px;
  text-align: right;
}

html[data-platform='webos'] .bb-tv-chapters-row:focus,
html[data-platform='webos'] .bb-tv-chapters-row.webos-focused,
html[data-platform='webos'] .bb-tv-chapters-close:focus,
html[data-platform='webos'] .bb-tv-chapters-close.webos-focused,
html[data-platform='tizen'] .bb-tv-chapters-row:focus,
html[data-platform='tizen'] .bb-tv-chapters-row.webos-focused,
html[data-platform='tizen'] .bb-tv-chapters-close:focus,
html[data-platform='tizen'] .bb-tv-chapters-close.webos-focused {
  transform: none !important;
}
</style>

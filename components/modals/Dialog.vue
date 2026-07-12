<template>
  <div>
    <tv-modal-shell
      v-if="isTvPlatform"
      v-model="show"
      :aria-label="title || 'Options'"
      shell-test-id="dialog-shell"
      panel-test-id="dialog-modal"
      initial-focus="[data-testid^='dialog-option-']"
      :left="tvLeft"
      :top="tvTop"
      :width="tvWidth"
      :height="tvHeight"
    >
      <header v-if="title" class="bb-tv-dialog-header" data-testid="dialog-header">
        <h2>{{ title }}</h2>
        <button type="button" class="bb-tv-dialog-close" data-testid="dialog-close" aria-label="Close" @click="show = false">
          <span class="material-symbols">close</span>
        </button>
      </header>

      <section class="bb-tv-dialog-list" :class="{ 'bb-tv-dialog-list-no-header': !title }" role="listbox" :aria-label="title || 'Options'">
        <tv-list-row v-for="item in itemsToShow" :key="item.value" class="bb-tv-dialog-row" role="option" :data-testid="`dialog-option-${item.value}`" :selected="item.value === selected" @click="clickedOption(item.value)">
          <span v-if="item.icon" class="material-symbols bb-tv-dialog-icon" aria-hidden="true">{{ item.icon }}</span>
          <span class="bb-tv-dialog-label">{{ item.text }}</span>
        </tv-list-row>
      </section>
    </tv-modal-shell>

    <modals-modal v-else v-model="show" :width="width" height="100%" initial-focus="[role='option']">
      <template #outer>
        <div v-if="title" class="absolute top-10 left-4 z-40 pt-1 pb-1.5" style="max-width: 80%">
          <p class="text-white text-xl truncate">{{ title }}</p>
        </div>
      </template>

      <div class="w-full h-full overflow-hidden absolute top-0 left-0 flex items-center justify-center" @click="show = false">
        <div ref="container" class="w-full overflow-x-hidden overflow-y-auto bg-primary rounded-lg border border-fg/20 p-2" style="max-height: 75%" @click.stop>
          <ul class="h-full w-full" role="listbox" aria-labelledby="listbox-label">
            <template v-for="item in itemsToShow">
              <slot :name="item.value" :item="item" :selected="item.value === selected">
                <li :key="item.value" :ref="`item-${item.value}`" class="text-fg select-none relative cursor-pointer hover:bg-black-400" :class="selected === item.value ? 'bg-success bg-opacity-10' : ''" :style="{ paddingTop: itemPaddingY, paddingBottom: itemPaddingY }" role="option" data-focusable @click="clickedOption(item.value)">
                  <div class="relative flex items-center px-3">
                    <span v-if="item.icon" class="material-symbols text-xl mr-2 text-fg text-opacity-80">{{ item.icon }}</span>
                    <p class="font-normal block truncate text-base text-fg text-opacity-80">{{ item.text }}</p>
                  </div>
                </li>
              </slot>
            </template>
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
    title: String,
    items: {
      type: Array,
      default: () => []
    },
    selected: [String, Number], // optional
    itemPaddingY: {
      type: String,
      default: '16px'
    },
    width: {
      type: [String, Number],
      default: 300
    }
  },
  data() {
    return {}
  },
  watch: {
    show: {
      immediate: true,
      handler(newVal) {
        if (newVal) this.$nextTick(this.init)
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
    itemsToShow() {
      return this.items.map((i) => {
        if (typeof i === 'string') {
          return {
            text: i,
            value: i
          }
        }
        return i
      })
    },
    tvWidth() {
      return 640
    },
    tvHeight() {
      const headerHeight = this.title ? 70 : 0
      const rowsHeight = this.itemsToShow.length * 58
      return Math.min(headerHeight + rowsHeight + 40, 860)
    },
    tvLeft() {
      return Math.round((1920 - this.tvWidth) / 2)
    },
    tvTop() {
      return Math.round((1080 - this.tvHeight) / 2)
    }
  },
  methods: {
    clickedOption(action) {
      this.$emit('action', action)
    },
    init() {
      if (this.selected && this.$refs[`item-${this.selected}`]?.[0]) {
        // Set scroll position so that selected item is in the center
        const containerOffset = this.$refs.container.offsetTop + this.$refs.container.clientHeight / 2
        const scrollAmount = this.$refs[`item-${this.selected}`][0].offsetTop - containerOffset
        this.$refs.container.scrollTo({
          top: scrollAmount
        })
      }
    }
  },
  mounted() {}
}
</script>

<style>
.bb-tv-dialog-header {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 70px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.bb-tv-dialog-header h2 {
  min-width: 0;
  margin: 0;
  color: #f3f4f4;
  font-size: 20px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bb-tv-dialog-close {
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  border: 0;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.06);
  color: rgba(255, 255, 255, 0.78);
  display: flex;
  align-items: center;
  justify-content: center;
}

.bb-tv-dialog-list {
  position: absolute;
  top: 70px;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 20px 24px;
  overflow-x: hidden;
  overflow-y: auto;
}

.bb-tv-dialog-list-no-header {
  top: 0;
}

.bb-tv-dialog-row {
  width: 100%;
  height: 52px;
  margin-bottom: 6px;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 0 16px;
}

.bb-tv-dialog-icon {
  color: #1ad691;
  font-size: 20px;
  line-height: 1;
}

.bb-tv-dialog-label {
  min-width: 0;
  color: #f3f4f4;
  font-size: 15px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

html[data-platform='webos'] .bb-tv-dialog-row:focus,
html[data-platform='webos'] .bb-tv-dialog-row.webos-focused,
html[data-platform='webos'] .bb-tv-dialog-close:focus,
html[data-platform='webos'] .bb-tv-dialog-close.webos-focused,
html[data-platform='tizen'] .bb-tv-dialog-row:focus,
html[data-platform='tizen'] .bb-tv-dialog-row.webos-focused,
html[data-platform='tizen'] .bb-tv-dialog-close:focus,
html[data-platform='tizen'] .bb-tv-dialog-close.webos-focused {
  transform: none !important;
}
</style>

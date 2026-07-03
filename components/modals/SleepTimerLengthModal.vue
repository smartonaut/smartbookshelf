<template>
  <tv-modal-shell
    v-if="isTvPlatform"
    v-model="show"
    aria-label="Sleep Timer"
    shell-test-id="sleep-timer-length-shell"
    panel-test-id="sleep-timer-length-modal"
    initial-focus="[data-testid='sleep-timer-length-option-5'], [role='option']"
    :left="600"
    :top="250"
    :width="720"
    :height="580"
    @close="manualTimerModal = false"
  >
    <header class="bb-tv-timer-picker-header">
      <div>
        <p class="bb-tv-timer-picker-eyebrow">SLEEP TIMER</p>
        <h2>{{ $strings.HeaderSleepTimer }}</h2>
      </div>
      <button type="button" class="bb-tv-timer-picker-close" data-focusable aria-label="Close sleep timer" @click="show = false">
        <span class="material-symbols">close</span>
      </button>
    </header>

    <section v-if="manualTimerModal" class="bb-tv-timer-picker-manual" data-testid="sleep-timer-length-custom-panel">
      <button type="button" class="bb-tv-timer-picker-back" data-focusable data-testid="sleep-timer-length-back" @click="manualTimerModal = false">
        <span class="material-symbols">arrow_back</span>
        <span>{{ $strings.ButtonBack }}</span>
      </button>

      <div class="bb-tv-timer-stepper" role="group" :aria-label="$strings.LabelCustomTime">
        <tv-button variant="secondary" icon="remove" aria-label="Decrease sleep timer" data-testid="sleep-timer-length-decrease" @click="decreaseManualTimeout" />
        <p>{{ manualTimeoutMin }} min</p>
        <tv-button variant="secondary" icon="add" aria-label="Increase sleep timer" data-testid="sleep-timer-length-increase" @click="increaseManualTimeout" />
      </div>

      <tv-button variant="primary" class="bb-tv-timer-picker-primary" data-testid="sleep-timer-length-set-custom" @click="clickedOption(manualTimeoutMin)">
        {{ $strings.ButtonSetTimer }}
      </tv-button>
    </section>

    <section v-else class="bb-tv-timer-picker-list" role="listbox" aria-label="Sleep timer choices">
      <tv-list-row
        v-for="timeout in timeouts"
        :key="timeout"
        class="bb-tv-timer-picker-row"
        role="option"
        :data-testid="`sleep-timer-length-option-${timeout}`"
        @click="clickedOption(timeout)"
      >
        <span>{{ timeout }} min</span>
        <span class="material-symbols">chevron_right</span>
      </tv-list-row>

      <tv-list-row class="bb-tv-timer-picker-row" role="option" data-testid="sleep-timer-length-option-end-chapter" @click="clickedChapterOption">
        <span>{{ $strings.LabelEndOfChapter }}</span>
        <span class="material-symbols">chevron_right</span>
      </tv-list-row>

      <tv-list-row class="bb-tv-timer-picker-row" role="option" data-testid="sleep-timer-length-option-custom" @click="manualTimerModal = true">
        <span>{{ $strings.LabelCustomTime }}</span>
        <span class="material-symbols">chevron_right</span>
      </tv-list-row>
    </section>
  </tv-modal-shell>

  <modals-modal v-else v-model="show" :width="200" height="100%" initial-focus="[role='option']">
    <template #outer>
      <div class="absolute top-8 left-4 z-40">
        <p class="text-white text-2xl truncate">{{ $strings.HeaderSleepTimer }}</p>
      </div>
    </template>

    <div
      class="w-full h-full overflow-hidden absolute top-0 left-0 flex items-center justify-center"
      @click="
        show = false
        manualTimerModal = false
      "
    >
      <div class="w-full overflow-x-hidden overflow-y-auto bg-primary rounded-lg border border-white border-opacity-20" style="max-height: 75%" @click.stop>
        <div v-if="manualTimerModal" class="p-4">
          <div class="flex mb-4 cursor-pointer" data-focusable data-testid="sleep-timer-length-back" role="button" @click="manualTimerModal = false">
            <span class="material-symbols text-3xl">arrow_back</span>
          </div>
          <div class="flex my-2 justify-between">
            <ui-btn @click="decreaseManualTimeout" class="w-9 h-9" :padding-x="0" small style="max-width: 36px"><span class="material-symbols">remove</span></ui-btn>
            <p class="text-2xl font-mono text-center">{{ manualTimeoutMin }} min</p>
            <ui-btn @click="increaseManualTimeout" class="w-9 h-9" :padding-x="0" small style="max-width: 36px"><span class="material-symbols">add</span></ui-btn>
          </div>
          <ui-btn @click="clickedOption(manualTimeoutMin)" class="w-full">{{ $strings.ButtonSetTimer }}</ui-btn>
        </div>
        <ul v-else class="h-full w-full" role="listbox" aria-labelledby="listbox-label">
          <template v-for="timeout in timeouts">
            <li :key="timeout" class="text-fg select-none relative py-4 cursor-pointer hover:bg-black-400" role="option" data-focusable :data-testid="`sleep-timer-length-option-${timeout}`" @click="clickedOption(timeout)">
              <div class="flex items-center justify-center">
                <span class="font-normal block truncate text-lg">{{ timeout }} min</span>
              </div>
            </li>
          </template>
          <li class="text-fg select-none relative py-4 cursor-pointer hover:bg-black-400" role="option" data-focusable data-testid="sleep-timer-length-option-end-chapter" @click="clickedChapterOption">
            <div class="flex items-center justify-center">
              <span class="font-normal block truncate text-lg text-center">{{ $strings.LabelEndOfChapter }}</span>
            </div>
          </li>
          <li class="text-fg select-none relative py-4 cursor-pointer hover:bg-black-400" role="option" data-focusable data-testid="sleep-timer-length-option-custom" @click="manualTimerModal = true">
            <div class="flex items-center justify-center">
              <span class="font-normal block truncate text-lg text-center">{{ $strings.LabelCustomTime }}</span>
            </div>
          </li>
        </ul>
      </div>
    </div>
  </modals-modal>
</template>

<script>
export default {
  props: {
    value: Boolean
  },
  data() {
    return {
      manualTimerModal: null,
      manualTimeoutMin: 1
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
    timeouts() {
      return [5, 10, 15, 30, 45, 60, 90]
    },
    isTvPlatform() {
      if (['webos', 'tizen'].includes(this.$platform)) return true
      if (typeof document === 'undefined') return false
      return ['webos', 'tizen'].includes(document.documentElement.dataset.platform)
    }
  },
  watch: {
    manualTimerModal(newVal) {
      if (!this.isTvPlatform || !this.show) return
      const selector = newVal ? '[data-testid="sleep-timer-length-back"]' : '[data-testid="sleep-timer-length-option-5"]'
      this.focusTvTarget(selector)
    }
  },
  methods: {
    async clickedChapterOption() {
      await this.$hapticsImpact()
      this.show = false
      this.$nextTick(() => this.$emit('change', 0))
    },
    async clickedOption(timeoutMin) {
      await this.$hapticsImpact()
      const timeout = timeoutMin * 1000 * 60
      this.show = false
      this.manualTimerModal = false
      this.$nextTick(() => this.$emit('change', timeout))
    },
    async increaseManualTimeout() {
      await this.$hapticsImpact()
      this.manualTimeoutMin++
    },
    async decreaseManualTimeout() {
      await this.$hapticsImpact()
      if (this.manualTimeoutMin > 1) this.manualTimeoutMin--
    },
    focusTvTarget(selector) {
      this.$nextTick(() => {
        const target = this.$el?.querySelector?.(selector)
        if (!target) return
        const tvRemote = this.$tvRemote || window.$nuxt?.$tvRemote
        if (tvRemote) tvRemote.setFocus(target)
        else target.focus()
      })
    }
  },
  mounted() {}
}
</script>

<style>
.bb-tv-timer-picker-header {
  height: 96px;
  padding: 28px 32px 20px;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12);
}

.bb-tv-timer-picker-eyebrow {
  margin: 0 0 8px;
  color: rgba(255, 255, 255, 0.58);
  font-size: 13px;
  font-weight: 700;
  line-height: 16px;
  text-transform: uppercase;
}

.bb-tv-timer-picker-header h2 {
  margin: 0;
  color: #ffffff;
  font-size: 32px;
  font-weight: 700;
  line-height: 38px;
}

.bb-tv-timer-picker-close {
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.72);
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 6px;
}

.bb-tv-timer-picker-list {
  height: 484px;
  padding: 20px 24px 24px;
  overflow-y: auto;
}

.bb-tv-timer-picker-row {
  width: 100%;
  height: 52px;
  margin-bottom: 8px;
  padding: 0 18px 0 22px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: #ffffff;
  font-size: 22px;
  font-weight: 600;
  text-align: left;
}

.bb-tv-timer-picker-manual {
  height: 484px;
  padding: 28px 32px 32px;
  display: flex;
  flex-direction: column;
  gap: 28px;
}

.bb-tv-timer-picker-back {
  width: 180px;
  height: 52px;
  display: flex;
  align-items: center;
  gap: 10px;
  justify-content: center;
  color: #ffffff;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 6px;
  font-size: 18px;
  font-weight: 700;
}

.bb-tv-timer-stepper {
  min-height: 170px;
  display: grid;
  grid-template-columns: 180px 1fr 180px;
  gap: 22px;
  align-items: center;
}

.bb-tv-timer-stepper p {
  margin: 0;
  color: #ffffff;
  font-family: monospace;
  font-size: 56px;
  font-weight: 700;
  line-height: 1;
  text-align: center;
}

.bb-tv-timer-picker-primary {
  align-self: stretch;
}

html[data-platform='webos'] .bb-tv-timer-picker-row:focus,
html[data-platform='webos'] .bb-tv-timer-picker-row.webos-focused,
html[data-platform='webos'] .bb-tv-timer-picker-close:focus,
html[data-platform='webos'] .bb-tv-timer-picker-close.webos-focused,
html[data-platform='webos'] .bb-tv-timer-picker-back:focus,
html[data-platform='webos'] .bb-tv-timer-picker-back.webos-focused,
html[data-platform='tizen'] .bb-tv-timer-picker-row:focus,
html[data-platform='tizen'] .bb-tv-timer-picker-row.webos-focused,
html[data-platform='tizen'] .bb-tv-timer-picker-close:focus,
html[data-platform='tizen'] .bb-tv-timer-picker-close.webos-focused,
html[data-platform='tizen'] .bb-tv-timer-picker-back:focus,
html[data-platform='tizen'] .bb-tv-timer-picker-back.webos-focused {
  transform: none;
}
</style>

<template>
  <tv-modal-shell v-model="show" aria-label="Sleep Timer" panel-test-id="sleep-timer-modal" :left="600" :top="250" :width="720" :height="580">
    <header class="bb-tv-sleep-header" data-testid="sleep-timer-header">
      <span class="material-symbols bb-tv-sleep-icon" aria-hidden="true">bedtime</span>
      <h2>{{ $strings.HeaderSleepTimer }}</h2>
    </header>

    <section class="bb-tv-sleep-body" data-testid="sleep-timer-body">
      <template v-if="manualTimerModal">
        <button type="button" class="bb-tv-sleep-back" data-focusable @click="manualTimerModal = false">
          <span class="material-symbols" aria-hidden="true">arrow_back</span>
          <span>{{ $strings.ButtonBack }}</span>
        </button>
        <div class="bb-tv-sleep-stepper" data-testid="sleep-timer-manual-stepper">
          <button type="button" data-focusable @click="decreaseManualTimeout"><span class="material-symbols">remove</span></button>
          <p>{{ manualTimeoutMin }} min</p>
          <button type="button" data-focusable @click="increaseManualTimeout"><span class="material-symbols">add</span></button>
        </div>
        <button type="button" class="bb-tv-sleep-primary" data-focusable @click="clickedOption(manualTimeoutMin)">{{ $strings.ButtonSetTimer }}</button>
      </template>

      <template v-else-if="sleepTimerRunning">
        <p class="bb-tv-sleep-eyebrow">TIMER REMAINING</p>
        <div class="bb-tv-sleep-stepper bb-tv-sleep-running" data-testid="sleep-timer-running-stepper">
          <button type="button" data-focusable @click="decreaseSleepTime"><span class="material-symbols">remove</span></button>
          <p>{{ timeRemainingPretty }}</p>
          <button type="button" data-focusable @click="increaseSleepTime"><span class="material-symbols">add</span></button>
        </div>
        <button type="button" class="bb-tv-sleep-primary" data-focusable @click="cancelSleepTimer">{{ isAuto ? $strings.ButtonDisableAutoTimer : $strings.ButtonCancelTimer }}</button>
      </template>

      <template v-else>
        <p class="bb-tv-sleep-eyebrow" data-testid="sleep-timer-eyebrow">STOP PLAYBACK AFTER</p>
        <div class="bb-tv-sleep-options" role="listbox" aria-label="Sleep timer options">
          <button v-for="timeout in timeouts" :key="timeout" type="button" class="bb-tv-sleep-option" data-focusable :data-testid="`sleep-timer-option-${timeout}`" role="option" @click="clickedOption(timeout)">
            <span>{{ timeout }} min</span>
          </button>
        </div>
      </template>
    </section>

    <footer class="bb-tv-sleep-footer" data-testid="sleep-timer-footer">
      <p>Playback will pause when timer ends</p>
      <button type="button" class="bb-tv-sleep-done" data-focusable data-testid="sleep-timer-done" @click="show = false">Done</button>
    </footer>
  </tv-modal-shell>
</template>

<script>
import { Dialog } from '@capacitor/dialog'

export default {
  props: {
    value: Boolean,
    currentTime: Number,
    sleepTimerRunning: Boolean,
    currentEndOfChapterTime: Number,
    isAuto: Boolean
  },
  data() {
    return {
      manualTimerModal: false,
      manualTimeoutMin: 1
    }
  },
  computed: {
    show: {
      get() {
        return this.value
      },
      set(val) {
        if (!val) {
          this.manualTimerModal = false
        }
        this.$emit('input', val)
      }
    },
    timeouts() {
      return [5, 10, 15, 30, 45, 60, 90]
    },
    timeRemainingPretty() {
      if (this.currentTime <= 0) return '0:00'
      return this.$secondsToTimestamp(this.currentTime)
    },
    isIos() {
      return this.$platform === 'ios'
    }
  },
  methods: {
    async clickedChapterOption() {
      await this.$hapticsImpact()
      this.show = false
      this.$nextTick(() => this.$emit('change', { time: this.currentEndOfChapterTime * 1000, isChapterTime: true }))
    },
    async clickedOption(timeoutMin) {
      await this.$hapticsImpact()
      const timeout = timeoutMin * 1000 * 60
      this.show = false
      this.manualTimerModal = false
      this.$nextTick(() => this.$emit('change', { time: timeout, isChapterTime: false }))
    },
    async cancelSleepTimer() {
      if (this.isAuto) {
        const { value } = await Dialog.confirm({
          title: this.$strings.HeaderConfirm,
          message: this.$strings.MessageConfirmDisableAutoTimer
        })
        if (!value) return
      }

      await this.$hapticsImpact()
      this.$emit('cancel')
      this.show = false
    },
    async increaseSleepTime() {
      await this.$hapticsImpact()
      this.$emit('increase')
    },
    async decreaseSleepTime() {
      await this.$hapticsImpact()
      this.$emit('decrease')
    },
    async increaseManualTimeout() {
      await this.$hapticsImpact()
      this.manualTimeoutMin++
    },
    async decreaseManualTimeout() {
      await this.$hapticsImpact()
      if (this.manualTimeoutMin > 1) this.manualTimeoutMin--
    }
  },
  mounted() {}
}
</script>

<style>
.bb-tv-sleep-header {
  position: absolute;
  top: 0;
  left: 0;
  width: 720px;
  height: 80px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.bb-tv-sleep-icon {
  position: absolute;
  top: 23px;
  left: 32px;
  width: 28px;
  height: 34px;
  color: #1ad691;
  font-size: 28px;
  line-height: 34px;
}

.bb-tv-sleep-header h2 {
  position: absolute;
  top: 25px;
  right: 16px;
  width: 127px;
  height: 30px;
  margin: 0;
  color: #ffffff;
  font-size: 24px;
  font-weight: 700;
  line-height: 30px;
  text-align: right;
}

.bb-tv-sleep-body {
  position: absolute;
  top: 80px;
  left: 0;
  width: 720px;
  height: 420px;
}

.bb-tv-sleep-eyebrow {
  position: absolute;
  top: 8px;
  left: 24px;
  width: 158px;
  height: 15px;
  margin: 0;
  color: #a0a6ac;
  font-size: 12px;
  font-weight: 700;
  line-height: 15px;
  letter-spacing: 0;
}

.bb-tv-sleep-options {
  position: absolute;
  top: 27px;
  left: 24px;
  width: 672px;
}

.bb-tv-sleep-option {
  display: flex;
  align-items: center;
  width: 672px;
  height: 48px;
  margin: 0 0 4px;
  padding: 0 20px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: #ffffff;
  font-size: 18px;
  font-weight: 600;
  line-height: 22px;
  text-align: left;
}

.bb-tv-sleep-back {
  position: absolute;
  top: 24px;
  left: 24px;
  display: flex;
  align-items: center;
  gap: 10px;
  width: 180px;
  height: 44px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: #ffffff;
  font-size: 16px;
  font-weight: 700;
}

.bb-tv-sleep-stepper {
  position: absolute;
  top: 128px;
  left: 166px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 388px;
  height: 72px;
}

.bb-tv-sleep-running {
  top: 96px;
}

.bb-tv-sleep-stepper button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border: 0;
  border-radius: 8px;
  background: #383838;
  color: #ffffff;
}

.bb-tv-sleep-stepper p {
  width: 220px;
  margin: 0;
  color: #ffffff;
  font-family: var(--font-mono);
  font-size: 34px;
  font-weight: 700;
  line-height: 40px;
  text-align: center;
}

.bb-tv-sleep-primary {
  position: absolute;
  top: 236px;
  left: 176px;
  width: 368px;
  height: 52px;
  border: 0;
  border-radius: 8px;
  background: #1ad691;
  color: #232323;
  font-size: 16px;
  font-weight: 800;
}

.bb-tv-sleep-footer {
  position: absolute;
  top: 500px;
  left: 0;
  width: 720px;
  height: 80px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
}

.bb-tv-sleep-footer p {
  position: absolute;
  top: 31px;
  left: 32px;
  width: 200px;
  height: 16px;
  margin: 0;
  color: #a0a6ac;
  font-size: 13px;
  line-height: 16px;
}

.bb-tv-sleep-done {
  position: absolute;
  top: 18px;
  left: 541px;
  width: 147px;
  height: 42px;
  border: 0;
  border-radius: 8px;
  background: #383838;
  color: #ffffff;
  font-size: 16px;
  font-weight: 700;
}

.bb-tv-sleep-option.webos-focused,
.bb-tv-sleep-option:focus,
.bb-tv-sleep-back.webos-focused,
.bb-tv-sleep-back:focus,
.bb-tv-sleep-primary.webos-focused,
.bb-tv-sleep-primary:focus,
.bb-tv-sleep-done.webos-focused,
.bb-tv-sleep-done:focus,
.bb-tv-sleep-stepper button.webos-focused,
.bb-tv-sleep-stepper button:focus {
  transform: none !important;
  background: #1ad691;
  color: #232323;
  box-shadow: inset 0 0 0 2px #e6edf3;
  outline: none;
}
</style>

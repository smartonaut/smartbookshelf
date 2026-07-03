<template>
  <tv-modal-shell v-model="show" aria-label="Playback Speed" panel-test-id="speed-picker-modal" initial-focus="[data-testid='speed-picker-preset-1']" :left="680" :top="230" :width="560" :height="620">
    <header class="bb-tv-speed-header" data-testid="speed-picker-header">
      <div class="bb-tv-speed-title">
        <span class="material-symbols" aria-hidden="true">bolt</span>
        <h2>{{ $strings.LabelPlaybackSpeed }}</h2>
      </div>
      <button type="button" class="bb-tv-speed-close" data-focusable aria-label="Close playback speed" @click="show = false">
        <span class="material-symbols" aria-hidden="true">close</span>
      </button>
    </header>

    <section class="bb-tv-speed-current" data-testid="speed-picker-current">
      <p class="bb-tv-speed-value" data-testid="speed-picker-value">{{ speedLabel }}</p>
      <p class="bb-tv-speed-caption">Normal speed</p>
    </section>

    <section class="bb-tv-speed-slider" data-testid="speed-picker-slider" aria-hidden="true">
      <div class="bb-tv-speed-slider-track" />
      <div class="bb-tv-speed-slider-fill" :style="{ width: `${sliderPercent * 480}px` }" />
      <div class="bb-tv-speed-slider-knob" :style="{ left: `${sliderPercent * 480 - 12}px` }" />
    </section>
    <p class="bb-tv-speed-min">0.5×</p>
    <p class="bb-tv-speed-max">3.0×</p>

    <section class="bb-tv-speed-presets" data-testid="speed-picker-presets" role="listbox" aria-label="Playback speed presets">
      <button
        v-for="preset in speedPresets"
        :key="preset.rate"
        type="button"
        class="bb-tv-speed-preset"
        :class="{ 'bb-tv-speed-preset-active': preset.rate === selected }"
        :style="{ top: `${preset.top}px`, left: `${preset.left}px`, width: `${preset.width}px` }"
        data-focusable
        :data-testid="`speed-picker-preset-${preset.rate}`"
        role="option"
        :aria-selected="preset.rate === selected ? 'true' : 'false'"
        @click="selectRate(preset.rate)"
      >
        {{ preset.label }}
      </button>
    </section>

    <footer class="bb-tv-speed-footer" data-testid="speed-picker-footer">
      <button type="button" class="bb-tv-speed-reset" data-focusable data-testid="speed-picker-reset" @click="resetSpeed">Reset to 1.0×</button>
      <button type="button" class="bb-tv-speed-done" data-focusable data-testid="speed-picker-done" @click="show = false">Done</button>
    </footer>
  </tv-modal-shell>
</template>

<script>
export default {
  props: {
    value: Boolean,
    playbackRate: Number
  },
  data() {
    return {
      currentPlaybackRate: 0,
      MIN_SPEED: 0.5,
      MAX_SPEED: 10
    }
  },
  watch: {
    show(newVal) {
      if (newVal) {
        this.currentPlaybackRate = this.selected
      } else if (this.currentPlaybackRate !== this.selected) {
        this.$emit('change', this.selected)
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
    selected: {
      get() {
        return this.playbackRate
      },
      set(val) {
        this.$emit('update:playbackRate', val)
      }
    },
    rates() {
      return [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3]
    },
    speedPresets() {
      const positions = [
        { left: 32, top: 16, width: 53 },
        { left: 93, top: 16, width: 60 },
        { left: 161, top: 16, width: 53 },
        { left: 222, top: 16, width: 60 },
        { left: 290, top: 16, width: 53 },
        { left: 351, top: 16, width: 60 },
        { left: 419, top: 16, width: 53 },
        { left: 32, top: 48, width: 53 },
        { left: 93, top: 48, width: 53 }
      ]
      return this.rates.map((rate, index) => ({
        ...positions[index],
        rate,
        label: `${rate}×`
      }))
    },
    speedLabel() {
      return `${Number(this.selected || 1).toFixed(2)}×`
    },
    sliderPercent() {
      const min = 0.5
      const max = 1.5
      return Math.max(0, Math.min(1, (Number(this.selected || 1) - min) / (max - min)))
    },
    canIncrement() {
      return this.playbackRate + 0.1 <= this.MAX_SPEED
    },
    canDecrement() {
      return this.playbackRate - 0.1 >= this.MIN_SPEED
    }
  },
  methods: {
    increment() {
      if (this.selected + 0.1 > this.MAX_SPEED) return
      var newPlaybackRate = this.selected + 0.1
      this.selected = Number(newPlaybackRate.toFixed(1))
    },
    decrement() {
      if (this.selected - 0.1 < this.MIN_SPEED) return
      var newPlaybackRate = this.selected - 0.1
      this.selected = Number(newPlaybackRate.toFixed(1))
    },
    selectRate(rate) {
      this.selected = Number(rate)
    },
    resetSpeed() {
      this.selected = 1
    },
    clickedOption(rate) {
      this.selected = Number(rate)
      this.show = false
      this.$emit('change', Number(rate))
    }
  },
  mounted() {}
}
</script>

<style>
button.icon-num-btn:disabled {
  cursor: not-allowed;
}
button.icon-num-btn:disabled::before {
  background-color: rgba(0, 0, 0, 0.2);
}
button.icon-num-btn:disabled span {
  color: #777;
}

.bb-tv-speed-header {
  position: absolute;
  top: 0;
  left: 0;
  width: 560px;
  height: 80px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.bb-tv-speed-title {
  position: absolute;
  top: 23px;
  left: 32px;
  display: flex;
  align-items: center;
  gap: 12px;
  width: 208px;
  height: 34px;
}

.bb-tv-speed-title .material-symbols {
  color: #1ad691;
  font-size: 30px;
  line-height: 34px;
}

.bb-tv-speed-title h2 {
  margin: 0;
  color: #ffffff;
  font-size: 24px;
  font-weight: 700;
  line-height: 30px;
}

.bb-tv-speed-close {
  position: absolute;
  top: 17px;
  left: 449px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 95px;
  height: 46px;
  border: 0;
  border-radius: 8px;
  background: #383838;
  color: #ffffff;
}

.bb-tv-speed-current {
  position: absolute;
  top: 80px;
  left: 0;
  width: 560px;
  height: 160px;
  text-align: center;
}

.bb-tv-speed-value {
  position: absolute;
  top: 32px;
  left: 193px;
  width: 174px;
  height: 91px;
  margin: 0;
  color: #ffffff;
  font-family: var(--font-mono);
  font-size: 64px;
  font-weight: 700;
  line-height: 82px;
}

.bb-tv-speed-caption {
  position: absolute;
  top: 131px;
  left: 239px;
  width: 82px;
  height: 18px;
  margin: 0;
  color: #a0a6ac;
  font-size: 14px;
  line-height: 18px;
}

.bb-tv-speed-slider {
  position: absolute;
  top: 240px;
  left: 0;
  width: 480px;
  height: 32px;
}

.bb-tv-speed-slider-track,
.bb-tv-speed-slider-fill {
  position: absolute;
  top: 13px;
  left: 0;
  height: 6px;
  border-radius: 999px;
}

.bb-tv-speed-slider-track {
  width: 480px;
  background: #242525;
}

.bb-tv-speed-slider-fill {
  background: #1ad691;
}

.bb-tv-speed-slider-knob {
  position: absolute;
  top: 4px;
  width: 24px;
  height: 24px;
  border-radius: 999px;
  background: #ffffff;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.4);
}

.bb-tv-speed-min,
.bb-tv-speed-max {
  position: absolute;
  left: 0;
  width: 40px;
  height: 16px;
  margin: 0;
  color: #a0a6ac;
  font-size: 12px;
  line-height: 16px;
}

.bb-tv-speed-min {
  top: 272px;
}

.bb-tv-speed-max {
  top: 288px;
}

.bb-tv-speed-presets {
  position: absolute;
  top: 304px;
  left: 0;
  width: 560px;
  height: 80px;
}

.bb-tv-speed-preset {
  position: absolute;
  height: 32px;
  border: 0;
  border-radius: 8px;
  background: #383838;
  color: #ffffff;
  font-size: 14px;
  font-weight: 700;
  line-height: 18px;
}

.bb-tv-speed-footer {
  position: absolute;
  top: 384px;
  left: 0;
  width: 560px;
  height: 70px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
}

.bb-tv-speed-reset {
  position: absolute;
  top: 14.5px;
  left: 32px;
  width: 146px;
  height: 39px;
  border: 0;
  border-radius: 8px;
  background: #383838;
  color: #ffffff;
  font-size: 13px;
  font-weight: 700;
}

.bb-tv-speed-done {
  position: absolute;
  top: 13px;
  left: 433px;
  width: 95px;
  height: 42px;
  border: 0;
  border-radius: 8px;
  background: #1ad691;
  color: #232323;
  font-size: 16px;
  font-weight: 800;
}

.bb-tv-speed-close.webos-focused,
.bb-tv-speed-close:focus,
.bb-tv-speed-preset.webos-focused,
.bb-tv-speed-preset:focus,
.bb-tv-speed-reset.webos-focused,
.bb-tv-speed-reset:focus,
.bb-tv-speed-done.webos-focused,
.bb-tv-speed-done:focus {
  transform: none !important;
  background: #1ad691;
  color: #232323;
  box-shadow: inset 0 0 0 2px #e6edf3;
  outline: none;
}

.bb-tv-speed-preset-active {
  background: #1ad691;
  color: #232323;
}
</style>

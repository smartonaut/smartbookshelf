<template>
  <div class="bb-tv-keyboard-modal" data-testid="tv-keyboard-modal" role="dialog" aria-modal="true" :aria-label="`${fieldLabel} keyboard`" @keydown.esc.prevent="close" @keydown.stop>
    <div class="bb-tv-keyboard-scrim" data-testid="tv-keyboard-scrim" />

    <div class="bb-tv-keyboard-header" data-testid="tv-keyboard-header">
      <p class="bb-tv-keyboard-label">{{ fieldLabel }}</p>
      <div class="bb-tv-keyboard-input" data-testid="tv-keyboard-input-value">
        <span>{{ displayValue }}</span>
        <span class="bb-tv-keyboard-cursor" aria-hidden="true" />
      </div>
    </div>

    <div class="bb-tv-keyboard-suggestions" data-testid="tv-keyboard-suggestions">
      <span v-if="suggestions.length" class="bb-tv-keyboard-suggestions-label">SUGGESTIONS:</span>
      <button
        v-for="(suggestion, index) in suggestions"
        :key="suggestion"
        type="button"
        class="bb-tv-keyboard-suggestion"
        :style="{ left: `${134 + index * 63}px` }"
        data-focusable
        :data-testid="`tv-keyboard-suggestion-${suggestion}`"
        @click="applySuggestion(suggestion)"
      >
        {{ suggestion }}
      </button>
    </div>

    <div class="bb-tv-keyboard-panel" data-testid="tv-keyboard-panel">
      <div v-for="(row, rowIndex) in activeRows" :key="rowIndex" class="bb-tv-keyboard-row" :data-testid="`tv-keyboard-row-${rowIndex + 1}`">
        <button
          v-for="key in row"
          :key="`${key.action || 'char'}-${key.label}`"
          type="button"
          class="bb-tv-keyboard-key"
          :class="{ 'bb-tv-keyboard-key-active': key.action === 'shift' && shiftActive }"
          :style="{ width: `${key.width}px` }"
          data-focusable
          :data-testid="`tv-keyboard-key-${key.testid || key.label.toLowerCase()}`"
          @click="pressKey(key)"
        >
          <span v-if="key.icon" class="material-symbols" aria-hidden="true">{{ key.icon }}</span>
          <span v-else>{{ key.label }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script>
const LETTER_ROWS = [
  '1234567890'.split('').map((label) => ({ label, value: label, width: 56 })),
  'qwertyuiop'.split('').map((label) => ({ label, value: label, width: 70 })),
  'asdfghjkl'.split('').map((label) => ({ label, value: label, width: 70 })),
  [
    { label: 'Shift', action: 'shift', icon: 'shift', width: 90, testid: 'shift' },
    ...'zxcvbnm'.split('').map((label) => ({ label, value: label, width: 70 })),
    { label: 'Backspace', action: 'backspace', icon: 'backspace', width: 90, testid: 'backspace' }
  ],
  [
    { label: '123', action: 'symbols', width: 100, testid: 'symbols' },
    { label: 'Space', action: 'space', width: 540, testid: 'space' },
    { label: 'Done', action: 'done', width: 140, testid: 'done' }
  ]
]

const SYMBOL_ROWS = [
  '1234567890'.split('').map((label) => ({ label, value: label, width: 56 })),
  ['.', ':', '/', '-', '_', '@', '#', '?', '&', '='].map((label) => ({ label, value: label, width: 70 })),
  ['+', '%', '$', '!', '~', ',', ';', '(', ')'].map((label) => ({ label, value: label, width: 70 })),
  [
    { label: 'ABC', action: 'letters', width: 90, testid: 'letters' },
    ...['[', ']', '{', '}', '<', '>', '*'].map((label) => ({ label, value: label, width: 70 })),
    { label: 'Backspace', action: 'backspace', icon: 'backspace', width: 90, testid: 'backspace' }
  ],
  [
    { label: 'ABC', action: 'letters', width: 100, testid: 'letters-wide' },
    { label: 'Space', action: 'space', width: 540, testid: 'space' },
    { label: 'Done', action: 'done', width: 140, testid: 'done' }
  ]
]

export default {
  props: {
    fieldLabel: {
      type: String,
      required: true
    },
    value: {
      type: String,
      default: ''
    },
    password: Boolean,
    suggestions: {
      type: Array,
      default: () => []
    }
  },
  data() {
    return {
      shiftActive: false,
      symbolMode: false
    }
  },
  computed: {
    displayValue() {
      if (!this.password) return this.value
      return '*'.repeat(this.value.length)
    },
    activeRows() {
      const rows = this.symbolMode ? SYMBOL_ROWS : LETTER_ROWS
      if (!this.shiftActive || this.symbolMode) return rows
      return rows.map((row) =>
        row.map((key) => {
          if (!key.value || !/[a-z]/.test(key.value)) return key
          return { ...key, label: key.label.toUpperCase(), value: key.value.toUpperCase() }
        })
      )
    }
  },
  mounted() {
    this.$nextTick(() => {
      const firstKey = this.$el.querySelector('[data-testid="tv-keyboard-key-1"]')
      if (this.$tvRemote && firstKey) this.$tvRemote.setFocus(firstKey)
      else if (firstKey) firstKey.focus()
    })
  },
  methods: {
    emitValue(value) {
      this.$emit('input', value)
    },
    pressKey(key) {
      if (key.action === 'shift') {
        this.shiftActive = !this.shiftActive
        return
      }
      if (key.action === 'symbols') {
        this.symbolMode = true
        this.shiftActive = false
        return
      }
      if (key.action === 'letters') {
        this.symbolMode = false
        this.shiftActive = false
        return
      }
      if (key.action === 'backspace') {
        this.emitValue(this.value.slice(0, -1))
        return
      }
      if (key.action === 'space') {
        this.emitValue(`${this.value} `)
        return
      }
      if (key.action === 'done') {
        this.$emit('confirm')
        return
      }
      if (key.value) {
        this.emitValue(`${this.value}${key.value}`)
        if (this.shiftActive) this.shiftActive = false
      }
    },
    applySuggestion(suggestion) {
      const text = this.value || ''
      const lastDot = text.lastIndexOf('.')
      if (lastDot >= 0) {
        this.emitValue(`${text.slice(0, lastDot + 1)}${suggestion}`)
      } else {
        this.emitValue(`${text}${suggestion}`)
      }
    },
    close() {
      this.$emit('close')
    }
  }
}
</script>

<style>
.bb-tv-keyboard-modal {
  position: fixed;
  inset: 0;
  z-index: 120;
  width: 1920px;
  height: 1080px;
  overflow: hidden;
  background: #232323;
  color: #ffffff;
  font-family: var(--font-sans);
}

.bb-tv-keyboard-scrim {
  position: absolute;
  top: 0;
  left: 0;
  width: 1920px;
  height: 460px;
  background: #000000;
}

.bb-tv-keyboard-header {
  position: absolute;
  top: 0;
  left: 0;
  width: 1920px;
  height: 64px;
  background: #383838;
}

.bb-tv-keyboard-label {
  position: absolute;
  top: 23px;
  left: 32px;
  width: 90px;
  height: 18px;
  margin: 0;
  color: #e6edf3;
  font-size: 14px;
  font-weight: 600;
  line-height: 18px;
}

.bb-tv-keyboard-input {
  position: absolute;
  top: 10px;
  left: 138px;
  display: flex;
  align-items: center;
  width: 600px;
  height: 44px;
  overflow: hidden;
  border-radius: 8px;
  background: #2f3030;
  color: #ffffff;
  font-size: 16px;
  line-height: 20px;
}

.bb-tv-keyboard-input span:first-child {
  display: block;
  max-width: 560px;
  margin-left: 16px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bb-tv-keyboard-cursor {
  display: block;
  width: 2px;
  height: 20px;
  margin-left: 4px;
  background: #1ad691;
}

.bb-tv-keyboard-suggestions {
  position: absolute;
  top: 80px;
  left: 0;
  width: 1920px;
  height: 60px;
}

.bb-tv-keyboard-suggestions-label {
  position: absolute;
  top: 23px;
  left: 32px;
  width: 90px;
  height: 14px;
  color: #a0a6ac;
  font-size: 12px;
  font-weight: 700;
  line-height: 14px;
}

.bb-tv-keyboard-suggestion {
  position: absolute;
  top: 12.5px;
  width: 51px;
  height: 35px;
  border: 0;
  border-radius: 8px;
  background: #383838;
  color: #e6edf3;
  font-size: 16px;
  font-weight: 600;
  line-height: 19px;
}

.bb-tv-keyboard-panel {
  position: absolute;
  top: 180px;
  left: 320px;
  width: 1280px;
  height: 880px;
  overflow: hidden;
  border-radius: 12px;
  background: #383838;
  box-shadow: 0 -8px 24px rgba(0, 0, 0, 0.6);
}

.bb-tv-keyboard-row {
  position: absolute;
  left: 16px;
  display: flex;
  gap: 6px;
  height: 64px;
}

.bb-tv-keyboard-row[data-testid='tv-keyboard-row-1'] {
  top: 20px;
}

.bb-tv-keyboard-row[data-testid='tv-keyboard-row-2'] {
  top: 96px;
  gap: 6px;
}

.bb-tv-keyboard-row[data-testid='tv-keyboard-row-3'] {
  top: 172px;
  gap: 6px;
}

.bb-tv-keyboard-row[data-testid='tv-keyboard-row-4'] {
  top: 248px;
  gap: 6px;
}

.bb-tv-keyboard-row[data-testid='tv-keyboard-row-5'] {
  top: 324px;
  gap: 6px;
}

.bb-tv-keyboard-key {
  height: 64px;
  border: 0;
  border-radius: 8px;
  background: #2f3030;
  color: #e6edf3;
  font-size: 24px;
  font-weight: 600;
  line-height: 28px;
  outline: none;
}

.bb-tv-keyboard-key .material-symbols {
  font-size: 28px;
  line-height: 28px;
}

.bb-tv-keyboard-key-active,
.bb-tv-keyboard-key.webos-focused,
.bb-tv-keyboard-key:focus,
.bb-tv-keyboard-suggestion.webos-focused,
.bb-tv-keyboard-suggestion:focus {
  transform: none !important;
  background: #1ad691;
  color: #232323;
  box-shadow: inset 0 0 0 2px #e6edf3;
}
</style>

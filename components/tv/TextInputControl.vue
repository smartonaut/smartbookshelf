<template>
  <div
    class="bb-tv-text-input-control"
    :class="{ 'bb-tv-text-input-control-empty': !value, 'bb-tv-text-input-control-editing': nativeEditing }"
    data-focusable
    data-tv-input-control
    tabindex="-1"
    role="button"
    :aria-label="ariaLabel || placeholder || 'Edit text'"
    @click="handleClick"
    @focus="$emit('focus')"
  >
    <input
      v-if="nativeInput"
      ref="nativeInput"
      class="bb-tv-text-input-native"
      data-tv-skip
      tabindex="-1"
      :data-testid="nativeInputTestId || null"
      :type="password ? 'password' : inputType"
      :value="value || ''"
      :placeholder="placeholder"
      :autocomplete="autocomplete"
      :autocorrect="autocorrect"
      :autocapitalize="autocapitalize"
      :inputmode="inputmode"
      @input="handleNativeInput"
      @focus="handleNativeFocus"
      @blur="handleNativeBlur"
      @keydown="handleNativeKeydown"
    />
    <span v-if="prependIcon" class="material-symbols bb-tv-text-input-icon" aria-hidden="true">{{ prependIcon }}</span>
    <span class="bb-tv-text-input-value">{{ value || placeholder }}</span>
    <button
      v-if="clearable && value"
      type="button"
      class="bb-tv-text-input-clear"
      data-focusable
      aria-label="Clear text"
      @click.stop="$emit('clear')"
    >
      <span class="material-symbols" aria-hidden="true">close</span>
    </button>
  </div>
</template>

<script>
export default {
  data() {
    return {
      nativeEditing: false
    }
  },
  props: {
    value: {
      type: [String, Number],
      default: ''
    },
    placeholder: {
      type: String,
      default: ''
    },
    prependIcon: {
      type: String,
      default: ''
    },
    ariaLabel: {
      type: String,
      default: ''
    },
    clearable: Boolean,
    nativeInput: Boolean,
    nativeInputTestId: {
      type: String,
      default: ''
    },
    inputType: {
      type: String,
      default: 'text'
    },
    password: Boolean,
    autocomplete: {
      type: String,
      default: 'off'
    },
    autocorrect: {
      type: String,
      default: 'off'
    },
    autocapitalize: {
      type: String,
      default: 'none'
    },
    inputmode: {
      type: String,
      default: 'text'
    }
  },
  methods: {
    handleClick() {
      if (this.nativeInput) this.focusNativeInput()
      this.$emit('edit')
    },
    focusNativeInput() {
      this.$nextTick(() => {
        const input = this.$refs.nativeInput
        if (!input) return
        try {
          input.focus({ preventScroll: true })
        } catch (error) {
          input.focus()
        }
      })
    },
    handleNativeInput(event) {
      this.$emit('input', event.target.value)
    },
    handleNativeFocus() {
      this.nativeEditing = true
      this.$emit('native-focus')
    },
    handleNativeBlur() {
      this.nativeEditing = false
      this.$emit('native-blur')
    },
    handleNativeKeydown(event) {
      const key = event.key && event.key !== 'Unidentified' ? event.key : event.keyCode
      if (key === 'Enter' || key === 13) {
        event.preventDefault()
        event.stopPropagation()
        this.finishNativeEditing(true)
        return
      }
      if (['Escape', 'Back', 'XF86Back', 'BrowserBack', 'GoBack'].includes(key) || [8, 461, 10009].includes(key)) {
        event.preventDefault()
        event.stopPropagation()
        this.finishNativeEditing(false)
      }
    },
    finishNativeEditing(confirmed) {
      const input = this.$refs.nativeInput
      if (input) input.blur()
      this.nativeEditing = false
      this.focus()
      this.$emit(confirmed ? 'confirm' : 'cancel')
    },
    focus() {
      if (this.$tvRemote?.setFocus) {
        this.$tvRemote.setFocus(this.$el)
        return
      }
      this.$el.focus({ preventScroll: true })
    }
  }
}
</script>

<style scoped>
.bb-tv-text-input-control {
  width: 100%;
  height: 60px;
  position: relative;
  display: flex;
  align-items: center;
  border: 2px solid transparent;
  border-radius: 8px;
  background: #383838;
  color: #e6edf3;
  outline: none;
  box-sizing: border-box;
  cursor: pointer;
}

.bb-tv-text-input-native {
  position: absolute;
  inset: 0;
  z-index: 0;
  width: 100%;
  height: 100%;
  border: 0;
  padding: 0;
  opacity: 0.001;
  background: transparent;
  color: transparent;
  caret-color: transparent;
  pointer-events: none;
}

.bb-tv-text-input-control.webos-focused,
.bb-tv-text-input-control:focus,
.bb-tv-text-input-control-editing {
  border-color: #1ad691;
  box-shadow: 0 0 0 4px rgba(26, 214, 145, 0.24);
}

.bb-tv-text-input-control-empty {
  color: #a0a6ac;
}

.bb-tv-text-input-icon {
  position: relative;
  z-index: 1;
  width: 60px;
  flex: 0 0 60px;
  color: #a0a6ac;
  font-size: 24px;
  text-align: center;
}

.bb-tv-text-input-value {
  position: relative;
  z-index: 1;
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 18px;
  line-height: 24px;
}

.bb-tv-text-input-clear {
  position: relative;
  z-index: 2;
  width: 56px;
  height: 56px;
  flex: 0 0 56px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 2px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: #a0a6ac;
  outline: none;
  cursor: pointer;
}

.bb-tv-text-input-clear.webos-focused,
.bb-tv-text-input-clear:focus {
  background: #1ad691;
  color: #232323;
}

.bb-tv-text-input-clear .material-symbols {
  font-size: 22px;
}
</style>

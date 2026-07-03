<template>
  <div
    class="bb-tv-text-input-control"
    :class="{ 'bb-tv-text-input-control-empty': !value }"
    data-focusable
    data-tv-input-control
    tabindex="-1"
    role="button"
    :aria-label="ariaLabel || placeholder || 'Edit text'"
    @click="$emit('edit')"
    @focus="$emit('focus')"
  >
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
    clearable: Boolean
  },
  methods: {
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

.bb-tv-text-input-control.webos-focused,
.bb-tv-text-input-control:focus {
  border-color: #1ad691;
  box-shadow: 0 0 0 4px rgba(26, 214, 145, 0.24);
}

.bb-tv-text-input-control-empty {
  color: #a0a6ac;
}

.bb-tv-text-input-icon {
  width: 60px;
  flex: 0 0 60px;
  color: #a0a6ac;
  font-size: 24px;
  text-align: center;
}

.bb-tv-text-input-value {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 18px;
  line-height: 24px;
}

.bb-tv-text-input-clear {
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

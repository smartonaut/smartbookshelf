<template>
  <button
    type="button"
    class="bb-toggle-switch border rounded-full border-gray-400 flex items-center cursor-pointer w-10 justify-start"
    :class="className"
    :disabled="disabled || loading"
    role="switch"
    :aria-checked="toggleValue ? 'true' : 'false'"
    :aria-label="ariaLabel || (toggleValue ? 'On' : 'Off')"
    @click.stop="clickToggle"
  >
    <span v-if="loading" class="bb-toggle-loading material-symbols" aria-hidden="true">progress_activity</span>
    <span v-else class="bb-toggle-knob rounded-full border w-5 h-5 border-gray-100 shadow transform transition-transform duration-200" :class="switchClassName"></span>
  </button>
</template>

<script>
export default {
  props: {
    value: Boolean,
    onColor: {
      type: String,
      default: 'success'
    },
    offColor: {
      type: String,
      default: 'primary'
    },
    ariaLabel: String,
    loading: Boolean,
    disabled: Boolean
  },
  computed: {
    toggleValue: {
      get() {
        return this.value
      },
      set(val) {
        this.$emit('input', val)
      }
    },
    className() {
      const classes = [this.toggleValue ? `bg-${this.onColor}` : `bg-${this.offColor}`, this.toggleValue ? 'bb-toggle-switch-on' : 'bb-toggle-switch-off']
      if (this.disabled || this.loading) classes.push('cursor-not-allowed', 'bb-toggle-switch-disabled')
      if (this.loading) classes.push('bb-toggle-switch-loading')
      return classes.join(' ')
    },
    switchClassName() {
      var bgColor = this.disabled || this.loading ? 'bg-gray-300' : 'bg-white'
      return this.toggleValue ? 'translate-x-5 ' + bgColor : bgColor
    }
  },
  methods: {
    clickToggle() {
      if (this.disabled || this.loading) return
      this.toggleValue = !this.toggleValue
    }
  }
}
</script>

<style>
.bb-toggle-switch {
  height: 1.5rem;
  padding: 0;
  transition: background-color 200ms ease-out, border-color 200ms ease-out, box-shadow 200ms ease-out;
}

.bb-toggle-switch:disabled {
  opacity: 0.72;
}

.bb-toggle-loading {
  font-size: 1rem;
  margin-left: 0.25rem;
}
</style>

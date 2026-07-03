<template>
  <button
    v-bind="$attrs"
    :type="type"
    class="bb-tv-button"
    :class="buttonClasses"
    :disabled="isDisabled"
    @mousedown.prevent
    @click="handleClick"
  >
    <span v-if="icon || loading" class="material-symbols bb-tv-button-icon" aria-hidden="true">
      {{ loading ? 'autorenew' : icon }}
    </span>
    <span class="bb-tv-button-label">
      <slot />
    </span>
  </button>
</template>

<script>
export default {
  inheritAttrs: false,
  props: {
    type: {
      type: String,
      default: 'button'
    },
    variant: {
      type: String,
      default: 'primary',
      validator: (value) => ['primary', 'secondary', 'danger', 'disabled'].includes(value)
    },
    icon: {
      type: String,
      default: ''
    },
    disabled: Boolean,
    loading: Boolean
  },
  computed: {
    isDisabled() {
      return this.disabled || this.loading || this.variant === 'disabled'
    },
    buttonClasses() {
      return {
        [`bb-tv-button-${this.variant}`]: true,
        'bb-tv-button-loading': this.loading
      }
    }
  },
  methods: {
    handleClick(event) {
      if (this.isDisabled) return
      this.$emit('click', event)
    }
  }
}
</script>

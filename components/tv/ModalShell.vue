<template>
  <div
    v-if="value"
    class="bb-tv-modal-shell"
    :data-testid="shellTestId"
    :data-tv-initial-focus-selector="initialFocus || null"
    role="presentation"
    @click.self="handleBackdropClick"
    @keydown.esc.prevent="close"
  >
    <section
      ref="panel"
      class="bb-tv-modal-panel"
      :class="{ 'bb-tv-modal-panel-sheet': variant === 'sheet' }"
      :style="panelStyle"
      :data-testid="panelTestId"
      :data-tv-initial-focus-selector="initialFocus || null"
      role="dialog"
      aria-modal="true"
      :aria-label="ariaLabel"
    >
      <slot />
    </section>
  </div>
</template>

<script>
function toCssValue(value) {
  return typeof value === 'number' ? `${value}px` : value
}

export default {
  props: {
    value: Boolean,
    ariaLabel: {
      type: String,
      default: 'Dialog'
    },
    shellTestId: {
      type: String,
      default: 'tv-modal-shell'
    },
    panelTestId: {
      type: String,
      default: 'tv-modal-panel'
    },
    variant: {
      type: String,
      default: 'center'
    },
    top: {
      type: [Number, String],
      default: 240
    },
    left: {
      type: [Number, String],
      default: 600
    },
    width: {
      type: [Number, String],
      default: 720
    },
    height: {
      type: [Number, String],
      default: 600
    },
    closeOnBackdrop: {
      type: Boolean,
      default: true
    },
    initialFocus: {
      type: String,
      default: '[data-focusable], button:not([disabled])'
    }
  },
  watch: {
    value(newVal) {
      if (newVal) this.setShow()
      else this.setHide()
    }
  },
  computed: {
    panelStyle() {
      return {
        top: toCssValue(this.top),
        left: toCssValue(this.left),
        width: toCssValue(this.width),
        height: toCssValue(this.height)
      }
    }
  },
  mounted() {
    if (this.value) this.setShow()
  },
  beforeDestroy() {
    if (this.value) this.setHide()
  },
  methods: {
    handleBackdropClick() {
      if (this.closeOnBackdrop) this.close()
    },
    close() {
      this.$emit('input', false)
      this.$emit('close')
    },
    setShow() {
      this.$store?.commit?.('globals/setIsModalOpen', true)
      document.documentElement.classList.add('modal-open')
      document.addEventListener('keydown', this.handleDocumentKeydown, true)
      this.focusInitialTarget()
    },
    setHide() {
      this.$store?.commit?.('globals/setIsModalOpen', false)
      document.documentElement.classList.remove('modal-open')
      document.removeEventListener('keydown', this.handleDocumentKeydown, true)
    },
    handleDocumentKeydown(event) {
      if (!this.value) return
      const key = event.key && event.key !== 'Unidentified' ? event.key : event.keyCode
      if (['Escape', 'Backspace', 'BrowserBack', 'GoBack', 'Back', 'XF86Back'].includes(key) || [8, 461, 10009].includes(key)) {
        event.preventDefault()
        event.stopPropagation()
        this.close()
      }
    },
    focusInitialTarget(attempt = 0) {
      this.$nextTick(() => {
        const target = this.$refs.panel?.querySelector?.(this.initialFocus)
        if (!target) {
          if (attempt < 4) setTimeout(() => this.focusInitialTarget(attempt + 1), 16)
          return
        }
        const tvRemote = this.$tvRemote || window.$nuxt?.$tvRemote
        if (tvRemote) tvRemote.setFocus(target)
        else target.focus()
      })
    }
  }
}
</script>

<style>
.bb-tv-modal-shell {
  position: fixed;
  inset: 0;
  z-index: 110;
  width: 1920px;
  height: 1080px;
  overflow: hidden;
  background: rgba(0, 0, 0, 0.54);
  -webkit-backdrop-filter: blur(2px);
  backdrop-filter: blur(2px);
  color: #ffffff;
  font-family: var(--font-sans);
}

.bb-tv-modal-panel {
  position: absolute;
  overflow: hidden;
  border-radius: 12px;
  background: #2f3030;
  box-shadow: 0 20px 48px rgba(0, 0, 0, 0.55);
}

.bb-tv-modal-panel-sheet {
  border-radius: 16px 16px 0 0;
  background: #383838;
}
</style>

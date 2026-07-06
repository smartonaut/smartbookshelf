<template>
  <div
    v-if="show"
    class="bb-confirm-modal modal"
    role="dialog"
    aria-modal="true"
    :aria-labelledby="titleId"
    @click.self="cancel"
  >
    <section class="bb-confirm-card" data-testid="confirm-modal">
      <header class="bb-confirm-header">
        <div class="bb-confirm-title-row">
          <span class="material-symbols" aria-hidden="true">{{ icon }}</span>
          <h2 :id="titleId">{{ title }}</h2>
        </div>

        <button type="button" class="bb-confirm-close" aria-label="Close" data-tv-skip tabindex="-1" :disabled="processing" @click="cancel">
          <span class="material-symbols" aria-hidden="true">close</span>
        </button>
      </header>

      <div class="bb-confirm-body">
        <p>{{ message }}</p>
      </div>

      <footer class="bb-confirm-actions">
        <tv-button ref="cancelButton" variant="secondary" class="bb-confirm-button bb-confirm-button-secondary" :disabled="processing" @click="cancel">
          {{ cancelText }}
        </tv-button>
        <tv-button variant="danger" class="bb-confirm-button bb-confirm-button-danger" :disabled="processing" @click="confirm">
          {{ confirmText }}
        </tv-button>
      </footer>
    </section>
  </div>
</template>

<script>
export default {
  props: {
    value: Boolean,
    title: {
      type: String,
      default: 'Confirm'
    },
    message: {
      type: String,
      required: true
    },
    icon: {
      type: String,
      default: 'info'
    },
    cancelText: {
      type: String,
      default: 'CANCEL'
    },
    confirmText: {
      type: String,
      default: 'CONFIRM'
    },
    processing: Boolean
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
    titleId() {
      return `bb-confirm-title-${this._uid}`
    }
  },
  watch: {
    show(newVal) {
      this.$store.commit('globals/setIsModalOpen', newVal)
      if (newVal) this.$nextTick(this.focusInitial)
    }
  },
  mounted() {
    this.$eventBus.$on('close-modal', this.cancel)
    if (this.show) {
      this.$store.commit('globals/setIsModalOpen', true)
      this.$nextTick(this.focusInitial)
    }
  },
  beforeDestroy() {
    this.$eventBus.$off('close-modal', this.cancel)
    if (this.show) this.$store.commit('globals/setIsModalOpen', false)
  },
  methods: {
    focusInitial() {
      const button = this.$refs.cancelButton?.$el || this.$refs.cancelButton
      if (!button) return
      if (this.$tvRemote) this.$tvRemote.setFocus(button)
      else button.focus()
    },
    cancel() {
      if (this.processing) return
      this.show = false
      this.$emit('cancel')
    },
    confirm() {
      if (this.processing) return
      this.$emit('confirm')
    }
  }
}
</script>

<style scoped>
.bb-confirm-modal {
  position: fixed;
  inset: 0;
  width: 1920px;
  height: 1080px;
  z-index: 70;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.54);
  -webkit-backdrop-filter: blur(2px);
  backdrop-filter: blur(2px);
  color: rgb(var(--color-fg));
  pointer-events: auto;
}

.bb-confirm-card {
  width: 560px;
  height: 280px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background: #2f3030;
  border-radius: var(--bb-radius-md);
  box-shadow: 0 16px 32px rgba(0, 0, 0, 0.6);
}

.bb-confirm-header {
  height: 70px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 32px;
  flex-shrink: 0;
}

.bb-confirm-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.bb-confirm-title-row .material-symbols {
  width: 24px;
  font-size: 22px;
  line-height: 1;
  color: rgb(var(--color-fg));
}

.bb-confirm-title-row h2 {
  margin: 0;
  font-size: 20px;
  line-height: 29px;
  font-weight: 700;
  color: rgb(var(--color-fg));
}

.bb-confirm-close {
  width: 38px;
  height: 42px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: var(--bb-radius-sm);
  background: #383838;
  color: rgb(var(--color-fg-muted));
  outline: none;
}

.bb-confirm-close .material-symbols {
  font-size: 24px;
  line-height: 1;
}

.bb-confirm-body {
  height: 80px;
  padding: 8px 32px 0;
  flex-shrink: 0;
}

.bb-confirm-body p {
  width: 496px;
  margin: 0;
  color: rgb(var(--color-fg-muted));
  font-size: 16px;
  line-height: 22px;
  font-weight: 400;
}

.bb-confirm-actions {
  height: 70px;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  padding: 0 32px;
  margin-top: auto;
  background: #383838;
  flex-shrink: 0;
}

.bb-confirm-button {
  height: 42px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--bb-radius-sm);
  font-size: 13px;
  line-height: 16px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  outline: none;
  cursor: pointer;
}

.bb-confirm-button-secondary {
  width: 157px;
  color: rgb(var(--color-fg));
  background: #383838;
  border: 1px solid rgb(var(--color-border));
}

.bb-confirm-button-danger {
  width: 115px;
  color: #ffffff;
  background: rgb(var(--color-error));
  border: 0;
}

.bb-confirm-button:disabled,
.bb-confirm-close:disabled {
  opacity: 0.55;
  cursor: wait;
}

.bb-confirm-button:focus,
.bb-confirm-button.webos-focused,
.bb-confirm-close:focus,
.bb-confirm-close.webos-focused {
  outline: var(--bb-focus-ring);
  outline-offset: var(--bb-focus-offset);
}
</style>

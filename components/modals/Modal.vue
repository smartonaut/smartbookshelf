<template>
  <div ref="wrapper" class="modal modal-bg bb-modal-backdrop w-full h-full max-h-screen fixed top-0 left-0 flex items-center justify-center z-50 opacity-0" :data-tv-initial-focus-selector="initialFocus || null">
    <div class="bb-modal-backdrop-top" />

    <slot name="outer" />
    <div ref="content" style="min-height: 200px" class="relative text-fg max-h-screen" :style="{ height: modalHeight, width: modalWidth, maxWidth: maxWidth }" v-click-outside="clickBg">
      <slot />
    </div>
    <button type="button" class="absolute z-40 top-11 right-4 h-10 w-10 flex items-center justify-center cursor-pointer text-white hover:text-gray-300 bg-transparent border-0 p-0" data-focusable aria-label="Close modal" @click="show = false">
      <span class="material-symbols text-4xl">close</span>
    </button>
  </div>
</template>

<script>
export default {
  props: {
    value: Boolean,
    processing: Boolean,
    persistent: {
      type: Boolean,
      default: true
    },
    width: {
      type: [String, Number],
      default: 500
    },
    height: {
      type: [String, Number],
      default: 'unset'
    },
    maxWidth: {
      type: String,
      default: '90%'
    },
    initialFocus: {
      type: String,
      default: ''
    }
  },
  data() {
    return {
      el: null,
      content: null
    }
  },
  watch: {
    show(newVal) {
      if (newVal) {
        this.setShow()
      } else {
        this.setHide()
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
    modalHeight() {
      if (typeof this.height === 'string') {
        return this.height
      } else {
        return this.height + 'px'
      }
    },
    modalWidth() {
      return typeof this.width === 'string' ? this.width : this.width + 'px'
    }
  },
  methods: {
    clickBg(ev) {
      if (this.processing && this.persistent) return
      if (ev && ev.srcElement && ev.srcElement.classList && ev.srcElement.classList.contains('modal-bg')) {
        this.show = false
      }
    },
    setShow() {
      this.$store.commit('globals/setIsModalOpen', true)

      document.body.appendChild(this.el)
      this.$nextTick(() => this.focusInitialElement())
      setTimeout(() => {
        this.content.style.transform = 'scale(1)'
      }, 10)
      setTimeout(() => this.focusInitialElement({ preserveExisting: true }), 180)
      document.documentElement.classList.add('modal-open')
    },
    setHide() {
      this.$store.commit('globals/setIsModalOpen', false)

      this.content.style.transform = 'scale(0)'
      this.el.remove()
      document.documentElement.classList.remove('modal-open')
    },
    closeModalEvt() {
      console.log('Close modal event')
      this.show = false
    },
    focusInitialElement(options = {}, attempt = 0) {
      if (typeof options === 'number') {
        attempt = options
        options = {}
      }
      if (!this.initialFocus || !this.el?.parentNode) return
      const active = document.activeElement
      if (options.preserveExisting && active && active !== document.body && active !== document.documentElement && this.el.contains(active)) return
      const target = this.el.querySelector(this.initialFocus)
      if (!target) {
        if (attempt < 8) setTimeout(() => this.focusInitialElement(options, attempt + 1), 32)
        return
      }
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1')
      if (this.$tvRemote?.setFocus) {
        this.$tvRemote.setFocus(target)
      }
      try {
        target.focus({ preventScroll: true })
      } catch (e) {
        target.focus()
      }
      if (document.activeElement !== target && attempt < 8) {
        setTimeout(() => this.focusInitialElement(options, attempt + 1), 32)
      }
    }
  },
  mounted() {
    this.$eventBus.$on('close-modal', this.closeModalEvt)
    this.el = this.$refs.wrapper
    this.content = this.$refs.content
    this.content.style.transform = 'scale(0)'
    this.content.style.transition = 'transform 0.25s cubic-bezier(0.16, 1, 0.3, 1)'
    this.el.style.opacity = 1
    this.el.remove()
    if (this.show) this.setShow()
  },
  beforeDestroy() {
    this.$eventBus.$off('close-modal', this.closeModalEvt)
    // If the component is destroyed while open (e.g. mid-navigation), clean up
    // the portal element and the Vuex flag so they don't become zombie overlays.
    if (this.show && this.el && this.el.parentNode) {
      this.el.remove()
      this.$store.commit('globals/setIsModalOpen', false)
    }
  }
}
</script>

<style scoped>
.bb-modal-backdrop {
  background: rgba(0, 0, 0, 0.54);
  -webkit-backdrop-filter: blur(2px);
  backdrop-filter: blur(2px);
}

.bb-modal-backdrop-top {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 160px;
  pointer-events: none;
  background: linear-gradient(180deg, rgba(0, 0, 0, 0.28), rgba(0, 0, 0, 0));
}
</style>

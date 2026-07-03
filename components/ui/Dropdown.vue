<template>
  <div class="relative w-full" v-click-outside="clickedOutside">
    <p class="text-sm font-semibold" :class="disabled ? 'text-fg-muted' : ''">{{ label }}</p>
    <button
      ref="trigger"
      type="button"
      :disabled="disabled"
      class="bb-dropdown-trigger relative w-full border border-border rounded shadow-sm pl-3 pr-8 py-2 text-left focus:outline-none text-sm"
      :class="buttonClass"
      aria-haspopup="listbox"
      :aria-expanded="showMenu ? 'true' : 'false'"
      @click.stop.prevent="clickShowMenu"
      @keydown.enter.prevent="openMenu()"
      @keydown.space.prevent="openMenu()"
      @keydown.down.prevent="openMenu()"
      @keydown.up.prevent="openMenu()"
      @keydown.left.prevent="cycleOption(-1)"
      @keydown.right.prevent="cycleOption(1)"
      @tv-dropdown-cycle="cycleOption($event.detail.direction)"
    >
      <span class="flex items-center" :class="!selectedText ? 'text-fg-muted' : 'text-fg'">
        <span class="block truncate" :class="small ? 'text-sm' : ''">{{ selectedText || placeholder || '' }}</span>
      </span>
      <span class="ml-3 absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
        <span class="material-symbols">arrow_drop_down</span>
      </span>
    </button>

    <transition name="menu">
      <ul v-show="showMenu" class="absolute z-10 -mt-px w-full bg-primary border border-border shadow-lg max-h-56 rounded-b-md py-1 ring-1 ring-bg ring-opacity-5 overflow-auto focus:outline-none text-sm" role="listbox">
        <template v-for="item in items">
          <li :key="item.value" class="text-fg select-none relative" role="presentation">
            <button
              ref="options"
              type="button"
              class="bb-dropdown-option w-full py-2 cursor-pointer hover:bg-black-400 text-left focus:outline-none"
              role="option"
              :aria-selected="item.value === selected ? 'true' : 'false'"
              @click.stop.prevent="clickedOption(item.value)"
              @keydown.enter.prevent="clickedOption(item.value)"
              @keydown.space.prevent="clickedOption(item.value)"
              @keydown.esc.prevent="closeMenu"
            >
              <div class="flex items-center">
                <span class="material-symbols bb-dropdown-check" :class="{ 'bb-dropdown-check-visible': item.value === selected }">check</span>
                <span class="font-normal block truncate font-sans text-sm" :class="{ 'font-semibold': item.value === selected }">{{ item.text }}</span>
              </div>
            </button>
          </li>
        </template>
      </ul>
    </transition>
  </div>
</template>

<script>
export default {
  props: {
    value: [String, Number],
    label: {
      type: String,
      default: ''
    },
    items: {
      type: Array,
      default: () => []
    },
    disabled: Boolean,
    small: Boolean,
    placeholder: String
  },
  data() {
    return {
      showMenu: false,
      highlightedIndex: -1
    }
  },
  computed: {
    selected: {
      get() {
        return this.value
      },
      set(val) {
        this.$emit('input', val)
      }
    },
    selectedItem() {
      return this.items.find((i) => i.value === this.selected)
    },
    selectedText() {
      return this.selectedItem ? this.selectedItem.text : ''
    },
    buttonClass() {
      const classes = []
      if (this.small) classes.push('h-9')
      else classes.push('h-10')

      if (this.disabled) classes.push('cursor-not-allowed border-border bg-primary bg-opacity-70 border-opacity-70 text-fg-muted')
      else classes.push('cursor-pointer border-border bg-primary text-fg')

      return classes.join(' ')
    }
  },
  methods: {
    clickShowMenu() {
      if (this.disabled) return
      if (this.showMenu) this.closeMenu()
      else this.openMenu()
    },
    selectedIndex() {
      return this.items.findIndex((item) => item.value === this.selected)
    },
    openMenu(index = null) {
      if (this.disabled || !this.items.length) return
      const preferredIndex = index === null ? this.selectedIndex() : index
      this.highlightedIndex = preferredIndex >= 0 ? preferredIndex : 0
      this.showMenu = true
      this.focusOption(this.highlightedIndex)
    },
    closeMenu() {
      this.showMenu = false
      this.highlightedIndex = -1
      this.$nextTick(() => {
        const tvRemote = this.$tvRemote || window.$nuxt?.$tvRemote
        if (this.$refs.trigger && tvRemote) tvRemote.setFocus(this.$refs.trigger)
        else this.$refs.trigger?.focus?.()
      })
    },
    cycleOption(direction) {
      if (this.disabled || !this.items.length || this.showMenu) return
      const currentIndex = this.selectedIndex()
      const nextIndex = currentIndex === -1 ? (direction > 0 ? 0 : this.items.length - 1) : (currentIndex + direction + this.items.length) % this.items.length
      this.selected = this.items[nextIndex].value
    },
    focusOption(index) {
      this.$nextTick(() => {
        const options = Array.isArray(this.$refs.options) ? this.$refs.options : []
        const target = options[index]
        if (!target) return
        const tvRemote = this.$tvRemote || window.$nuxt?.$tvRemote
        if (tvRemote) tvRemote.setFocus(target)
        else target.focus()
      })
    },
    clickedOutside() {
      this.showMenu = false
    },
    clickedOption(itemValue) {
      this.selected = itemValue
      this.closeMenu()
    }
  },
  mounted() {}
}
</script>

<style>
.bb-dropdown-check {
  width: 28px;
  min-width: 28px;
  padding-left: 0.25rem;
  color: #1ad691;
  font-size: 1rem;
  opacity: 0;
}

.bb-dropdown-check-visible {
  opacity: 1;
}
</style>

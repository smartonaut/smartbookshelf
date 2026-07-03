<template>
  <tv-modal-shell
    v-if="isTvPlatform"
    v-model="show"
    aria-label="Details"
    shell-test-id="item-details-shell"
    panel-test-id="item-details-modal"
    initial-focus="[data-testid='item-details-close']"
    :left="600"
    :top="300"
    :width="720"
    :height="420"
  >
    <header class="bb-tv-item-details-header" data-testid="item-details-header">
      <div class="bb-tv-item-details-title">
        <span class="material-symbols" aria-hidden="true">info</span>
        <h2>{{ $strings.HeaderDetails }}</h2>
      </div>
      <button type="button" class="bb-tv-item-details-close-icon" data-testid="item-details-close-icon" aria-label="Close details" @click="show = false">
        <span class="material-symbols">close</span>
      </button>
    </header>

    <section class="bb-tv-item-details-body" data-testid="item-details-body">
      <p class="bb-tv-item-details-name">{{ mediaMetadata.title }}</p>
      <dl class="bb-tv-item-details-list">
        <div v-if="size" class="bb-tv-item-details-row">
          <dt>{{ $strings.LabelSize }}</dt>
          <dd>{{ $bytesPretty(size) }}</dd>
        </div>
        <div class="bb-tv-item-details-row">
          <dt>ID</dt>
          <dd>{{ _libraryItem.id }}</dd>
        </div>
      </dl>
    </section>

    <footer class="bb-tv-item-details-footer" data-testid="item-details-footer">
      <tv-button variant="secondary" data-testid="item-details-close" @click="show = false">
        {{ $strings.ButtonOk }}
      </tv-button>
    </footer>
  </tv-modal-shell>

  <modals-modal v-else v-model="show" :width="400" height="100%">
    <template #outer>
      <div class="absolute top-11 left-4 z-40">
        <p class="text-white text-2xl truncate">{{ $strings.HeaderDetails }}</p>
      </div>
    </template>

    <div class="w-full h-full overflow-hidden absolute top-0 left-0 flex items-center justify-center" @click="show = false">
      <div class="w-full overflow-x-hidden overflow-y-auto bg-primary rounded-lg border border-border p-2" style="max-height: 75%" @click.stop>
        <p class="mb-2">{{ mediaMetadata.title }}</p>

        <div v-if="size" class="text-sm mb-2">{{ $strings.LabelSize }}: {{ $bytesPretty(size) }}</div>

        <p class="mb-1 text-xs text-fg">ID: {{ _libraryItem.id }}</p>
      </div>
    </div>
  </modals-modal>
</template>

<script>
export default {
  props: {
    value: Boolean,
    libraryItem: {
      type: Object,
      default: () => {}
    }
  },
  data() {
    return {}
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
    isTvPlatform() {
      if (this.$platform === 'webos' || this.$platform === 'tizen') return true
      if (typeof document === 'undefined') return false
      return ['webos', 'tizen'].includes(document.documentElement.dataset.platform)
    },
    _libraryItem() {
      return this.libraryItem || {}
    },
    media() {
      return this._libraryItem.media || {}
    },
    mediaMetadata() {
      return this.media.metadata || {}
    },
    size() {
      return this.media.size
    }
  },
  methods: {},
  mounted() {}
}
</script>

<style>
.bb-tv-item-details-header {
  position: absolute;
  top: 0;
  left: 0;
  width: 720px;
  height: 70px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.bb-tv-item-details-title {
  position: absolute;
  top: 20px;
  left: 32px;
  right: 84px;
  height: 30px;
  display: flex;
  align-items: center;
  gap: 12px;
}

.bb-tv-item-details-title .material-symbols {
  color: #1ad691;
  font-size: 24px;
}

.bb-tv-item-details-title h2 {
  margin: 0;
  color: #f3f4f4;
  font-size: 22px;
  line-height: 30px;
  font-weight: 700;
}

.bb-tv-item-details-close-icon {
  position: absolute;
  top: 14px;
  right: 16px;
  width: 42px;
  height: 42px;
  border: 0;
  border-radius: 21px;
  background: rgba(255, 255, 255, 0.06);
  color: rgba(255, 255, 255, 0.78);
  display: flex;
  align-items: center;
  justify-content: center;
}

.bb-tv-item-details-body {
  position: absolute;
  top: 102px;
  left: 32px;
  width: 656px;
  height: 206px;
  overflow: hidden;
}

.bb-tv-item-details-name {
  margin: 0 0 24px;
  color: #f3f4f4;
  font-size: 22px;
  line-height: 30px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bb-tv-item-details-list {
  margin: 0;
}

.bb-tv-item-details-row {
  display: grid;
  grid-template-columns: 120px 1fr;
  gap: 24px;
  min-height: 40px;
  align-items: center;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
}

.bb-tv-item-details-row dt,
.bb-tv-item-details-row dd {
  margin: 0;
  min-width: 0;
  font-size: 14px;
  line-height: 20px;
}

.bb-tv-item-details-row dt {
  color: rgba(255, 255, 255, 0.62);
  font-weight: 800;
  letter-spacing: 2px;
  text-transform: uppercase;
}

.bb-tv-item-details-row dd {
  color: #f3f4f4;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bb-tv-item-details-footer {
  position: absolute;
  top: 334px;
  left: 0;
  width: 720px;
  height: 86px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  background: rgba(255, 255, 255, 0.045);
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 0 32px;
}

html[data-platform='webos'] .bb-tv-item-details-close-icon:focus,
html[data-platform='webos'] .bb-tv-item-details-close-icon.webos-focused,
html[data-platform='tizen'] .bb-tv-item-details-close-icon:focus,
html[data-platform='tizen'] .bb-tv-item-details-close-icon.webos-focused {
  transform: none !important;
}
</style>

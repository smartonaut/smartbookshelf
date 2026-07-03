<template>
  <section class="bb-home-state" :data-testid="`home-${variant}-state`" :aria-label="ariaLabel">
    <template v-if="variant === 'loading'">
      <span class="bb-visually-hidden">Loading bookshelf</span>
      <div class="bb-home-loading-hero" data-testid="home-loading-hero" aria-hidden="true"></div>
      <div v-for="(row, rowIndex) in loadingRows" :key="`row-${rowIndex}`" class="bb-home-loading-row" :style="{ top: `${row.top}px` }" :data-testid="`home-loading-shelf-${rowIndex}`" aria-hidden="true">
        <div v-for="column in loadingColumns" :key="`cover-${rowIndex}-${column}`" class="bb-home-loading-cover" :style="{ left: `${16 + column * 224}px` }" :data-testid="`home-loading-cover-${rowIndex}-${column}`"></div>
      </div>
    </template>

    <template v-else-if="variant === 'error'">
      <div class="bb-home-error-banner" data-testid="home-error-banner" aria-hidden="true"></div>
      <div v-for="(panel, index) in errorPanels" :key="`error-panel-${index}`" class="bb-home-error-panel" :style="{ top: `${panel.top}px` }" :data-testid="`home-error-panel-${index}`">
        <p>Offline &mdash; content unavailable</p>
      </div>
    </template>

    <template v-else>
      <span class="bb-visually-hidden">Bookshelf empty</span>
      <div class="bb-home-empty-body" data-testid="home-empty-body" aria-hidden="true"></div>
    </template>
  </section>
</template>

<script>
export default {
  name: 'BookshelfHomeState',
  props: {
    variant: {
      type: String,
      required: true,
      validator: (value) => ['loading', 'empty', 'error'].includes(value)
    }
  },
  data() {
    return {
      loadingRows: [{ top: 380 }, { top: 760 }],
      loadingColumns: Array.from({ length: 8 }, (_, index) => index),
      errorPanels: [{ top: 130 }, { top: 510 }]
    }
  },
  computed: {
    ariaLabel() {
      if (this.variant === 'loading') return 'Loading bookshelf'
      if (this.variant === 'error') return 'Offline content unavailable'
      return 'Bookshelf empty'
    }
  }
}
</script>

<style scoped>
.bb-home-state {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: #232323;
}

.bb-home-loading-hero {
  position: absolute;
  top: 20px;
  left: 0;
  width: 100%;
  height: 240px;
}

.bb-home-loading-row {
  position: absolute;
  left: 32px;
  width: calc(100% - 64px);
  height: 320px;
  border-radius: 8px;
  background: #2f3030;
}

.bb-home-loading-cover {
  position: absolute;
  top: 10px;
  width: 200px;
  height: 300px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.06);
}

.bb-home-error-banner {
  position: absolute;
  top: 20px;
  left: 32px;
  width: calc(100% - 64px);
  height: 80px;
  border: 1px solid #ff5252;
  border-radius: 8px;
  background: #2f3030;
}

.bb-home-error-panel {
  position: absolute;
  left: 32px;
  width: calc(100% - 64px);
  height: 320px;
  border: 1px dashed rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.03);
}

.bb-home-error-panel p {
  position: absolute;
  top: 148px;
  left: 50%;
  width: 300px;
  margin: 0;
  transform: translateX(-50%);
  color: #a0a6ac;
  font-family: 'Source Sans Pro', sans-serif;
  font-size: 16px;
  font-weight: 400;
  line-height: 20px;
  letter-spacing: 0;
  text-align: center;
}

.bb-home-empty-body {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 800px;
}

.bb-visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
</style>

<template>
  <section class="bb-book-detail-state" :data-testid="`book-detail-${variant}-state`" :aria-label="ariaLabel">
    <template v-if="variant === 'empty'">
      <div class="bb-book-detail-empty-body" data-testid="book-detail-empty-body">
        <span class="bb-book-detail-empty-icon material-symbols" aria-hidden="true">menu_book</span>
        <h1>Book details unavailable</h1>
        <p>This book isn't in your library yet. It may have been removed or the link is incorrect.</p>
        <div class="bb-book-detail-empty-actions" data-testid="book-detail-empty-actions">
          <button type="button" class="bb-book-detail-button bb-book-detail-button-primary" data-focusable data-testid="book-detail-empty-home" @click="$emit('go-home')">
            Go to bookshelf
          </button>
          <button type="button" class="bb-book-detail-button bb-book-detail-button-secondary" data-focusable data-testid="book-detail-empty-search" @click="$emit('search')">
            Search
          </button>
        </div>
      </div>
    </template>

    <template v-else>
      <div class="bb-book-detail-error-banner" data-testid="book-detail-error-banner">
        <span class="bb-book-detail-error-icon material-symbols" aria-hidden="true">error</span>
        <div class="bb-book-detail-error-copy">
          <h1>Could not load book metadata</h1>
          <p>Audio file is missing or corrupted. Try re-downloading or contact support if it persists.</p>
        </div>
        <button type="button" class="bb-book-detail-retry" data-focusable data-testid="book-detail-error-retry" @click="$emit('retry')">
          <span class="material-symbols" aria-hidden="true">refresh</span>
          <span>Retry</span>
        </button>
      </div>

      <div class="bb-book-detail-error-cover" data-testid="book-detail-error-cover">
        <span class="material-symbols" aria-hidden="true">image_not_supported</span>
        <p>Cover unavailable</p>
      </div>

      <div class="bb-book-detail-error-info" data-testid="book-detail-error-info">
        <h2>Untitled Book</h2>
        <p class="bb-book-detail-error-author">by Unknown author</p>
        <p class="bb-book-detail-error-meta">Metadata could not be loaded from server</p>
        <div class="bb-book-detail-error-actions" data-testid="book-detail-error-actions" aria-hidden="true">
          <div></div>
          <div></div>
          <div></div>
        </div>
      </div>
    </template>
  </section>
</template>

<script>
export default {
  name: 'ItemBookDetailState',
  props: {
    variant: {
      type: String,
      required: true,
      validator: (value) => ['empty', 'error'].includes(value)
    }
  },
  computed: {
    ariaLabel() {
      if (this.variant === 'empty') return 'Book details unavailable'
      return 'Could not load book metadata'
    }
  }
}
</script>

<style scoped>
.bb-book-detail-state {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: #232323;
  color: #e6edf3;
  font-family: 'Source Sans Pro', sans-serif;
}

.bb-book-detail-empty-body {
  position: absolute;
  top: 136px;
  left: 0;
  width: 1920px;
  height: 800px;
  text-align: center;
}

.bb-book-detail-empty-icon {
  position: absolute;
  top: 275px;
  left: 900px;
  width: 120px;
  height: 144px;
  color: #a0a6ac;
  font-size: 120px;
  line-height: 144px;
}

.bb-book-detail-empty-body h1 {
  position: absolute;
  top: 443px;
  left: 787px;
  width: 346px;
  height: 40px;
  margin: 0;
  color: #ffffff;
  font-size: 32px;
  font-weight: 700;
  line-height: 40px;
  letter-spacing: 0;
}

.bb-book-detail-empty-body p {
  position: absolute;
  top: 507px;
  left: 649px;
  width: 622px;
  height: 23px;
  margin: 0;
  color: #a0a6ac;
  font-size: 18px;
  font-weight: 400;
  line-height: 23px;
  letter-spacing: 0;
}

.bb-book-detail-empty-actions {
  position: absolute;
  top: 554px;
  left: 775px;
  width: 370px;
  height: 52px;
  display: flex;
  align-items: center;
  gap: 16px;
}

.bb-book-detail-button {
  height: 52px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 700;
  line-height: 16px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  outline: none;
}

.bb-book-detail-button-primary {
  width: 208px;
  background: #1ad691;
  color: #111315;
}

.bb-book-detail-button-secondary {
  width: 146px;
  background: #2f3030;
  color: #e6edf3;
  border: 1px solid #4b5559;
}

.bb-book-detail-error-banner {
  position: absolute;
  top: 32px;
  left: 64px;
  width: 1792px;
  height: 80px;
  border-radius: 8px;
  background: #2f3030;
}

.bb-book-detail-error-icon {
  position: absolute;
  top: 21px;
  left: 24px;
  width: 32px;
  height: 38px;
  color: #ff5252;
  font-size: 32px;
  line-height: 38px;
}

.bb-book-detail-error-copy {
  position: absolute;
  top: 20px;
  left: 72px;
  width: 1581px;
  height: 40px;
}

.bb-book-detail-error-copy h1 {
  width: 100%;
  height: 20px;
  margin: 0;
  color: #ffffff;
  font-size: 16px;
  font-weight: 700;
  line-height: 20px;
}

.bb-book-detail-error-copy p {
  width: 100%;
  height: 16px;
  margin: 4px 0 0;
  color: #a0a6ac;
  font-size: 13px;
  font-weight: 400;
  line-height: 16px;
}

.bb-book-detail-retry {
  position: absolute;
  top: 21px;
  left: 1669px;
  width: 99px;
  height: 39px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border-radius: 8px;
  background: #1ad691;
  color: #111315;
  font-size: 13px;
  font-weight: 700;
  line-height: 16px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  outline: none;
}

.bb-book-detail-retry .material-symbols {
  width: 16px;
  height: 19px;
  font-size: 16px;
  line-height: 19px;
}

.bb-book-detail-error-cover {
  position: absolute;
  top: 156px;
  left: 80px;
  width: 340px;
  height: 510px;
  border-radius: 8px;
  background: #2f3030;
  color: #a0a6ac;
}

.bb-book-detail-error-cover .material-symbols {
  position: absolute;
  top: 202px;
  left: 138px;
  width: 64px;
  height: 77px;
  font-size: 64px;
  line-height: 77px;
}

.bb-book-detail-error-cover p {
  position: absolute;
  top: 291px;
  left: 0;
  width: 340px;
  height: 18px;
  margin: 0;
  color: #a0a6ac;
  font-size: 14px;
  font-weight: 400;
  line-height: 18px;
  text-align: center;
}

.bb-book-detail-error-info {
  position: absolute;
  top: 156px;
  left: 480px;
  width: 1360px;
  height: 510px;
}

.bb-book-detail-error-info h2 {
  width: 343px;
  height: 70px;
  margin: 0;
  color: #ffffff;
  font-size: 56px;
  font-weight: 700;
  line-height: 70px;
}

.bb-book-detail-error-author {
  width: 182px;
  height: 28px;
  margin: 16px 0 0;
  color: #a0a6ac;
  font-size: 22px;
  font-weight: 400;
  line-height: 28px;
}

.bb-book-detail-error-meta {
  width: 278px;
  height: 20px;
  margin: 16px 0 0;
  color: #a0a6ac;
  font-size: 16px;
  font-weight: 400;
  line-height: 20px;
  white-space: nowrap;
}

.bb-book-detail-error-actions {
  position: absolute;
  top: 166px;
  left: 0;
  width: 639px;
  height: 52px;
  display: flex;
  gap: 12px;
}

.bb-book-detail-error-actions div {
  height: 52px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.05);
}

.bb-book-detail-error-actions div:nth-child(1) {
  width: 220px;
}

.bb-book-detail-error-actions div:nth-child(2) {
  width: 182px;
}

.bb-book-detail-error-actions div:nth-child(3) {
  width: 213px;
}

.bb-book-detail-button:focus,
.bb-book-detail-button.webos-focused,
.bb-book-detail-retry:focus,
.bb-book-detail-retry.webos-focused {
  transform: none !important;
  box-shadow: 0 0 0 3px rgba(26, 214, 145, 0.9), 0 0 12px 2px rgba(26, 214, 145, 0.35);
}
</style>

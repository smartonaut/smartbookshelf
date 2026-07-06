<template>
  <nuxt-link class="bb-tv-author-card" :to="authorHref" :aria-label="`Open ${name}`">
    <span class="bb-tv-author-portrait" :style="{ background: portraitBackground }">
      <img v-if="imageSrc" :src="imageSrc" :alt="`${name} portrait`" @load="imageLoaded" :class="{ 'bb-tv-author-portrait-contain': coverContain }" />
      <span v-else class="bb-tv-author-initials">{{ initials }}</span>
    </span>
    <span class="bb-tv-author-copy">
      <span class="bb-tv-author-name">{{ name }}</span>
      <span class="bb-tv-author-count">{{ bookCountLabel }}</span>
    </span>
  </nuxt-link>
</template>

<script>
export default {
  props: {
    author: {
      type: Object,
      default: () => ({})
    },
    index: {
      type: Number,
      default: 0
    }
  },
  data() {
    return {
      coverContain: false
    }
  },
  computed: {
    name() {
      return this.author?.name || 'Unknown author'
    },
    authorHref() {
      return `/bookshelf/library?filter=authors.${this.$encode(this.author?.id || '')}`
    },
    initials() {
      return this.name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase()
    },
    numBooks() {
      return Number(this.author?.numBooks || 0)
    },
    bookCountLabel() {
      return `${this.$formatNumber(this.numBooks)} ${this.numBooks === 1 ? 'Book' : 'Books'}`
    },
    imageSrc() {
      if (!this.author?.imagePath || !this.serverAddress) return null
      const urlQuery = new URLSearchParams({ ts: this.author.updatedAt || Date.now() })
      if (this.$store.getters.getDoesServerImagesRequireToken) {
        urlQuery.append('token', this.$store.getters['user/getToken'])
      }
      return `${this.serverAddress}/api/authors/${this.author.id}/image?${urlQuery.toString()}`
    },
    serverAddress() {
      return this.$store.getters['user/getServerAddress']
    },
    portraitBackground() {
      const colors = ['#243a45', '#413048', '#423321', '#273d35', '#3b2f42', '#2a3f4c', '#433238']
      return colors[this.index % colors.length]
    }
  },
  methods: {
    imageLoaded(event) {
      const img = event.target
      if (!img?.naturalWidth || !img?.naturalHeight) return
      const ratio = img.naturalHeight / img.naturalWidth
      this.coverContain = Math.abs(ratio - 1) > 0.18
    }
  }
}
</script>

<style scoped>
.bb-tv-author-card {
  display: flex;
  width: 246px;
  height: 280px;
  flex-direction: column;
  overflow: hidden;
  border: 0;
  border-radius: 8px;
  background: #2f3030;
  color: #e6edf3;
  outline: none;
  text-decoration: none;
  transform: none;
  transition: box-shadow 160ms ease-out, background-color 160ms ease-out;
}

.bb-tv-author-card:focus,
.bb-tv-author-card.webos-focused {
  box-shadow: inset 0 0 0 3px #1ad691;
  transform: none !important;
}

.bb-tv-author-portrait {
  position: relative;
  display: flex;
  width: 246px;
  height: 220px;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.bb-tv-author-portrait::before,
.bb-tv-author-portrait::after {
  content: '';
  position: absolute;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.25);
}

.bb-tv-author-portrait::before {
  width: 92px;
  height: 92px;
  top: 32px;
  left: 77px;
}

.bb-tv-author-portrait::after {
  width: 188px;
  height: 112px;
  left: 29px;
  bottom: -34px;
}

.bb-tv-author-portrait img {
  position: relative;
  z-index: 2;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.bb-tv-author-portrait-contain {
  object-fit: contain !important;
}

.bb-tv-author-initials {
  position: relative;
  z-index: 3;
  color: rgba(255, 255, 255, 0.88);
  font-size: 46px;
  font-weight: 800;
  line-height: 58px;
}

.bb-tv-author-copy {
  display: flex;
  height: 60px;
  flex-direction: column;
  justify-content: center;
  gap: 3px;
  padding: 0 16px;
  background: rgba(0, 0, 0, 0.2);
}

.bb-tv-author-name,
.bb-tv-author-count {
  overflow: hidden;
  letter-spacing: 0;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bb-tv-author-name {
  color: #e6edf3;
  font-size: 16px;
  font-weight: 800;
  line-height: 20px;
}

.bb-tv-author-count {
  color: #a0a6ac;
  font-size: 13px;
  font-weight: 600;
  line-height: 16px;
}
</style>

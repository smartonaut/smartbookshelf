<template>
  <div>
    <tv-modal-shell
      v-if="isTvPlatform"
      v-model="show"
      aria-label="Bookmarks"
      shell-test-id="bookmarks-shell"
      panel-test-id="bookmarks-modal"
      initial-focus="[data-testid^='bookmark-row-'], [data-testid='bookmark-create']"
      :left="600"
      :top="200"
      :width="720"
      :height="680"
      @close="showBookmarkTitleInput = false"
    >
      <header class="bb-tv-bookmarks-header" data-testid="bookmarks-header">
        <template v-if="showBookmarkTitleInput">
          <button type="button" class="bb-tv-bookmarks-back" data-testid="bookmark-form-back" @click="showBookmarkTitleInput = false">
            <span class="material-symbols">arrow_back</span>
            <span>{{ $strings.ButtonBack }}</span>
          </button>
          <h2>{{ selectedBookmark ? 'Edit Bookmark' : 'New Bookmark' }}</h2>
        </template>
        <template v-else>
          <span class="material-symbols" aria-hidden="true">bookmark</span>
          <h2>{{ $strings.LabelYourBookmarks }}</h2>
        </template>
        <button type="button" class="bb-tv-bookmarks-close" data-testid="bookmarks-close" aria-label="Close bookmarks" @click="show = false">
          <span class="material-symbols">close</span>
        </button>
      </header>

      <section v-if="showBookmarkTitleInput" class="bb-tv-bookmarks-form" data-testid="bookmark-form">
        <p class="bb-tv-bookmarks-form-time">{{ this.$secondsToTimestamp(currentTime / _playbackRate) }}</p>
        <label class="bb-tv-bookmarks-form-label" for="tv-bookmark-note">Note</label>
        <input id="tv-bookmark-note" v-model="newBookmarkTitle" class="bb-tv-bookmarks-form-input" type="text" autocomplete="off" :placeholder="bookmarkPlaceholder()" />
        <tv-button variant="primary" class="bb-tv-bookmarks-form-submit" data-testid="bookmark-form-submit" @click="submitBookmark">
          {{ selectedBookmark ? 'Update' : 'Create' }}
        </tv-button>
      </section>

      <section v-else class="bb-tv-bookmarks-list" role="listbox" aria-label="Bookmarks">
        <tv-list-row v-for="bookmark in bookmarks" :key="bookmark.id" class="bb-tv-bookmarks-row" role="option" :selected="currentTime === bookmark.time" :data-testid="`bookmark-row-${bookmark.time}`" @click="clickBookmark(bookmark)">
          <span class="material-symbols bb-tv-bookmarks-row-icon" :class="{ fill: currentTime === bookmark.time }" aria-hidden="true">bookmark</span>
          <span class="bb-tv-bookmarks-row-copy">
            <span class="bb-tv-bookmarks-row-title">{{ bookmark.title }}</span>
            <span class="bb-tv-bookmarks-row-time">{{ $secondsToTimestamp(bookmark.time / _playbackRate) }}</span>
          </span>
          <button type="button" class="bb-tv-bookmarks-row-action" :data-testid="`bookmark-edit-${bookmark.time}`" aria-label="Edit bookmark" @click.stop="editBookmark(bookmark)">
            <span class="material-symbols">edit</span>
          </button>
          <button type="button" class="bb-tv-bookmarks-row-action" :data-testid="`bookmark-delete-${bookmark.time}`" aria-label="Delete bookmark" @click.stop="deleteBookmark(bookmark)">
            <span class="material-symbols">delete</span>
          </button>
        </tv-list-row>

        <p v-if="!bookmarks.length" class="bb-tv-bookmarks-empty">{{ $strings.MessageNoBookmarks }}</p>
      </section>

      <footer v-if="canCreateBookmark && !showBookmarkTitleInput" class="bb-tv-bookmarks-footer" data-testid="bookmarks-footer">
        <tv-button variant="primary" icon="add" data-testid="bookmark-create" @click="createBookmark">
          {{ $strings.ButtonCreateBookmark }} · {{ this.$secondsToTimestamp(currentTime / _playbackRate) }}
        </tv-button>
      </footer>
    </tv-modal-shell>

    <modals-modal v-else v-model="show" :width="400" height="100%" initial-focus="[role='option'], [data-testid='bookmark-create']">
      <template #outer>
        <div class="absolute top-11 left-4 z-40">
          <p class="text-white text-2xl truncate">{{ $strings.LabelYourBookmarks }}</p>
        </div>
      </template>
      <div class="w-full h-full overflow-hidden absolute top-0 left-0 flex items-center justify-center" @click="show = false">
        <div class="w-full rounded-lg bg-primary border border-border overflow-y-auto overflow-x-hidden relative mt-16" style="max-height: 80vh" @click.stop.prevent>
          <div class="w-full h-full p-4" v-if="showBookmarkTitleInput">
            <div class="flex mb-4 items-center">
              <div class="w-9 h-9 flex items-center justify-center rounded-full hover:bg-white hover:bg-opacity-10 cursor-pointer" data-focusable @click.stop="showBookmarkTitleInput = false">
                <span class="material-symbols text-3xl">arrow_back</span>
              </div>
              <p class="text-xl pl-2">{{ selectedBookmark ? 'Edit Bookmark' : 'New Bookmark' }}</p>
              <div class="flex-grow" />
              <p class="text-xl font-mono">{{ this.$secondsToTimestamp(currentTime / _playbackRate) }}</p>
            </div>

            <ui-text-input-with-label v-model="newBookmarkTitle" :placeholder="bookmarkPlaceholder()" :autofocus="false" ref="noteInput" label="Note" />
            <div class="flex justify-end mt-6">
              <ui-btn color="success" class="w-full" @click.stop="submitBookmark">{{ selectedBookmark ? 'Update' : 'Create' }}</ui-btn>
            </div>
          </div>
          <div class="w-full h-full" v-else>
            <template v-for="bookmark in bookmarks">
              <modals-bookmarks-bookmark-item :key="bookmark.id" :highlight="currentTime === bookmark.time" :bookmark="bookmark" :playback-rate="_playbackRate" @click="clickBookmark" @edit="editBookmark" @delete="deleteBookmark" />
            </template>
            <div v-if="!bookmarks.length" class="flex h-32 items-center justify-center">
              <p class="text-xl">{{ $strings.MessageNoBookmarks }}</p>
            </div>
          </div>
          <div v-if="canCreateBookmark && !showBookmarkTitleInput" class="flex px-4 py-2 items-center text-center justify-between border-b border-fg/10 bg-success cursor-pointer text-white text-opacity-80 sticky bottom-0 left-0 w-full" data-focusable data-testid="bookmark-create" role="button" @click.stop="createBookmark">
            <span class="material-symbols">add</span>
            <p class="text-base pl-2">{{ $strings.ButtonCreateBookmark }}</p>
            <p class="text-sm font-mono">{{ this.$secondsToTimestamp(currentTime / _playbackRate) }}</p>
          </div>
        </div>
      </div>
    </modals-modal>
  </div>
</template>

<script>
import { Dialog } from '@capacitor/dialog'

export default {
  props: {
    value: Boolean,
    bookmarks: {
      type: Array,
      default: () => []
    },
    currentTime: {
      type: Number,
      default: 0
    },
    playbackRate: {
      type: Number,
      default: 1
    },
    libraryItemId: String
  },
  data() {
    return {
      selectedBookmark: null,
      showBookmarkTitleInput: false,
      newBookmarkTitle: ''
    }
  },
  watch: {
    show(newVal) {
      if (newVal) {
        this.showBookmarkTitleInput = false
        this.newBookmarkTitle = ''
      }
    },
    showBookmarkTitleInput(newVal) {
      if (!this.isTvPlatform || !this.show) return
      const selector = newVal ? '[data-testid="bookmark-form-back"]' : '[data-testid^="bookmark-row-"], [data-testid="bookmark-create"]'
      this.focusTvTarget(selector)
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
    isTvPlatform() {
      if (['webos', 'tizen'].includes(this.$platform)) return true
      if (typeof document === 'undefined') return false
      return ['webos', 'tizen'].includes(document.documentElement.dataset.platform)
    },
    canCreateBookmark() {
      return !this.bookmarks.find((bm) => bm.time === this.currentTime)
    },
    _playbackRate() {
      if (!this.playbackRate || isNaN(this.playbackRate)) return 1
      return this.playbackRate
    }
  },
  methods: {
    bookmarkPlaceholder() {
      // using a method prevents caching the date
      return this.$formatDate(Date.now(), 'MMM dd, yyyy HH:mm')
    },
    editBookmark(bm) {
      this.selectedBookmark = bm
      this.newBookmarkTitle = bm.title
      this.showBookmarkTitleInput = true
    },
    async deleteBookmark(bm) {
      await this.$hapticsImpact()
      const { value } = await Dialog.confirm({
        title: 'Remove Bookmark',
        message: this.$strings.MessageConfirmRemoveBookmark
      })
      if (!value) return

      this.$nativeHttp
        .delete(`/api/me/item/${this.libraryItemId}/bookmark/${bm.time}`)
        .then(() => {
          this.$store.commit('user/deleteBookmark', { libraryItemId: this.libraryItemId, time: bm.time })
        })
        .catch((error) => {
          this.$toast.error(this.$strings.ToastBookmarkRemoveFailed)
          console.error(error)
        })
    },
    async clickBookmark(bm) {
      await this.$hapticsImpact()
      this.$emit('select', bm)
    },
    submitUpdateBookmark(updatedBookmark) {
      this.$nativeHttp
        .patch(`/api/me/item/${this.libraryItemId}/bookmark`, updatedBookmark)
        .then((bookmark) => {
          this.$store.commit('user/updateBookmark', bookmark)
          this.showBookmarkTitleInput = false
        })
        .catch((error) => {
          this.$toast.error(this.$strings.ToastBookmarkUpdateFailed)
          console.error(error)
        })
    },
    submitCreateBookmark() {
      if (!this.newBookmarkTitle) {
        this.newBookmarkTitle = this.$formatDate(Date.now(), 'MMM dd, yyyy HH:mm')
      }
      const bookmark = {
        title: this.newBookmarkTitle,
        time: Math.floor(this.currentTime)
      }
      this.$nativeHttp
        .post(`/api/me/item/${this.libraryItemId}/bookmark`, bookmark)
        .then(() => {
          this.$toast.success('Bookmark added')
        })
        .catch((error) => {
          this.$toast.error(this.$strings.ToastBookmarkCreateFailed)
          console.error(error)
        })

      this.newBookmarkTitle = ''
      this.showBookmarkTitleInput = false

      this.show = false
    },
    createBookmark() {
      this.selectedBookmark = null
      this.newBookmarkTitle = ''
      this.showBookmarkTitleInput = true
    },
    async submitBookmark() {
      await this.$hapticsImpact()
      if (this.selectedBookmark) {
        var updatePayload = {
          ...this.selectedBookmark,
          title: this.newBookmarkTitle
        }
        this.submitUpdateBookmark(updatePayload)
      } else {
        this.submitCreateBookmark()
      }
    },
    focusTvTarget(selector) {
      this.$nextTick(() => {
        const target = this.$el?.querySelector?.(selector)
        if (!target) return
        const tvRemote = this.$tvRemote || window.$nuxt?.$tvRemote
        if (tvRemote) tvRemote.setFocus(target)
        else target.focus()
      })
    }
  },
  mounted() {}
}
</script>

<style>
.bb-tv-bookmarks-header {
  position: absolute;
  top: 0;
  left: 0;
  width: 720px;
  height: 76px;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 24px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.bb-tv-bookmarks-header .material-symbols {
  color: #1ad691;
  font-size: 24px;
}

.bb-tv-bookmarks-header h2 {
  flex: 1;
  min-width: 0;
  margin: 0;
  color: #f3f4f4;
  font-size: 22px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bb-tv-bookmarks-back {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  padding: 0 16px;
  border: 0;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.06);
  color: #f3f4f4;
  font-size: 15px;
  font-weight: 700;
}

.bb-tv-bookmarks-close {
  width: 42px;
  height: 42px;
  flex-shrink: 0;
  border: 0;
  border-radius: 21px;
  background: rgba(255, 255, 255, 0.06);
  color: rgba(255, 255, 255, 0.78);
  display: flex;
  align-items: center;
  justify-content: center;
}

.bb-tv-bookmarks-list {
  position: absolute;
  top: 76px;
  left: 0;
  right: 0;
  bottom: 100px;
  padding: 16px 24px;
  overflow-x: hidden;
  overflow-y: auto;
}

.bb-tv-bookmarks-row {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 8px;
  padding: 0 16px;
}

.bb-tv-bookmarks-row-icon {
  color: rgba(255, 255, 255, 0.5);
  font-size: 20px;
}

.bb-tv-bookmarks-row-icon.fill {
  color: #1ad691;
}

.bb-tv-bookmarks-row-copy {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  text-align: left;
}

.bb-tv-bookmarks-row-title {
  min-width: 0;
  color: #f3f4f4;
  font-size: 15px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bb-tv-bookmarks-row-time {
  color: rgba(255, 255, 255, 0.55);
  font-family: var(--font-mono);
  font-size: 13px;
}

.bb-tv-bookmarks-row-action {
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  border: 0;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.06);
  color: rgba(255, 255, 255, 0.72);
  display: flex;
  align-items: center;
  justify-content: center;
}

.bb-tv-bookmarks-row-action .material-symbols {
  font-size: 18px;
}

.bb-tv-bookmarks-empty {
  padding: 40px 0;
  color: rgba(255, 255, 255, 0.55);
  font-size: 15px;
  text-align: center;
}

.bb-tv-bookmarks-footer {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 720px;
  height: 100px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 24px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
}

.bb-tv-bookmarks-form {
  position: absolute;
  top: 76px;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 24px;
}

.bb-tv-bookmarks-form-time {
  margin: 0 0 20px;
  color: rgba(255, 255, 255, 0.62);
  font-family: var(--font-mono);
  font-size: 22px;
  font-weight: 700;
}

.bb-tv-bookmarks-form-label {
  display: block;
  margin-bottom: 8px;
  color: rgba(255, 255, 255, 0.62);
  font-size: 13px;
  font-weight: 700;
  text-transform: uppercase;
}

.bb-tv-bookmarks-form-input {
  width: 100%;
  height: 52px;
  margin-bottom: 24px;
  padding: 0 16px;
  border: 2px solid rgba(255, 255, 255, 0.14);
  border-radius: 8px;
  background: #383838;
  color: #f3f4f4;
  font-size: 16px;
}

.bb-tv-bookmarks-form-input:focus {
  border-color: #1ad691;
  outline: none;
}

.bb-tv-bookmarks-form-submit {
  width: 100%;
}

html[data-platform='webos'] .bb-tv-bookmarks-row:focus,
html[data-platform='webos'] .bb-tv-bookmarks-row.webos-focused,
html[data-platform='webos'] .bb-tv-bookmarks-row-action:focus,
html[data-platform='webos'] .bb-tv-bookmarks-row-action.webos-focused,
html[data-platform='webos'] .bb-tv-bookmarks-close:focus,
html[data-platform='webos'] .bb-tv-bookmarks-close.webos-focused,
html[data-platform='webos'] .bb-tv-bookmarks-back:focus,
html[data-platform='webos'] .bb-tv-bookmarks-back.webos-focused,
html[data-platform='tizen'] .bb-tv-bookmarks-row:focus,
html[data-platform='tizen'] .bb-tv-bookmarks-row.webos-focused,
html[data-platform='tizen'] .bb-tv-bookmarks-row-action:focus,
html[data-platform='tizen'] .bb-tv-bookmarks-row-action.webos-focused,
html[data-platform='tizen'] .bb-tv-bookmarks-close:focus,
html[data-platform='tizen'] .bb-tv-bookmarks-close.webos-focused,
html[data-platform='tizen'] .bb-tv-bookmarks-back:focus,
html[data-platform='tizen'] .bb-tv-bookmarks-back.webos-focused {
  transform: none !important;
}
</style>

<template>
  <div v-if="playbackSession" id="streamContainer" class="fixed top-0 left-0 layout-wrapper right-0 z-50 pointer-events-none" :class="{ fullscreen: showFullscreen, 'ios-player': $platform === 'ios', 'web-player': $platform === 'web' }">
    <div v-if="showFullscreen" class="audio-player-surface w-full h-full z-10 absolute top-0 left-0 pointer-events-auto" :style="{ backgroundColor: coverRgb }">
      <div class="w-full h-full absolute top-0 left-0 pointer-events-none audio-player-gradient" style="background: var(--gradient-audio-player)" />

      <div v-if="!showScreensaverState" class="tv-player-topbar">
        <button type="button" class="tv-player-topbar-minimize cursor-pointer" aria-label="Minimize player" @click="collapseFullscreen">
          <span class="material-symbols">expand_more</span>
          <span>MINIMIZE</span>
        </button>
        <div class="tv-player-stream-meta" aria-hidden="true">
          <span>{{ playMethodLabel }}</span>
          <span>{{ playbackQualityLabel }}</span>
        </div>
        <button type="button" class="tv-player-topbar-more cursor-pointer" aria-label="Player options" @click="showMoreMenuDialog = true">
          <span class="material-symbols">more_horiz</span>
        </button>
      </div>

      <div v-if="showScreensaverState" class="tv-player-screensaver" data-testid="player-screensaver-state" role="status" aria-live="polite">
        <p class="tv-screensaver-time" data-testid="screensaver-time">{{ screensaverTimeLabel }}</p>
        <p class="tv-screensaver-date" data-testid="screensaver-date">{{ screensaverDateLabel }}</p>
        <div class="tv-screensaver-cover" data-testid="screensaver-cover" aria-hidden="true">
          <img
            v-if="screensaverCoverUrl && !screensaverCoverFailed"
            class="tv-screensaver-cover-image"
            data-testid="screensaver-cover-image"
            :src="screensaverCoverUrl"
            alt=""
            @error="screensaverCoverFailed = true"
            @load="screensaverCoverFailed = false"
          />
          <span v-else class="material-symbols tv-screensaver-cover-icon">auto_stories</span>
          <div class="tv-screensaver-cover-footer">
            <p class="tv-screensaver-cover-title">{{ title }}</p>
            <p class="tv-screensaver-cover-author">{{ authorName }}</p>
          </div>
        </div>
        <h1 class="tv-screensaver-title" data-testid="screensaver-title">{{ title }}</h1>
        <p class="tv-screensaver-byline" data-testid="screensaver-byline">by {{ authorName }}</p>
        <p class="tv-screensaver-eyebrow" data-testid="screensaver-eyebrow">NOW PLAYING</p>
        <p class="tv-screensaver-now-playing" data-testid="screensaver-now-playing">{{ screensaverNowPlayingLabel }}</p>
        <p class="tv-screensaver-dismiss" data-testid="screensaver-dismiss">Press any button to dismiss</p>
      </div>

      <div v-if="showNetworkLostState" class="tv-player-network-lost" data-testid="player-network-lost-state" role="status" aria-live="polite">
        <span class="material-symbols tv-player-network-lost-icon" aria-hidden="true">wifi_off</span>
        <h1>Connection lost</h1>
        <p>Playback continues offline. Sync will resume when connection is restored.</p>
        <button type="button" class="tv-player-network-reconnect" data-focusable data-testid="player-network-reconnect" @click.stop="retryNetworkConnection">
          <span class="material-symbols" aria-hidden="true">refresh</span>
          <span>Reconnect</span>
        </button>
      </div>

      <div class="legacy-player-collapse top-4 left-4 absolute cursor-pointer">
        <span class="material-symbols text-5xl" data-focusable :class="{ 'text-black text-opacity-75': coverBgIsLight && theme !== 'black' }" @click="collapseFullscreen">keyboard_arrow_down</span>
      </div>
      <div v-show="showCastBtn" class="legacy-player-cast top-6 right-16 absolute cursor-pointer">
        <span class="material-symbols text-3xl" data-focusable :class="coverBgIsLight && theme !== 'black' ? 'text-black' : ''" @click="castClick">{{ isCasting ? 'cast_connected' : 'cast' }}</span>
      </div>
      <div class="legacy-player-more top-6 right-4 absolute cursor-pointer">
        <span class="material-symbols text-3xl" data-focusable :class="{ 'text-black text-opacity-75': coverBgIsLight && theme !== 'black' }" @click="showMoreMenuDialog = true">more_vert</span>
      </div>
      <p class="legacy-player-mode top-4 absolute left-0 right-0 mx-auto text-center uppercase tracking-widest text-opacity-75" :class="{ 'text-black text-opacity-75': coverBgIsLight && theme !== 'black' }" style="font-size: 10px">{{ playMethodLabel }}</p>
    </div>

    <div v-if="playerSettings.useChapterTrack && playerSettings.useTotalTrack && showFullscreen && !showPlayerBlockedState" class="absolute total-track w-full z-30 px-6">
      <div class="flex">
        <p class="font-mono text-fg" style="font-size: 0.8rem">{{ currentTimePretty }}</p>
        <div class="flex-grow" />
        <p class="font-mono text-fg" style="font-size: 0.8rem">{{ totalTimeRemainingPretty }}</p>
      </div>
      <div class="w-full">
        <div class="h-1 w-full bg-track/50 relative rounded-full">
          <div ref="totalReadyTrack" class="h-full bg-track-buffered absolute top-0 left-0 pointer-events-none rounded-full" />
          <div ref="totalBufferedTrack" class="h-full bg-track absolute top-0 left-0 pointer-events-none rounded-full" />
          <div ref="totalPlayedTrack" class="h-full bg-track-cursor absolute top-0 left-0 pointer-events-none rounded-full" />
        </div>
      </div>
    </div>

    <div v-if="!showPlayerBlockedState" class="cover-wrapper absolute z-30 pointer-events-auto" @click="clickContainer">
      <div class="w-full h-full flex justify-center">
        <covers-book-cover v-if="libraryItem || localLibraryItemCoverSrc" ref="cover" :library-item="libraryItem" :download-cover="localLibraryItemCoverSrc" :width="bookCoverWidth" :book-cover-aspect-ratio="bookCoverAspectRatio" raw @imageLoaded="coverImageLoaded" />
      </div>

      <div v-if="syncStatus === $constants.SyncStatus.FAILED" class="absolute top-0 left-0 w-full h-full flex items-center justify-center z-30" @click.stop="showSyncsFailedDialog">
        <span class="material-symbols text-error text-3xl">error</span>
      </div>
    </div>

    <div v-if="!showPlayerBlockedState" class="title-author-texts absolute z-30 left-0 right-0 overflow-hidden" @click="clickTitleAndAuthor">
      <div ref="titlewrapper" class="overflow-hidden relative">
        <p class="title-text whitespace-nowrap"></p>
      </div>
      <p class="author-text text-fg text-opacity-75 truncate">{{ playerByline }}</p>
    </div>

    <div v-if="!showPlayerBlockedState" id="playerContent" class="playerContainer w-full z-20 absolute bottom-0 left-0 right-0 p-2 pointer-events-auto transition-all" :style="{ backgroundColor: showFullscreen ? '' : coverRgb }" @click="clickContainer">
      <div v-if="showFullscreen" class="player-action-bar absolute bottom-4 left-0 right-0 w-full pb-4 pt-2 mx-auto px-6" style="max-width: 414px">
        <div class="legacy-player-action-row flex items-center justify-between pointer-events-auto">
          <span v-if="!isPodcast && serverLibraryItemId && socketConnected" class="material-symbols text-3xl text-fg-muted cursor-pointer" data-focusable :class="{ fill: bookmarks.length }" @click="$emit('showBookmarks')">bookmark</span>
          <!-- hidden for podcasts but still using this as a placeholder -->
          <span v-else class="material-symbols text-3xl text-white text-opacity-0">bookmark</span>

          <span class="font-mono text-fg-muted cursor-pointer" data-focusable style="font-size: 1.35rem" @click="$emit('selectPlaybackSpeed')">{{ currentPlaybackRate }}x</span>
          <svg v-if="!sleepTimerRunning" xmlns="http://www.w3.org/2000/svg" class="h-7 w-7 text-fg-muted cursor-pointer" data-focusable fill="none" viewBox="0 0 24 24" stroke="currentColor" @click.stop="$emit('showSleepTimer')">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
          </svg>
          <div v-else class="h-7 w-7 flex items-center justify-around cursor-pointer" data-focusable @click.stop="$emit('showSleepTimer')">
            <p class="text-xl font-mono text-success">{{ sleepTimeRemainingPretty }}</p>
          </div>

          <span class="material-symbols text-3xl text-fg cursor-pointer" data-focusable :class="chapters.length ? 'text-opacity-75' : 'text-opacity-10'" @click="clickChaptersBtn">format_list_bulleted</span>
        </div>
        <div class="tv-player-action-grid pointer-events-auto">
          <button type="button" class="tv-player-action-card cursor-pointer" :disabled="isPodcast || !serverLibraryItemId || !socketConnected" @click.stop="$emit('showBookmarks')">
            <span class="material-symbols tv-player-action-icon" :class="{ fill: bookmarks.length }">bookmark</span>
            <span class="tv-player-action-value">{{ bookmarks.length }}</span>
            <span class="tv-player-action-label">BOOKMARKS</span>
          </button>
          <button type="button" class="tv-player-action-card cursor-pointer" @click.stop="$emit('selectPlaybackSpeed')">
            <span class="material-symbols tv-player-action-icon">bolt</span>
            <span class="tv-player-action-value">{{ playbackRateLabel }}</span>
            <span class="tv-player-action-label">SPEED</span>
          </button>
          <button type="button" class="tv-player-action-card cursor-pointer" @click.stop="$emit('showSleepTimer')">
            <span class="material-symbols tv-player-action-icon">bedtime</span>
            <span class="tv-player-action-value">{{ sleepTimerRunning ? sleepTimeRemainingPretty : 'Off' }}</span>
            <span class="tv-player-action-label">SLEEP</span>
          </button>
          <button type="button" class="tv-player-action-card cursor-pointer" :disabled="!chapters.length" @click.stop="clickChaptersBtn">
            <span class="material-symbols tv-player-action-icon">menu</span>
            <span class="tv-player-action-value">{{ chapterCountLabel }}</span>
            <span class="tv-player-action-label">CHAPTERS</span>
          </button>
        </div>
      </div>
      <div v-else class="w-full h-full absolute top-0 left-0 pointer-events-none audio-player-gradient-minimized" style="background: var(--gradient-minimized-audio-player)" />

      <div id="playerControls" class="absolute right-0 bottom-0 mx-auto" style="max-width: 414px">
        <div class="flex items-center max-w-full" :class="playerSettings.lockUi ? 'justify-center' : 'justify-between'">
          <span v-show="(showFullscreen || isTvPlatform) && !playerSettings.lockUi" class="material-symbols next-icon text-fg cursor-pointer" data-focusable :class="showLoadingState ? 'text-opacity-10' : 'text-opacity-75'" @click.stop="jumpChapterStart">first_page</span>
          <div v-show="!playerSettings.lockUi" class="jump-icon text-fg cursor-pointer flex flex-col items-center" data-focusable :class="showLoadingState ? 'text-opacity-10' : 'text-opacity-75'" @click.stop="jumpBackwards">
            <span class="material-symbols text-3xl leading-none">replay</span>
            <span v-if="showFullscreen || isTvPlatform" class="jump-label text-[10px] font-semibold leading-tight">{{ jumpBackwardsLabel }}</span>
          </div>
          <div class="play-btn cursor-pointer shadow-sm flex items-center justify-center rounded-full text-primary mx-4 relative overflow-hidden" data-focusable :style="{ backgroundColor: coverRgb }" :class="{ 'animate-spin': seekLoading }" @mousedown.prevent @mouseup.prevent @click.stop="playPauseClick">
            <div v-if="!coverBgIsLight" class="absolute top-0 left-0 w-full h-full bg-white bg-opacity-20 pointer-events-none" />

            <span v-if="!showLoadingState" class="material-symbols fill" :class="{ 'text-white': coverRgb && !coverBgIsLight }">{{ seekLoading ? 'autorenew' : !isPlaying ? 'play_arrow' : 'pause' }}</span>
            <widgets-spinner-icon v-else class="h-8 w-8" />
          </div>
          <div v-show="!playerSettings.lockUi" class="jump-icon text-fg cursor-pointer flex flex-col items-center" data-focusable :class="showLoadingState ? 'text-opacity-10' : 'text-opacity-75'" @click.stop="jumpForward">
            <span class="material-symbols text-3xl leading-none">forward_media</span>
            <span v-if="showFullscreen || isTvPlatform" class="jump-label text-[10px] font-semibold leading-tight">{{ jumpForwardLabel }}</span>
          </div>
          <span v-show="(showFullscreen || isTvPlatform) && !playerSettings.lockUi" class="material-symbols next-icon text-fg cursor-pointer" data-focusable :class="nextChapter && !showLoadingState ? 'text-opacity-75' : 'text-opacity-10'" @click.stop="jumpNextChapter">last_page</span>
        </div>
      </div>

      <div id="playerTrack" class="absolute left-0 w-full px-6">
        <div class="flex pointer-events-none">
          <p class="font-mono text-fg" style="font-size: 0.8rem" ref="currentTimestamp">0:00</p>
          <div class="flex-grow" />
          <p class="font-mono text-fg" style="font-size: 0.8rem">{{ timeRemainingPretty }}</p>
        </div>
        <div ref="track" class="h-1.5 w-full bg-track/50 relative rounded-full" :class="{ 'animate-pulse': showLoadingState }" @click.stop>
          <div ref="readyTrack" class="h-full bg-track-buffered absolute top-0 left-0 rounded-full pointer-events-none" />
          <div ref="bufferedTrack" class="h-full bg-track absolute top-0 left-0 rounded-full pointer-events-none" />
          <div ref="playedTrack" class="h-full bg-track-cursor absolute top-0 left-0 rounded-full pointer-events-none" />
          <div ref="trackCursor" class="h-7 w-7 rounded-full absolute pointer-events-auto flex items-center justify-center" :style="{ top: '-11px' }" :class="{ 'opacity-0': playerSettings.lockUi || !showFullscreen }" @touchstart="touchstartCursor">
            <div class="bg-track-cursor rounded-full w-3.5 h-3.5 pointer-events-none" />
          </div>
        </div>
      </div>
    </div>

    <modals-chapters-modal v-model="showChapterModal" :current-chapter="currentChapter" :chapters="chapters" :playback-rate="currentPlaybackRate" @select="selectChapter" />
    <modals-dialog v-model="showMoreMenuDialog" :items="menuItems" width="80vw" @action="clickMenuAction" />
  </div>
</template>

<script>
import { Capacitor } from '@capacitor/core'
import { AbsAudioPlayer } from '@/plugins/webos'
import { Dialog } from '@capacitor/dialog'
import { getAverageColorFromCoverUrl } from '@/utils/coverAverageColor'
import WrappingMarquee from '@/assets/WrappingMarquee.js'
import jumpLabelMixin from '@/mixins/jumpLabel'

export default {
  props: {
    bookmarks: {
      type: Array,
      default: () => []
    },
    sleepTimerRunning: Boolean,
    sleepTimeRemaining: Number,
    serverLibraryItemId: String
  },
  mixins: [jumpLabelMixin],
  data() {
    return {
      windowHeight: 0,
      windowWidth: 0,
      playbackSession: null,
      showChapterModal: false,
      showFullscreen: false,
      totalDuration: 0,
      currentPlaybackRate: 1,
      currentTime: 0,
      bufferedTime: 0,
      playInterval: null,
      trackWidth: 0,
      isPlaying: false,
      isEnded: false,
      volume: 0.5,
      readyTrackWidth: 0,
      seekedTime: 0,
      seekLoading: false,
      touchStartY: 0,
      touchStartTime: 0,
      playerSettings: {
        useChapterTrack: false,
        useTotalTrack: true,
        scaleElapsedTimeBySpeed: true,
        lockUi: false
      },
      isLoading: false,
      isCheckingServerProgress: false,
      isDraggingCursor: false,
      draggingTouchStartX: 0,
      draggingTouchStartTime: 0,
      draggingCurrentTime: 0,
      syncStatus: 0,
      showMoreMenuDialog: false,
      coverRgb: 'rgb(55, 56, 56)',
      coverBgIsLight: false,
      titleMarquee: null,
      isRefreshingUI: false,
      showScreensaver: false,
      screensaverCoverFailed: false,
      screensaverTimer: null,
      screensaverClockTimer: null,
      screensaverNow: new Date(),
      screensaverIdleMs: 5 * 60 * 1000
    }
  },
  watch: {
    showFullscreen(val) {
      this.updateScreenSize()
      this.$store.commit('setPlayerFullscreen', !!val)
      document.querySelector('body').style.backgroundColor = this.showFullscreen ? this.coverRgb : ''
      this.syncScreensaverTimer()
      // Die Track-Breite unterscheidet sich zwischen Vollbild (1560px) und Mini-Leiste
      // (1271px). Ohne Neumessung bleibt der Fortschrittsbalken in der alten Breite
      // stehen und laeuft in der Mini-Leiste durch die Bedienknoepfe.
      this.$nextTick(() => {
        if (!this.$refs.track) return
        this.trackWidth = this.$refs.track.clientWidth
        this.readyTrackWidth = Math.min(this.readyTrackWidth, this.trackWidth)
        this.updateReadyTrack()
        this.updateTrack()
      })
    },
    playbackSession() {
      this.screensaverCoverFailed = false
      this.syncScreensaverTimer()
    },
    isPlaying() {
      this.syncScreensaverTimer()
    },
    networkConnected() {
      this.syncScreensaverTimer()
    },
    bookCoverAspectRatio() {
      this.updateScreenSize()
    },
    title(val) {
      if (this.titleMarquee) this.titleMarquee.init(val)
    }
  },
  computed: {
    theme() {
      return document.documentElement.dataset.theme || 'dark'
    },
    isTvPlatform() {
      if (['webos', 'tizen'].includes(this.$platform)) return true
      return ['webos', 'tizen'].includes(document.documentElement.dataset.platform)
    },
    networkConnected() {
      return this.$store.state.networkConnected
    },
    showNetworkLostState() {
      return this.isTvPlatform && this.showFullscreen && !this.networkConnected
    },
    screensaverCanRun() {
      return this.isTvPlatform && this.showFullscreen && this.playbackSession && this.networkConnected && this.isPlaying && !this.showNetworkLostState
    },
    showScreensaverState() {
      return this.screensaverCanRun && this.showScreensaver
    },
    showPlayerBlockedState() {
      return this.showNetworkLostState || this.showScreensaverState
    },
    menuItems() {
      const items = []
      // TODO: Implement on iOS
      if (this.$platform !== 'ios' && !this.isPodcast && this.mediaId) {
        items.push({
          text: this.$strings.ButtonHistory,
          value: 'history',
          icon: 'history'
        })
      }

      items.push(
        ...[
          {
            text: this.$strings.LabelTotalTrack,
            value: 'total_track',
            icon: this.playerSettings.useTotalTrack ? 'check_box' : 'check_box_outline_blank'
          },
          {
            text: this.$strings.LabelChapterTrack,
            value: 'chapter_track',
            icon: this.playerSettings.useChapterTrack ? 'check_box' : 'check_box_outline_blank'
          },
          {
            text: this.$strings.LabelScaleElapsedTimeBySpeed,
            value: 'scale_elapsed_time',
            icon: this.playerSettings.scaleElapsedTimeBySpeed ? 'check_box' : 'check_box_outline_blank'
          },
          {
            text: this.playerSettings.lockUi ? this.$strings.LabelUnlockPlayer : this.$strings.LabelLockPlayer,
            value: 'lock',
            icon: this.playerSettings.lockUi ? 'lock' : 'lock_open'
          },
          {
            text: this.$strings.LabelClosePlayer,
            value: 'close',
            icon: 'close'
          }
        ]
      )

      return items
    },
    jumpForwardLabel() {
      return this.getJumpLabel(this.jumpForwardTime)
    },
    jumpBackwardsLabel() {
      return this.getJumpLabel(this.jumpBackwardsTime)
    },
    jumpForwardTime() {
      return this.$store.getters['getJumpForwardTime']
    },
    jumpBackwardsTime() {
      return this.$store.getters['getJumpBackwardsTime']
    },
    bookCoverAspectRatio() {
      return this.$store.getters['libraries/getBookCoverAspectRatio']
    },
    bookCoverWidth() {
      if (this.isTvPlatform) return this.showFullscreen ? 420 : 80
      if (this.showFullscreen) return this.fullscreenBookCoverWidth
      return 46 / this.bookCoverAspectRatio
    },
    fullscreenBookCoverWidth() {
      if (this.isTvPlatform) return 420
      if (this.windowWidth < this.windowHeight) {
        // Portrait
        let sideSpace = 20
        if (this.bookCoverAspectRatio === 1.6) sideSpace += (this.windowWidth - sideSpace) * 0.375

        const availableHeight = this.windowHeight - 400
        let width = this.windowWidth - sideSpace
        const totalHeight = width * this.bookCoverAspectRatio
        if (totalHeight > availableHeight) {
          width = availableHeight / this.bookCoverAspectRatio
        }
        return width
      } else {
        // Landscape (always a TV on webOS/Tizen) — use a larger cover so the
        // artwork reads well from across the room.
        const heightScale = (this.windowHeight - 200) / 651
        if (this.bookCoverAspectRatio === 1) {
          return 340 * heightScale
        }
        return 250 * heightScale
      }
    },
    showLoadingState() {
      return this.isLoading || this.isCheckingServerProgress
    },
    showCastBtn() {
      return this.$store.state.isCastAvailable
    },
    isCasting() {
      return this.mediaPlayer === 'cast-player'
    },
    mediaPlayer() {
      return this.playbackSession?.mediaPlayer || null
    },
    mediaType() {
      return this.playbackSession?.mediaType || null
    },
    isPodcast() {
      return this.mediaType === 'podcast'
    },
    mediaMetadata() {
      return this.playbackSession?.mediaMetadata || null
    },
    libraryItem() {
      return this.playbackSession?.libraryItem || null
    },
    localLibraryItem() {
      return this.playbackSession?.localLibraryItem || null
    },
    localLibraryItemCoverSrc() {
      var localItemCover = this.localLibraryItem?.coverContentUrl || null
      if (localItemCover) return Capacitor.convertFileSrc(localItemCover)
      return null
    },
    screensaverCoverUrl() {
      if (this.localLibraryItemCoverSrc) return this.localLibraryItemCoverSrc
      if (!this.libraryItem) return ''
      const url = this.$store.getters['globals/getLibraryItemCoverSrc'](this.libraryItem, '', true)
      return url || ''
    },
    playMethod() {
      return this.playbackSession?.playMethod || 0
    },
    isLocalPlayMethod() {
      return this.playMethod == this.$constants.PlayMethod.LOCAL
    },
    isDirectPlayMethod() {
      return this.playMethod == this.$constants.PlayMethod.DIRECTPLAY
    },
    playMethodLabel() {
      if (this.isDirectPlayMethod) return this.$strings.LabelPlaybackDirect
      if (this.isLocalPlayMethod) return this.$strings.LabelPlaybackLocal
      return this.$strings.LabelPlaybackTranscode
    },
    playbackQualityLabel() {
      const track = this.playbackSession?.audioTrack || this.playbackSession?.audioTracks?.[0] || {}
      const metadata = track.metadata || {}
      const bitRate = metadata.bitRate || metadata.bitrate || track.bitRate || track.bitrate
      const channelCount = metadata.channels || track.channels || 2
      const bitrateLabel = bitRate ? `${Math.round(Number(bitRate) / 1000)} kbps` : '128 kbps'
      const channelLabel = Number(channelCount) === 1 ? 'Mono' : 'Stereo'
      return `${bitrateLabel} / ${channelLabel}`
    },
    playbackRateLabel() {
      if (!this.currentPlaybackRate || isNaN(this.currentPlaybackRate)) return '1.0x'
      return `${Number(this.currentPlaybackRate).toFixed(1)}x`
    },
    title() {
      const mediaItemTitle = this.playbackSession?.displayTitle || this.mediaMetadata?.title || 'Title'
      if (this.isTvPlatform) return mediaItemTitle
      if (this.currentChapterTitle) {
        if (this.showFullscreen) return this.currentChapterTitle
        return `${mediaItemTitle} | ${this.currentChapterTitle}`
      }
      return mediaItemTitle
    },
    authorName() {
      if (this.playbackSession) return this.playbackSession.displayAuthor
      return this.mediaMetadata?.authorName || 'Author'
    },
    narratorName() {
      const narrators = this.mediaMetadata?.narrators || this.mediaMetadata?.narratorName || this.playbackSession?.displayNarrator || []
      if (Array.isArray(narrators)) return narrators[0] || ''
      return narrators || ''
    },
    playerByline() {
      if (this.isTvPlatform && this.showFullscreen && this.narratorName) {
        return `by ${this.authorName} / Narrated by ${this.narratorName}`
      }
      if (this.isTvPlatform && !this.showFullscreen && this.currentChapterTitle) {
        return `${this.currentChapterTitle} / ${this.authorName}`
      }
      return this.authorName
    },
    chapters() {
      return this.playbackSession?.chapters || []
    },
    currentChapter() {
      if (!this.chapters.length) return null
      return this.chapters.find((ch) => Number(Number(ch.start).toFixed(2)) <= this.currentTime && Number(Number(ch.end).toFixed(2)) > this.currentTime)
    },
    nextChapter() {
      if (!this.chapters.length) return
      return this.chapters.find((c) => Number(Number(c.start).toFixed(2)) > this.currentTime)
    },
    currentChapterTitle() {
      return this.currentChapter?.title || ''
    },
    chapterCountLabel() {
      if (!this.chapters.length) return '0 / 0'
      const currentIndex = this.currentChapter ? this.chapters.findIndex((chapter) => chapter.id === this.currentChapter.id) : -1
      return `${Math.max(currentIndex + 1, 1)} / ${this.chapters.length}`
    },
    currentChapterDuration() {
      return this.currentChapter ? this.currentChapter.end - this.currentChapter.start : this.totalDuration
    },
    totalDurationPretty() {
      return this.$secondsToTimestamp(this.totalDuration)
    },
    currentTimePretty() {
      let currentTimeToUse = this.isDraggingCursor ? this.draggingCurrentTime : this.currentTime
      if (this.playerSettings.scaleElapsedTimeBySpeed) {
        currentTimeToUse = currentTimeToUse / this.currentPlaybackRate
      }
      return this.$secondsToTimestamp(currentTimeToUse)
    },
    timeRemaining() {
      let currentTimeToUse = this.isDraggingCursor ? this.draggingCurrentTime : this.currentTime
      if (this.playerSettings.useChapterTrack && this.currentChapter) {
        var currChapTime = currentTimeToUse - this.currentChapter.start
        return (this.currentChapterDuration - currChapTime) / this.currentPlaybackRate
      }
      return this.totalTimeRemaining
    },
    totalTimeRemaining() {
      let currentTimeToUse = this.isDraggingCursor ? this.draggingCurrentTime : this.currentTime
      return (this.totalDuration - currentTimeToUse) / this.currentPlaybackRate
    },
    totalTimeRemainingPretty() {
      if (this.totalTimeRemaining < 0) {
        return this.$secondsToTimestamp(this.totalTimeRemaining * -1)
      }
      return '-' + this.$secondsToTimestamp(this.totalTimeRemaining)
    },
    timeRemainingPretty() {
      if (this.timeRemaining < 0) {
        return this.$secondsToTimestamp(this.timeRemaining * -1)
      }
      return '-' + this.$secondsToTimestamp(this.timeRemaining)
    },
    sleepTimeRemainingPretty() {
      if (!this.sleepTimeRemaining) return '0s'
      var secondsRemaining = Math.round(this.sleepTimeRemaining)
      if (secondsRemaining > 91) {
        return Math.ceil(secondsRemaining / 60) + 'm'
      } else {
        return secondsRemaining + 's'
      }
    },
    screensaverTimeLabel() {
      return new Intl.DateTimeFormat('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      }).format(this.screensaverNow)
    },
    screensaverDateLabel() {
      return new Intl.DateTimeFormat('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric'
      }).format(this.screensaverNow)
    },
    screensaverNowPlayingLabel() {
      const chapterTitle = (this.currentChapterTitle || this.title).replace(/\s+-\s+/, ' — ')
      return `${chapterTitle} · ${this.currentTimePretty} / ${this.totalDurationPretty}`
    },
    socketConnected() {
      return this.$store.state.socketConnected
    },
    mediaId() {
      if (this.isPodcast || !this.playbackSession) return null
      if (this.playbackSession.libraryItemId) {
        return this.playbackSession.episodeId ? `${this.playbackSession.libraryItemId}-${this.playbackSession.episodeId}` : this.playbackSession.libraryItemId
      }
      const localLibraryItem = this.playbackSession.localLibraryItem
      if (!localLibraryItem) return null

      return this.playbackSession.localEpisodeId ? `${localLibraryItem.id}-${this.playbackSession.localEpisodeId}` : localLibraryItem.id
    }
  },
  methods: {
    showSyncsFailedDialog() {
      Dialog.alert({
        title: this.$strings.HeaderProgressSyncFailed,
        message: this.$strings.MessageProgressSyncFailed,
        cancelText: this.$strings.ButtonOk
      })
    },
    clickChaptersBtn() {
      if (!this.chapters.length) return
      this.showChapterModal = true
    },
    async coverImageLoaded(fullCoverUrl) {
      if (!fullCoverUrl) return
      const avg = await getAverageColorFromCoverUrl(this, fullCoverUrl)
      if (!avg) {
        this.coverRgb = 'rgb(55, 56, 56)'
        this.coverBgIsLight = false
      } else {
        this.coverRgb = avg.rgba
        this.coverBgIsLight = avg.isLight
      }
    },
    clickTitleAndAuthor() {
      if (!this.showFullscreen) return
      const llid = this.serverLibraryItemId || this.libraryItem?.id || this.localLibraryItem?.id
      if (llid) {
        this.$router.push(`/item/${llid}`)
        this.showFullscreen = false
      }
    },
    async selectChapter(chapter) {
      await this.$hapticsImpact()
      this.seek(chapter.start)
      this.showChapterModal = false
    },
    async castClick() {
      await this.$hapticsImpact()
      if (this.isLocalPlayMethod) {
        this.$eventBus.$emit('cast-local-item')
        return
      }
      AbsAudioPlayer.requestSession()
    },
    clickContainer() {
      this.expandToFullscreen()
    },
    expandToFullscreen() {
      this.showFullscreen = true
      this.closeScreensaver({ reset: false })
      if (this.titleMarquee) this.titleMarquee.reset()

      // Update track for total time bar if useChapterTrack is set
      this.$nextTick(() => {
        this.updateTrack()
        this.syncScreensaverTimer()
      })
    },
    collapseFullscreen() {
      this.closeScreensaver({ reset: false })
      this.showFullscreen = false
      if (this.titleMarquee) this.titleMarquee.reset()

      this.forceCloseDropdownMenu()
    },
    async jumpNextChapter() {
      await this.$hapticsImpact()
      if (this.showLoadingState) return
      if (!this.nextChapter) return
      this.seek(this.nextChapter.start)
    },
    async jumpChapterStart() {
      await this.$hapticsImpact()
      if (this.showLoadingState) return
      if (!this.currentChapter) {
        return this.restart()
      }

      // If 4 seconds or less into current chapter, then go to previous
      if (this.currentTime - this.currentChapter.start <= 4) {
        const currChapterIndex = this.chapters.findIndex((ch) => Number(ch.start) <= this.currentTime && Number(ch.end) >= this.currentTime)
        if (currChapterIndex > 0) {
          const prevChapter = this.chapters[currChapterIndex - 1]
          this.seek(prevChapter.start)
        }
      } else {
        this.seek(this.currentChapter.start)
      }
    },
    showSleepTimerModal() {
      this.$emit('showSleepTimer')
    },
    async setPlaybackSpeed(speed) {
      console.log(`[AudioPlayer] Set Playback Rate: ${speed}`)
      this.currentPlaybackRate = speed
      this.updateTimestamp()
      AbsAudioPlayer.setPlaybackSpeed({ value: speed })
    },
    restart() {
      this.seek(0)
    },
    async jumpBackwards() {
      await this.$hapticsImpact()
      if (this.showLoadingState) return
      AbsAudioPlayer.seekBackward({ value: this.jumpBackwardsTime })
    },
    async jumpForward() {
      await this.$hapticsImpact()
      if (this.showLoadingState) return
      AbsAudioPlayer.seekForward({ value: this.jumpForwardTime })
    },
    setStreamReady() {
      this.readyTrackWidth = this.trackWidth
      this.updateReadyTrack()
    },
    setChunksReady(chunks, numSegments) {
      let largestSeg = 0
      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i]
        if (typeof chunk === 'string') {
          const chunkRange = chunk.split('-').map((c) => Number(c))
          if (chunkRange.length < 2) continue
          if (chunkRange[1] > largestSeg) largestSeg = chunkRange[1]
        } else if (chunk > largestSeg) {
          largestSeg = chunk
        }
      }
      const percentageReady = largestSeg / numSegments
      const widthReady = Math.round(this.trackWidth * percentageReady)
      if (this.readyTrackWidth === widthReady) {
        return
      }
      this.readyTrackWidth = widthReady
      this.updateReadyTrack()
    },
    updateReadyTrack() {
      if (!this.$refs.readyTrack) return

      if (this.playerSettings.useChapterTrack) {
        if (this.$refs.totalReadyTrack) {
          this.$refs.totalReadyTrack.style.width = this.readyTrackWidth + 'px'
        }
        this.$refs.readyTrack.style.width = this.trackWidth + 'px'
      } else {
        this.$refs.readyTrack.style.width = this.readyTrackWidth + 'px'
      }
    },
    updateTimestamp() {
      const ts = this.$refs.currentTimestamp
      if (!ts) {
        console.error('No timestamp el')
        return
      }

      let currentTime = this.isDraggingCursor ? this.draggingCurrentTime : this.currentTime
      if (this.playerSettings.useChapterTrack && this.currentChapter) {
        currentTime = Math.max(0, currentTime - this.currentChapter.start)
      }
      if (this.playerSettings.scaleElapsedTimeBySpeed) {
        currentTime = currentTime / this.currentPlaybackRate
      }

      ts.innerText = this.$secondsToTimestamp(currentTime)
    },
    timeupdate() {
      if (!this.$refs.playedTrack) {
        console.error('Invalid no played track ref')
        return
      }
      this.$emit('updateTime', this.currentTime)

      if (this.seekLoading) {
        this.seekLoading = false
        if (this.$refs.playedTrack) {
          this.$refs.playedTrack.classList.remove('bg-yellow-300')
          this.$refs.playedTrack.classList.add('bg-gray-200')
        }
      }

      this.updateTimestamp()
      this.updateTrack()
    },
    updateTrack() {
      // Update progress track UI
      let currentTimeToUse = this.isDraggingCursor ? this.draggingCurrentTime : this.currentTime
      let percentDone = currentTimeToUse / this.totalDuration
      const totalPercentDone = percentDone
      let bufferedPercent = this.bufferedTime / this.totalDuration
      const totalBufferedPercent = bufferedPercent

      if (this.playerSettings.useChapterTrack && this.currentChapter) {
        const currChapTime = currentTimeToUse - this.currentChapter.start
        percentDone = currChapTime / this.currentChapterDuration
        bufferedPercent = Math.max(0, Math.min(1, (this.bufferedTime - this.currentChapter.start) / this.currentChapterDuration))
      }

      const ptWidth = Math.round(percentDone * this.trackWidth)
      if (this.$refs.playedTrack) {
        this.$refs.playedTrack.style.width = ptWidth + 'px'
      }
      if (this.$refs.bufferedTrack) {
        this.$refs.bufferedTrack.style.width = Math.round(bufferedPercent * this.trackWidth) + 'px'
      }

      if (this.$refs.trackCursor) {
        this.$refs.trackCursor.style.left = ptWidth - 14 + 'px'
      }

      if (this.playerSettings.useChapterTrack) {
        if (this.$refs.totalPlayedTrack) this.$refs.totalPlayedTrack.style.width = Math.round(totalPercentDone * this.trackWidth) + 'px'
        if (this.$refs.totalBufferedTrack) this.$refs.totalBufferedTrack.style.width = Math.round(totalBufferedPercent * this.trackWidth) + 'px'
      }
    },
    seek(time) {
      if (this.showLoadingState) return
      if (this.seekLoading) {
        console.error('Already seek loading', this.seekedTime)
        return
      }

      this.seekedTime = time
      this.seekLoading = true

      AbsAudioPlayer.seek({ value: Math.floor(time) })

      if (this.$refs.playedTrack) {
        const perc = time / this.totalDuration
        const ptWidth = Math.round(perc * this.trackWidth)
        this.$refs.playedTrack.style.width = ptWidth + 'px'

        this.$refs.playedTrack.classList.remove('bg-gray-200')
        this.$refs.playedTrack.classList.add('bg-yellow-300')
      }
    },
    async touchstartCursor(e) {
      if (!e || !e.touches || !this.$refs.track || !this.showFullscreen || this.playerSettings.lockUi) return

      await this.$hapticsImpact()
      this.isDraggingCursor = true
      this.draggingTouchStartX = e.touches[0].pageX
      this.draggingTouchStartTime = this.currentTime
      this.draggingCurrentTime = this.currentTime
      this.updateTrack()
    },
    async playPauseClick() {
      await this.$hapticsImpact()
      if (this.showLoadingState) return

      this.isPlaying = !!((await AbsAudioPlayer.playPause()) || {}).playing
      this.isEnded = false
    },
    setIsCheckingServerProgress(value) {
      this.isCheckingServerProgress = !!value
    },
    play() {
      AbsAudioPlayer.playPlayer()
      this.startPlayInterval()
      this.isPlaying = true
    },
    pause() {
      AbsAudioPlayer.pausePlayer()
      this.stopPlayInterval()
      this.isPlaying = false
    },
    startPlayInterval() {
      clearInterval(this.playInterval)
      this.playInterval = setInterval(async () => {
        var data = await AbsAudioPlayer.getCurrentTime()
        this.currentTime = Number(data.value.toFixed(2))
        this.bufferedTime = Number(data.bufferedTime.toFixed(2))
        this.timeupdate()
      }, 1000)
    },
    stopPlayInterval() {
      clearInterval(this.playInterval)
    },
    resetStream() {
      this.closePlayback()
    },
    touchstart(e) {
      if (!e.changedTouches || this.$store.state.globals.isModalOpen) return
      const touchPosY = e.changedTouches[0].pageY
      // when minimized only listen to touchstart on the player
      if (!this.showFullscreen && touchPosY < window.innerHeight - 120) return

      // for ios
      if (!this.showFullscreen && e.pageX < 20) {
        e.preventDefault()
        e.stopImmediatePropagation()
      }

      this.touchStartY = touchPosY
      this.touchStartTime = Date.now()
    },
    touchend(e) {
      if (!e.changedTouches) return
      const touchDuration = Date.now() - this.touchStartTime
      const touchEndY = e.changedTouches[0].pageY
      const touchDistanceY = touchEndY - this.touchStartY

      // reset touch start data
      this.touchStartTime = 0
      this.touchStartY = 0

      if (this.isDraggingCursor) {
        if (this.draggingCurrentTime !== this.currentTime) {
          this.seek(this.draggingCurrentTime)
        }
        this.isDraggingCursor = false
      } else {
        if (touchDuration > 1200) {
          // console.log('touch too long', touchDuration)
          return
        }
        if (this.showFullscreen) {
          // Touch start higher than touchend
          if (touchDistanceY > 100) {
            this.collapseFullscreen()
          }
        } else if (touchDistanceY < -100) {
          this.expandToFullscreen()
        }
      }
    },
    touchmove(e) {
      if (!this.isDraggingCursor || !e.touches) return

      const distanceMoved = e.touches[0].pageX - this.draggingTouchStartX
      let duration = this.totalDuration
      let minTime = 0
      let maxTime = duration
      if (this.playerSettings.useChapterTrack && this.currentChapter) {
        duration = this.currentChapterDuration
        minTime = this.currentChapter.start
        maxTime = minTime + duration
      }

      const timePerPixel = duration / this.trackWidth
      const newTime = this.draggingTouchStartTime + timePerPixel * distanceMoved
      this.draggingCurrentTime = Math.min(maxTime, Math.max(minTime, newTime))

      this.updateTimestamp()
      this.updateTrack()
    },
    async clickMenuAction(action) {
      await this.$hapticsImpact()
      this.showMoreMenuDialog = false
      this.$nextTick(() => {
        if (action === 'history') {
          this.$router.push(`/media/${this.mediaId}/history?title=${this.title}`)
          this.showFullscreen = false
        } else if (action === 'scale_elapsed_time') {
          this.playerSettings.scaleElapsedTimeBySpeed = !this.playerSettings.scaleElapsedTimeBySpeed
          this.updateTimestamp()
          this.savePlayerSettings()
        } else if (action === 'lock') {
          this.playerSettings.lockUi = !this.playerSettings.lockUi
          this.savePlayerSettings()
        } else if (action === 'chapter_track') {
          this.playerSettings.useChapterTrack = !this.playerSettings.useChapterTrack
          this.playerSettings.useTotalTrack = !this.playerSettings.useChapterTrack || this.playerSettings.useTotalTrack

          this.updateTimestamp()
          this.updateTrack()
          this.updateReadyTrack()
          this.updateUseChapterTrack()
          this.savePlayerSettings()
        } else if (action === 'total_track') {
          this.playerSettings.useTotalTrack = !this.playerSettings.useTotalTrack
          this.playerSettings.useChapterTrack = !this.playerSettings.useTotalTrack || this.playerSettings.useChapterTrack

          this.updateTimestamp()
          this.updateTrack()
          this.updateReadyTrack()
          this.updateUseChapterTrack()
          this.savePlayerSettings()
        } else if (action === 'close') {
          this.closePlayback()
        }
      })
    },
    updateUseChapterTrack() {
      // Chapter track in NowPlaying only supported on iOS for now
      if (this.$platform === 'ios') {
        AbsAudioPlayer.setChapterTrack({ enabled: this.playerSettings.useChapterTrack })
      }
    },
    forceCloseDropdownMenu() {
      if (this.$refs.dropdownMenu && this.$refs.dropdownMenu.closeMenu) {
        this.$refs.dropdownMenu.closeMenu()
      }
    },
    closePlayback() {
      this.endPlayback()
      AbsAudioPlayer.closePlayback()
    },
    endPlayback() {
      this.$store.commit('setPlaybackSession', null)
      this.showFullscreen = false
      this.isEnded = false
      this.isLoading = false
      this.playbackSession = null
    },
    async loadPlayerSettings() {
      const savedPlayerSettings = await this.$localStore.getPlayerSettings()
      if (!savedPlayerSettings) {
        // In 0.9.72-beta 'useChapterTrack', 'useTotalTrack' and 'playerLock' was replaced with 'playerSettings' JSON object
        // Check if this old key was set and if so migrate them over to 'playerSettings'
        const chapterTrackPref = await this.$localStore.getPreferenceByKey('useChapterTrack')
        if (chapterTrackPref) {
          this.playerSettings.useChapterTrack = chapterTrackPref === '1'
          const totalTrackPref = await this.$localStore.getPreferenceByKey('useTotalTrack')
          this.playerSettings.useTotalTrack = totalTrackPref === '1'
          const playerLockPref = await this.$localStore.getPreferenceByKey('playerLock')
          this.playerSettings.lockUi = playerLockPref === '1'
        }
        this.savePlayerSettings()
      } else {
        this.playerSettings.useChapterTrack = !!savedPlayerSettings.useChapterTrack
        this.playerSettings.useTotalTrack = !!savedPlayerSettings.useTotalTrack
        this.playerSettings.lockUi = !!savedPlayerSettings.lockUi
        this.playerSettings.scaleElapsedTimeBySpeed = !!savedPlayerSettings.scaleElapsedTimeBySpeed
      }
    },
    savePlayerSettings() {
      return this.$localStore.setPlayerSettings({ ...this.playerSettings })
    },
    //
    // Listeners from audio AbsAudioPlayer
    //
    onPlayingUpdate(data) {
      console.log('onPlayingUpdate', JSON.stringify(data))
      this.isPlaying = !!data.value
      this.$store.commit('setPlayerPlaying', this.isPlaying)
      if (this.isPlaying) {
        this.startPlayInterval()
      } else {
        this.stopPlayInterval()
      }
    },
    onMetadata(data) {
      console.log('onMetadata', JSON.stringify(data))
      this.totalDuration = Number(data.duration.toFixed(2))
      this.currentTime = Number(data.currentTime.toFixed(2))

      // Done loading
      if (data.playerState !== 'BUFFERING' && data.playerState !== 'IDLE') {
        this.isLoading = false
      }

      if (data.playerState === 'ENDED') {
        console.log('[AudioPlayer] Playback ended')
      }
      this.isEnded = data.playerState === 'ENDED'

      console.log('received metadata update', data)

      this.timeupdate()
    },
    // When a playback session is started the native android/ios will send the session
    onPlaybackSession(playbackSession) {
      console.log('onPlaybackSession received', JSON.stringify(playbackSession))
      this.playbackSession = playbackSession

      this.isEnded = false
      this.isLoading = true
      this.syncStatus = 0
      this.$store.commit('setPlaybackSession', this.playbackSession)

      // A fresh play action always opens the full player. The mini player is
      // only shown after the user collapses the fullscreen view to browse.
      this.expandToFullscreen()

      // Set track width
      this.$nextTick(() => {
        if (this.titleMarquee) this.titleMarquee.reset()
        this.titleMarquee = new WrappingMarquee(this.$refs.titlewrapper)
        this.titleMarquee.init(this.title)

        if (this.$refs.track) {
          this.trackWidth = this.$refs.track.clientWidth
        } else {
          console.error('Track not loaded', this.$refs)
        }
      })
    },
    onPlaybackClosed() {
      this.endPlayback()
    },
    onPlaybackFailed(data) {
      console.log('Received onPlaybackFailed evt')
      var errorMessage = data.value || 'Unknown Error'
      this.$toast.error(`Playback Failed: ${errorMessage}`)
      this.endPlayback()
    },
    onPlaybackSpeedChanged(data) {
      if (!data.value || isNaN(data.value)) return
      this.currentPlaybackRate = Number(data.value)
      this.updateTimestamp()
    },
    async init() {
      await this.loadPlayerSettings()

      AbsAudioPlayer.addListener('onPlaybackSession', this.onPlaybackSession)
      AbsAudioPlayer.addListener('onPlaybackClosed', this.onPlaybackClosed)
      AbsAudioPlayer.addListener('onPlaybackFailed', this.onPlaybackFailed)
      AbsAudioPlayer.addListener('onPlayingUpdate', this.onPlayingUpdate)
      AbsAudioPlayer.addListener('onMetadata', this.onMetadata)
      AbsAudioPlayer.addListener('onProgressSyncFailing', this.showProgressSyncIsFailing)
      AbsAudioPlayer.addListener('onProgressSyncSuccess', this.showProgressSyncSuccess)
      AbsAudioPlayer.addListener('onPlaybackSpeedChanged', this.onPlaybackSpeedChanged)
    },
    async screenOrientationChange() {
      if (this.isRefreshingUI) return
      this.isRefreshingUI = true
      const windowWidth = window.innerWidth
      this.refreshUI()

      // Window width does not always change right away. Wait up to 250ms for a change.
      // iPhone 10 on iOS 16 took between 100 - 200ms to update when going from portrait to landscape
      //   but landscape to portrait was immediate
      for (let i = 0; i < 5; i++) {
        await new Promise((resolve) => setTimeout(resolve, 50))
        if (window.innerWidth !== windowWidth) {
          this.refreshUI()
          break
        }
      }

      this.isRefreshingUI = false
    },
    refreshUI() {
      this.updateScreenSize()
      if (this.$refs.track) {
        this.trackWidth = this.$refs.track.clientWidth
        this.updateTrack()
        this.updateReadyTrack()
      }
    },
    updateScreenSize() {
      setTimeout(() => {
        if (this.titleMarquee) this.titleMarquee.init(this.title)
      }, 500)

      this.windowHeight = window.innerHeight
      this.windowWidth = window.innerWidth
      const coverHeight = this.fullscreenBookCoverWidth * this.bookCoverAspectRatio
      const coverImageWidthCollapsed = 46 / this.bookCoverAspectRatio
      const titleAuthorLeftOffsetCollapsed = 30 + coverImageWidthCollapsed
      const titleAuthorWidthCollapsed = this.windowWidth - 128 - titleAuthorLeftOffsetCollapsed - 10

      document.documentElement.style.setProperty('--cover-image-width', this.fullscreenBookCoverWidth + 'px')
      document.documentElement.style.setProperty('--cover-image-height', coverHeight + 'px')
      document.documentElement.style.setProperty('--cover-image-width-collapsed', coverImageWidthCollapsed + 'px')
      document.documentElement.style.setProperty('--cover-image-height-collapsed', 46 + 'px')
      document.documentElement.style.setProperty('--title-author-left-offset-collapsed', titleAuthorLeftOffsetCollapsed + 'px')
      document.documentElement.style.setProperty('--title-author-width-collapsed', titleAuthorWidthCollapsed + 'px')
    },
    minimizePlayerEvt() {
      this.collapseFullscreen()
    },
    showProgressSyncIsFailing() {
      this.syncStatus = this.$constants.SyncStatus.FAILED
    },
    showProgressSyncSuccess() {
      this.syncStatus = this.$constants.SyncStatus.SUCCESS
    },
    retryNetworkConnection() {
      this.$store.dispatch('setupNetworkListener')
      this.$eventBus.$emit('player-reconnect-request')
    },
    getScreensaverNow() {
      const fixedNow = window.__ABS_TV_SCREENSAVER_NOW_ISO
      return fixedNow ? new Date(fixedNow) : new Date()
    },
    clearScreensaverTimer() {
      if (this.screensaverTimer) {
        clearTimeout(this.screensaverTimer)
        this.screensaverTimer = null
      }
    },
    startScreensaverClock() {
      this.stopScreensaverClock()
      this.screensaverClockTimer = setInterval(() => {
        this.screensaverNow = this.getScreensaverNow()
      }, 60 * 1000)
    },
    stopScreensaverClock() {
      if (this.screensaverClockTimer) {
        clearInterval(this.screensaverClockTimer)
        this.screensaverClockTimer = null
      }
    },
    resetScreensaverTimer() {
      this.clearScreensaverTimer()
      if (!this.screensaverCanRun) return
      this.screensaverTimer = setTimeout(() => {
        this.openScreensaver()
      }, this.screensaverIdleMs)
    },
    syncScreensaverTimer() {
      if (!this.screensaverCanRun) {
        this.closeScreensaver({ reset: false })
        this.clearScreensaverTimer()
        return
      }
      this.resetScreensaverTimer()
    },
    openScreensaver() {
      if (!this.screensaverCanRun) return
      this.screensaverNow = this.getScreensaverNow()
      this.showScreensaver = true
      this.startScreensaverClock()
      this.forceCloseDropdownMenu()
    },
    closeScreensaver({ reset = true } = {}) {
      this.showScreensaver = false
      this.stopScreensaverClock()
      if (reset) this.resetScreensaverTimer()
    },
    handleScreensaverActivity(event) {
      if (!this.isTvPlatform) return

      if (this.showScreensaverState) {
        if (event?.preventDefault) event.preventDefault()
        if (event?.stopPropagation) event.stopPropagation()
        if (event?.stopImmediatePropagation) event.stopImmediatePropagation()
        this.closeScreensaver()
        return
      }

      this.resetScreensaverTimer()
    }
  },
  mounted() {
    this.updateScreenSize()
    if (screen.orientation) {
      // Not available on ios
      screen.orientation.addEventListener('change', this.screenOrientationChange)
    } else {
      document.addEventListener('orientationchange', this.screenOrientationChange)
    }
    window.addEventListener('resize', this.screenOrientationChange)

    this.$eventBus.$on('minimize-player', this.minimizePlayerEvt)
    document.body.addEventListener('touchstart', this.touchstart, { passive: false })
    document.body.addEventListener('touchend', this.touchend)
    document.body.addEventListener('touchmove', this.touchmove)
    document.addEventListener('keydown', this.handleScreensaverActivity, true)
    document.addEventListener('mousemove', this.handleScreensaverActivity, true)
    document.addEventListener('mousedown', this.handleScreensaverActivity, true)
    document.addEventListener('touchstart', this.handleScreensaverActivity, true)
    this.$nextTick(this.init)
  },
  beforeDestroy() {
    if (screen.orientation) {
      // Not available on ios
      screen.orientation.removeEventListener('change', this.screenOrientationChange)
    } else {
      document.removeEventListener('orientationchange', this.screenOrientationChange)
    }
    window.removeEventListener('resize', this.screenOrientationChange)

    if (this.playbackSession) {
      console.log('[AudioPlayer] Before destroy closing playback')
      this.closePlayback()
    }

    this.forceCloseDropdownMenu()
    this.$eventBus.$off('minimize-player', this.minimizePlayerEvt)
    document.body.removeEventListener('touchstart', this.touchstart)
    document.body.removeEventListener('touchend', this.touchend)
    document.body.removeEventListener('touchmove', this.touchmove)
    document.removeEventListener('keydown', this.handleScreensaverActivity, true)
    document.removeEventListener('mousemove', this.handleScreensaverActivity, true)
    document.removeEventListener('mousedown', this.handleScreensaverActivity, true)
    document.removeEventListener('touchstart', this.handleScreensaverActivity, true)
    this.clearScreensaverTimer()
    this.stopScreensaverClock()

    if (AbsAudioPlayer.removeAllListeners) {
      AbsAudioPlayer.removeAllListeners()
    }
    clearInterval(this.playInterval)
  }
}
</script>

<style>
:root {
  --cover-image-width: 0px;
  --cover-image-height: 0px;
  --cover-image-width-collapsed: 46px;
  --cover-image-height-collapsed: 46px;
  --title-author-left-offset-collapsed: 80px;
  --title-author-width-collapsed: 40%;
}

#streamContainer {
  position: fixed !important;
  inset: 0;
  width: 100vw;
  height: 100vh;
  min-height: 100vh;
  max-height: none;
  margin-top: 0;
  overflow: visible;
}

html[data-platform='webos'] #streamContainer.fullscreen,
html[data-platform='tizen'] #streamContainer.fullscreen {
  z-index: 90 !important;
}

.playerContainer {
  height: 120px;
}
.fullscreen .playerContainer {
  height: 200px;
}
#playerContent {
  box-shadow: 0px -8px 8px #11111155;
}
.fullscreen #playerContent {
  box-shadow: none;
}

#playerTrack {
  transition: all 0.15s cubic-bezier(0.39, 0.575, 0.565, 1);
  transition-property: margin;
  bottom: 35px;
}
.fullscreen #playerTrack {
  bottom: unset;
}

.cover-wrapper {
  bottom: 68px;
  left: 24px;
  height: var(--cover-image-height-collapsed);
  width: var(--cover-image-width-collapsed);
  transition: all 0.25s cubic-bezier(0.39, 0.575, 0.565, 1);
  transition-property: left, bottom, width, height;
  transform-origin: left bottom;
  border-radius: 3px;
  overflow: hidden;
}

.total-track {
  bottom: 215px;
  left: 0;
  right: 0;
}

.title-author-texts {
  transition: all 0.15s cubic-bezier(0.39, 0.575, 0.565, 1);
  transition-property: left, bottom, width, height;
  transform-origin: left bottom;

  width: var(--title-author-width-collapsed);
  bottom: 76px;
  left: var(--title-author-left-offset-collapsed);
  text-align: left;
}
.title-author-texts .title-text {
  transition: all 0.15s cubic-bezier(0.39, 0.575, 0.565, 1);
  transition-property: font-size;
  font-size: 0.85rem;
  line-height: 1.5;
}
.title-author-texts .author-text {
  transition: all 0.15s cubic-bezier(0.39, 0.575, 0.565, 1);
  transition-property: font-size;
  font-size: 0.75rem;
  line-height: 1.2;
}

.fullscreen .title-author-texts {
  bottom: calc(50% - var(--cover-image-height) / 2 + 50px);
  width: 80%;
  left: 10%;
  text-align: center;
  padding-bottom: calc(((260px - var(--cover-image-height)) / 260) * 40);
  pointer-events: auto;
}
.fullscreen .title-author-texts .title-text {
  font-size: 1.1rem;
  font-size: clamp(0.8rem, calc(var(--cover-image-height) / 260 * 20), 1.3rem);
}
.fullscreen .title-author-texts .author-text {
  font-size: 0.8rem;
  font-size: clamp(0.6rem, calc(var(--cover-image-height) / 260 * 16), 1rem);
}

#playerControls {
  transition: all 0.15s cubic-bezier(0.39, 0.575, 0.565, 1);
  transition-property: width, bottom;
  width: 128px;
  padding-right: 24px;
  bottom: 70px;
}
#playerControls .jump-icon {
  transition: all 0.15s cubic-bezier(0.39, 0.575, 0.565, 1);
  transition-property: font-size;

  margin: 0px 0px;
  font-size: 1.6rem;
}
#playerControls .jump-label {
  margin-top: 2px;
}
#playerControls .play-btn {
  transition: all 0.15s cubic-bezier(0.39, 0.575, 0.565, 1);
  transition-property: padding, margin, height, width, min-width, min-height;

  height: 40px;
  width: 40px;
  min-width: 40px;
  min-height: 40px;
  margin: 0px 7px;
}
#playerControls .play-btn .material-symbols {
  transition: all 0.15s cubic-bezier(0.39, 0.575, 0.565, 1);
  transition-property: font-size;

  font-size: 1.5rem;
}

.fullscreen .cover-wrapper {
  margin: 0 auto;
  height: var(--cover-image-height);
  width: var(--cover-image-width);
  left: calc(50% - (calc(var(--cover-image-width)) / 2));
  bottom: calc(50% + 120px - (calc(var(--cover-image-height)) / 2));
  border-radius: 16px;
  overflow: hidden;
}

.fullscreen #playerControls {
  width: 100%;
  padding-left: 24px;
  padding-right: 24px;
  bottom: 78px;
  left: 0;
}
.fullscreen #playerControls .jump-icon {
  font-size: 2.4rem;
}
.fullscreen #playerControls .next-icon {
  font-size: 2rem;
}
.fullscreen #playerControls .play-btn {
  height: 65px;
  width: 65px;
  min-width: 65px;
  min-height: 65px;
}
.fullscreen #playerControls .play-btn .material-symbols {
  font-size: 2.1rem;
}

/* Chrome 38 fallback: inline style var() is ignored so the class provides the gradient */
.audio-player-gradient {
  background: linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, rgba(38, 38, 38, 1) 80%);
}
.audio-player-gradient-minimized {
  background: linear-gradient(145deg, rgba(38, 38, 38, 0.5) 0%, rgba(38, 38, 38, 0.9) 20%, rgb(38, 38, 38) 60%);
}

.tv-player-topbar,
.tv-player-action-grid {
  display: none;
}

/* TV (webOS/Tizen) player contract from Bigbookshelf Figma frames 42:1999 and
   46:3582. The selectors are intentionally platform-scoped so mobile/web keep
   the legacy layout while TV shells receive fixed 1920x1080 geometry. */
html[data-platform='webos'] .fullscreen .audio-player-surface,
html[data-platform='tizen'] .fullscreen .audio-player-surface {
  background:
    radial-gradient(circle at 20% 28%, rgba(240, 160, 48, 0.22) 0 140px, transparent 280px),
    radial-gradient(circle at 72% 24%, rgba(240, 160, 48, 0.18) 0 170px, transparent 330px),
    linear-gradient(135deg, rgb(26, 46, 74) 0%, rgb(34, 60, 96) 50%, rgb(10, 18, 29) 100%) !important;
  overflow: hidden;
}

html[data-platform='webos'] .fullscreen .audio-player-gradient,
html[data-platform='tizen'] .fullscreen .audio-player-gradient {
  background:
    linear-gradient(180deg, rgba(0, 0, 0, 0.7) 0, rgba(0, 0, 0, 0) 200px),
    linear-gradient(180deg, rgba(0, 0, 0, 0) 0, rgba(0, 0, 0, 0.85) 100%) !important;
}

html[data-platform='webos'] .fullscreen .legacy-player-collapse,
html[data-platform='webos'] .fullscreen .legacy-player-cast,
html[data-platform='webos'] .fullscreen .legacy-player-more,
html[data-platform='webos'] .fullscreen .legacy-player-mode,
html[data-platform='tizen'] .fullscreen .legacy-player-collapse,
html[data-platform='tizen'] .fullscreen .legacy-player-cast,
html[data-platform='tizen'] .fullscreen .legacy-player-more,
html[data-platform='tizen'] .fullscreen .legacy-player-mode {
  display: none !important;
}

html[data-platform='webos'] .fullscreen .tv-player-topbar,
html[data-platform='tizen'] .fullscreen .tv-player-topbar {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 40;
  display: block;
  width: 1920px;
  height: 80px;
  padding: 0;
  background-color: rgba(0, 0, 0, 0.3);
}

html[data-platform='webos'] .fullscreen .tv-player-topbar-minimize,
html[data-platform='webos'] .fullscreen .tv-player-topbar-more,
html[data-platform='tizen'] .fullscreen .tv-player-topbar-minimize,
html[data-platform='tizen'] .fullscreen .tv-player-topbar-more {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 56px;
  min-height: 50px;
  border: 0;
  border-radius: 22px;
  outline: none;
}

html[data-platform='webos'] .fullscreen .tv-player-topbar-minimize,
html[data-platform='tizen'] .fullscreen .tv-player-topbar-minimize {
  position: absolute;
  top: 15px;
  left: 40px;
  gap: 8px;
  width: 128px;
  height: 50px;
  padding: 0;
  background-color: rgb(26, 214, 145);
  color: rgb(35, 35, 35);
  font-size: 13px;
  font-weight: 700;
}

html[data-platform='webos'] .fullscreen .tv-player-topbar-minimize .material-symbols,
html[data-platform='tizen'] .fullscreen .tv-player-topbar-minimize .material-symbols {
  font-size: 22px;
}

html[data-platform='webos'] .fullscreen .tv-player-topbar-more,
html[data-platform='tizen'] .fullscreen .tv-player-topbar-more {
  position: absolute;
  top: 14px;
  right: 40px;
  width: 56px;
  height: 53px;
  background-color: rgba(255, 255, 255, 0.1);
  color: rgb(230, 237, 243);
}

html[data-platform='webos'] .fullscreen .tv-player-topbar-more .material-symbols,
html[data-platform='tizen'] .fullscreen .tv-player-topbar-more .material-symbols {
  font-size: 24px;
}

html[data-platform='webos'] .fullscreen .tv-player-topbar button:focus,
html[data-platform='webos'] .fullscreen .tv-player-topbar button.webos-focused,
html[data-platform='tizen'] .fullscreen .tv-player-topbar button:focus,
html[data-platform='tizen'] .fullscreen .tv-player-topbar button.webos-focused {
  box-shadow: 0 0 0 3px rgba(26, 214, 145, 0.65);
}

html[data-platform='webos'] .fullscreen .tv-player-screensaver,
html[data-platform='tizen'] .fullscreen .tv-player-screensaver {
  position: absolute;
  inset: 0;
  z-index: 70;
  width: 1920px;
  height: 1080px;
  overflow: hidden;
  background:
    radial-gradient(ellipse 210px 312px at 1508px 834px, rgba(240, 161, 48, 0.26) 0%, rgba(240, 161, 48, 0.08) 48%, transparent 72%),
    radial-gradient(ellipse 417px 231px at 1718px 436px, rgba(240, 161, 48, 0.22) 0%, rgba(240, 161, 48, 0.08) 46%, transparent 72%),
    radial-gradient(ellipse 403px 441px at 480px 475px, rgba(240, 161, 48, 0.24) 0%, rgba(240, 161, 48, 0.08) 48%, transparent 72%),
    radial-gradient(ellipse 264px 361px at 1757px 760px, rgba(240, 161, 48, 0.2) 0%, rgba(240, 161, 48, 0.07) 48%, transparent 72%),
    radial-gradient(ellipse 346px 408px at 1042px 481px, rgba(240, 161, 48, 0.18) 0%, rgba(240, 161, 48, 0.06) 50%, transparent 74%),
    linear-gradient(180deg, rgba(0, 0, 0, 0.78) 0%, rgba(0, 0, 0, 0.96) 100%);
  color: #ffffff;
  font-family: var(--font-sans);
  pointer-events: auto;
}

html[data-platform='webos'] .fullscreen .tv-screensaver-time,
html[data-platform='tizen'] .fullscreen .tv-screensaver-time {
  position: absolute;
  top: 60px;
  left: 0;
  width: 1920px;
  height: 112px;
  margin: 0;
  font-size: 96px;
  font-weight: 700;
  line-height: 112px;
  letter-spacing: 0;
  text-align: center;
}

html[data-platform='webos'] .fullscreen .tv-screensaver-date,
html[data-platform='tizen'] .fullscreen .tv-screensaver-date {
  position: absolute;
  top: 170px;
  left: 0;
  width: 1920px;
  height: 28px;
  margin: 0;
  color: rgba(255, 255, 255, 0.74);
  font-size: 24px;
  font-weight: 400;
  line-height: 28px;
  letter-spacing: 0;
  text-align: center;
}

html[data-platform='webos'] .fullscreen .tv-screensaver-cover,
html[data-platform='tizen'] .fullscreen .tv-screensaver-cover {
  position: absolute;
  top: 260px;
  left: 780px;
  width: 360px;
  height: 360px;
  overflow: hidden;
  border-radius: 8px;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0) 48%),
    linear-gradient(135deg, rgb(79, 82, 84) 0%, rgb(43, 46, 49) 100%);
  box-shadow: 0 28px 72px rgba(0, 0, 0, 0.58);
}

html[data-platform='webos'] .fullscreen .tv-screensaver-cover-icon,
html[data-platform='tizen'] .fullscreen .tv-screensaver-cover-icon {
  position: absolute;
  z-index: 1;
  top: 120px;
  left: 120px;
  width: 120px;
  height: 144px;
  color: rgba(255, 255, 255, 0.82);
  font-size: 120px;
  line-height: 144px;
}

html[data-platform='webos'] .fullscreen .tv-screensaver-cover-image,
html[data-platform='tizen'] .fullscreen .tv-screensaver-cover-image {
  position: absolute;
  inset: 0;
  z-index: 1;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

html[data-platform='webos'] .fullscreen .tv-screensaver-cover-footer,
html[data-platform='tizen'] .fullscreen .tv-screensaver-cover-footer {
  position: absolute;
  z-index: 2;
  bottom: 0;
  left: 0;
  width: 360px;
  height: 60px;
  background: rgba(0, 0, 0, 0.56);
}

html[data-platform='webos'] .fullscreen .tv-screensaver-cover-title,
html[data-platform='tizen'] .fullscreen .tv-screensaver-cover-title {
  position: absolute;
  top: 12px;
  left: 12px;
  width: 336px;
  height: 22px;
  margin: 0;
  overflow: hidden;
  color: #ffffff;
  font-size: 18px;
  font-weight: 700;
  line-height: 22px;
  text-overflow: ellipsis;
  text-transform: uppercase;
  white-space: nowrap;
}

html[data-platform='webos'] .fullscreen .tv-screensaver-cover-author,
html[data-platform='tizen'] .fullscreen .tv-screensaver-cover-author {
  position: absolute;
  top: 36px;
  left: 12px;
  width: 336px;
  height: 14px;
  margin: 0;
  overflow: hidden;
  color: rgba(255, 255, 255, 0.74);
  font-size: 12px;
  font-weight: 400;
  line-height: 14px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

html[data-platform='webos'] .fullscreen .tv-screensaver-title,
html[data-platform='tizen'] .fullscreen .tv-screensaver-title {
  position: absolute;
  top: 660px;
  left: 680px;
  width: 560px;
  height: 56px;
  margin: 0;
  overflow: hidden;
  color: #ffffff;
  font-size: 48px;
  font-weight: 700;
  line-height: 56px;
  letter-spacing: 0;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

html[data-platform='webos'] .fullscreen .tv-screensaver-byline,
html[data-platform='tizen'] .fullscreen .tv-screensaver-byline {
  position: absolute;
  top: 728px;
  left: 680px;
  width: 560px;
  height: 28px;
  margin: 0;
  overflow: hidden;
  color: rgba(255, 255, 255, 0.74);
  font-size: 24px;
  font-weight: 400;
  line-height: 28px;
  letter-spacing: 0;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

html[data-platform='webos'] .fullscreen .tv-screensaver-eyebrow,
html[data-platform='tizen'] .fullscreen .tv-screensaver-eyebrow {
  position: absolute;
  top: 800px;
  left: 0;
  width: 1920px;
  height: 16px;
  margin: 0;
  color: rgb(26, 214, 145);
  font-size: 13px;
  font-weight: 700;
  line-height: 16px;
  letter-spacing: 1.8px;
  text-align: center;
}

html[data-platform='webos'] .fullscreen .tv-screensaver-now-playing,
html[data-platform='tizen'] .fullscreen .tv-screensaver-now-playing {
  position: absolute;
  top: 826px;
  left: 0;
  width: 1920px;
  height: 24px;
  margin: 0;
  overflow: hidden;
  color: #ffffff;
  font-size: 20px;
  font-weight: 400;
  line-height: 24px;
  letter-spacing: 0;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

html[data-platform='webos'] .fullscreen .tv-screensaver-dismiss,
html[data-platform='tizen'] .fullscreen .tv-screensaver-dismiss {
  position: absolute;
  top: 980px;
  left: 0;
  width: 1920px;
  height: 18px;
  margin: 0;
  color: rgba(255, 255, 255, 0.56);
  font-size: 15px;
  font-weight: 400;
  line-height: 18px;
  letter-spacing: 0;
  text-align: center;
}

html[data-platform='webos'] .fullscreen .tv-player-network-lost,
html[data-platform='tizen'] .fullscreen .tv-player-network-lost {
  position: absolute;
  top: 250px;
  left: 360px;
  z-index: 35;
  width: 1200px;
  height: 320px;
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.9);
  color: rgb(230, 237, 243);
  font-family: var(--font-sans);
  text-align: center;
  pointer-events: auto;
}

html[data-platform='webos'] .fullscreen .tv-player-network-lost-icon,
html[data-platform='tizen'] .fullscreen .tv-player-network-lost-icon {
  position: absolute;
  top: 35px;
  left: 560px;
  width: 80px;
  height: 96px;
  color: rgb(160, 166, 172);
  font-size: 80px;
  line-height: 96px;
}

html[data-platform='webos'] .fullscreen .tv-player-network-lost h1,
html[data-platform='tizen'] .fullscreen .tv-player-network-lost h1 {
  position: absolute;
  top: 147px;
  left: 490px;
  width: 221px;
  height: 40px;
  margin: 0;
  color: #ffffff;
  font-size: 32px;
  font-weight: 700;
  line-height: 40px;
  letter-spacing: 0;
}

html[data-platform='webos'] .fullscreen .tv-player-network-lost p,
html[data-platform='tizen'] .fullscreen .tv-player-network-lost p {
  position: absolute;
  top: 203px;
  left: 355px;
  width: 490px;
  height: 20px;
  margin: 0;
  color: rgb(160, 166, 172);
  font-size: 16px;
  font-weight: 400;
  line-height: 20px;
  letter-spacing: 0;
  white-space: nowrap;
}

html[data-platform='webos'] .fullscreen .tv-player-network-reconnect,
html[data-platform='tizen'] .fullscreen .tv-player-network-reconnect {
  position: absolute;
  top: 239px;
  left: 521px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 158px;
  height: 46px;
  border: 0;
  border-radius: 8px;
  background: rgb(26, 214, 145);
  color: rgb(35, 35, 35);
  font-size: 13px;
  font-weight: 700;
  line-height: 18px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  outline: none;
}

html[data-platform='webos'] .fullscreen .tv-player-network-reconnect .material-symbols,
html[data-platform='tizen'] .fullscreen .tv-player-network-reconnect .material-symbols {
  width: 18px;
  height: 22px;
  font-size: 18px;
  line-height: 22px;
}

html[data-platform='webos'] .fullscreen .tv-player-network-reconnect:focus,
html[data-platform='webos'] .fullscreen .tv-player-network-reconnect.webos-focused,
html[data-platform='tizen'] .fullscreen .tv-player-network-reconnect:focus,
html[data-platform='tizen'] .fullscreen .tv-player-network-reconnect.webos-focused {
  transform: none !important;
  box-shadow: 0 0 0 3px rgba(26, 214, 145, 0.65), 0 0 16px rgba(26, 214, 145, 0.35);
}

html[data-platform='webos'] .fullscreen .tv-player-stream-meta,
html[data-platform='tizen'] .fullscreen .tv-player-stream-meta {
  position: absolute;
  top: 20px;
  left: 925px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  width: 140px;
  color: rgb(160, 166, 172);
  text-align: left;
}

html[data-platform='webos'] .fullscreen .tv-player-stream-meta span:first-child,
html[data-platform='tizen'] .fullscreen .tv-player-stream-meta span:first-child {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
}

html[data-platform='webos'] .fullscreen .tv-player-stream-meta span:last-child,
html[data-platform='tizen'] .fullscreen .tv-player-stream-meta span:last-child {
  font-size: 12px;
}

html[data-platform='webos'] .fullscreen .cover-wrapper,
html[data-platform='tizen'] .fullscreen .cover-wrapper {
  top: 180px;
  bottom: auto;
  left: 750px;
  width: 420px !important;
  height: 420px !important;
  border-radius: 8px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.7);
}

html[data-platform='webos'] .fullscreen .cover-wrapper > div,
html[data-platform='webos'] .fullscreen .cover-wrapper .relative.rounded-sm,
html[data-platform='tizen'] .fullscreen .cover-wrapper > div,
html[data-platform='tizen'] .fullscreen .cover-wrapper .relative.rounded-sm {
  width: 420px !important;
  min-width: 420px !important;
  max-width: 420px !important;
  height: 420px !important;
}

html[data-platform='webos'] .fullscreen .title-author-texts,
html[data-platform='tizen'] .fullscreen .title-author-texts {
  top: 628px;
  bottom: auto;
  left: 660px;
  width: 600px;
  height: 78px;
  padding: 0;
  overflow: visible;
  text-align: center;
}

html[data-platform='webos'] .fullscreen .title-author-texts .title-text,
html[data-platform='tizen'] .fullscreen .title-author-texts .title-text {
  font-size: 36px;
  font-weight: 700;
  line-height: 48px;
  color: rgb(230, 237, 243);
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.6);
}

html[data-platform='webos'] .fullscreen .title-author-texts .author-text,
html[data-platform='tizen'] .fullscreen .title-author-texts .author-text {
  font-size: 17px;
  line-height: 22px;
  color: rgba(255, 255, 255, 0.7);
}

html[data-platform='webos'] .fullscreen #playerContent,
html[data-platform='tizen'] .fullscreen #playerContent {
  top: 0;
  bottom: auto;
  height: 1080px;
  padding: 0 !important;
  background: transparent !important;
  box-shadow: none;
  pointer-events: none;
}

html[data-platform='webos'] .fullscreen .player-action-bar,
html[data-platform='tizen'] .fullscreen .player-action-bar {
  top: 724px;
  right: auto;
  bottom: auto;
  left: 660px;
  width: 600px;
  height: 100px;
  max-width: 600px !important;
  margin: 0 !important;
  padding: 0 !important;
}

html[data-platform='webos'] .fullscreen .legacy-player-action-row,
html[data-platform='tizen'] .fullscreen .legacy-player-action-row {
  display: none !important;
}

html[data-platform='webos'] .fullscreen .tv-player-action-grid,
html[data-platform='tizen'] .fullscreen .tv-player-action-grid {
  display: grid;
  grid-template-columns: repeat(4, 120px);
  align-items: stretch;
  justify-content: space-between;
  width: 600px;
  height: 100px;
}

html[data-platform='webos'] .fullscreen .tv-player-action-card,
html[data-platform='tizen'] .fullscreen .tv-player-action-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  width: 120px;
  height: 90px;
  padding: 12px;
  border: 0;
  border-radius: 8px;
  background-color: transparent;
  color: rgb(230, 237, 243);
  outline: none;
}

html[data-platform='webos'] .fullscreen .tv-player-action-card:focus,
html[data-platform='webos'] .fullscreen .tv-player-action-card.webos-focused,
html[data-platform='tizen'] .fullscreen .tv-player-action-card:focus,
html[data-platform='tizen'] .fullscreen .tv-player-action-card.webos-focused {
  border: 2px solid rgb(26, 214, 145);
  background-color: rgba(255, 255, 255, 0.15);
}

html[data-platform='webos'] .fullscreen .tv-player-action-card:disabled,
html[data-platform='tizen'] .fullscreen .tv-player-action-card:disabled {
  opacity: 0.35;
}

html[data-platform='webos'] .fullscreen .tv-player-action-icon,
html[data-platform='tizen'] .fullscreen .tv-player-action-icon {
  color: rgb(26, 214, 145);
  font-size: 26px;
  line-height: 28px;
}

html[data-platform='webos'] .fullscreen .tv-player-action-value,
html[data-platform='tizen'] .fullscreen .tv-player-action-value {
  margin-top: 4px;
  font-size: 14px;
  font-weight: 700;
  line-height: 18px;
}

html[data-platform='webos'] .fullscreen .tv-player-action-label,
html[data-platform='tizen'] .fullscreen .tv-player-action-label {
  margin-top: 4px;
  color: rgba(255, 255, 255, 0.6);
  font-size: 11px;
  line-height: 14px;
}

html[data-platform='webos'] .fullscreen #playerControls,
html[data-platform='tizen'] .fullscreen #playerControls {
  top: 920px;
  right: auto;
  bottom: auto;
  left: 660px;
  width: 600px;
  max-width: 600px !important;
  height: 104px;
  padding: 0 !important;
  pointer-events: auto;
}

html[data-platform='webos'] .fullscreen #playerControls > .flex,
html[data-platform='tizen'] .fullscreen #playerControls > .flex {
  height: 104px;
  justify-content: space-between !important;
}

html[data-platform='webos'] .fullscreen #playerControls .play-btn,
html[data-platform='tizen'] .fullscreen #playerControls .play-btn {
  width: 104px;
  min-width: 104px;
  height: 104px;
  min-height: 104px;
  margin: 0;
  border: 3px solid rgb(26, 214, 145);
  border-radius: 40px;
  background: transparent !important;
  color: rgb(26, 214, 145) !important;
  box-shadow: none;
}

html[data-platform='webos'] .fullscreen #playerControls .play-btn > div,
html[data-platform='tizen'] .fullscreen #playerControls .play-btn > div {
  display: none;
}

html[data-platform='webos'] .fullscreen #playerControls .play-btn .material-symbols,
html[data-platform='tizen'] .fullscreen #playerControls .play-btn .material-symbols {
  color: rgb(26, 214, 145) !important;
  font-size: 72px;
}

html[data-platform='webos'] .fullscreen #playerControls .jump-icon,
html[data-platform='tizen'] .fullscreen #playerControls .jump-icon {
  width: 72px;
  height: 72px;
  justify-content: center;
  color: #ffffff;
  font-size: 22px;
}

html[data-platform='webos'] .fullscreen #playerControls .jump-icon .material-symbols,
html[data-platform='tizen'] .fullscreen #playerControls .jump-icon .material-symbols {
  font-size: 30px;
}

html[data-platform='webos'] .fullscreen #playerControls .jump-label,
html[data-platform='tizen'] .fullscreen #playerControls .jump-label {
  margin-top: 0;
  font-size: 22px !important;
  line-height: 24px;
}

html[data-platform='webos'] .fullscreen #playerControls .next-icon,
html[data-platform='tizen'] .fullscreen #playerControls .next-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 72px;
  height: 72px;
  color: #ffffff;
  font-size: 36px;
}

html[data-platform='webos'] .fullscreen #playerControls .webos-focused,
html[data-platform='webos'] .fullscreen #playerControls [data-focusable]:focus,
html[data-platform='tizen'] .fullscreen #playerControls .webos-focused,
html[data-platform='tizen'] .fullscreen #playerControls [data-focusable]:focus {
  transform: none !important;
  outline: 3px solid rgba(26, 214, 145, 0.65);
  outline-offset: 4px;
}

html[data-platform='webos'] .fullscreen #playerTrack,
html[data-platform='tizen'] .fullscreen #playerTrack {
  top: 840px;
  right: auto;
  bottom: auto;
  left: 180px;
  width: 1560px;
  max-width: 1560px;
  height: 56px;
  padding: 0 !important;
  pointer-events: auto;
}

html[data-platform='webos'] .fullscreen #playerTrack > .flex,
html[data-platform='tizen'] .fullscreen #playerTrack > .flex {
  position: absolute;
  top: 24px;
  left: 0;
  width: 100%;
}

html[data-platform='webos'] .fullscreen #playerTrack > .relative,
html[data-platform='tizen'] .fullscreen #playerTrack > .relative {
  position: absolute;
  top: 0;
  left: 0;
  width: 1560px;
  height: 8px !important;
  background-color: rgba(255, 255, 255, 0.2) !important;
}

html[data-platform='webos'] .fullscreen #playerTrack p,
html[data-platform='tizen'] .fullscreen #playerTrack p {
  color: rgb(230, 237, 243);
  font-size: 18px !important;
  font-weight: 700;
}

html[data-platform='webos'] .fullscreen #playerTrack p:last-child,
html[data-platform='tizen'] .fullscreen #playerTrack p:last-child {
  color: rgba(255, 255, 255, 0.7);
}

html[data-platform='webos'] .fullscreen #playerTrack .bg-track-cursor,
html[data-platform='tizen'] .fullscreen #playerTrack .bg-track-cursor {
  background-color: rgb(26, 214, 145) !important;
}

html[data-platform='webos'] .fullscreen #playerTrack .bg-track,
html[data-platform='tizen'] .fullscreen #playerTrack .bg-track {
  background-color: rgba(255, 255, 255, 0.35) !important;
}

html[data-platform='webos'] .fullscreen #playerTrack .bg-track-buffered,
html[data-platform='tizen'] .fullscreen #playerTrack .bg-track-buffered {
  background-color: rgba(255, 255, 255, 0.12) !important;
}

html[data-platform='webos'] .fullscreen #playerTrack [ref='trackCursor'],
html[data-platform='tizen'] .fullscreen #playerTrack [ref='trackCursor'] {
  width: 24px !important;
  height: 24px !important;
}

html[data-platform='webos'] #streamContainer .cover-wrapper,
html[data-platform='webos'] #streamContainer .title-author-texts,
html[data-platform='webos'] #streamContainer #playerTrack,
html[data-platform='webos'] #streamContainer #playerContent,
html[data-platform='webos'] #streamContainer #playerControls,
html[data-platform='webos'] #streamContainer #playerControls > .flex,
html[data-platform='webos'] #streamContainer #playerControls .jump-icon,
html[data-platform='webos'] #streamContainer #playerControls .next-icon,
html[data-platform='webos'] #streamContainer #playerControls .play-btn,
html[data-platform='webos'] #streamContainer #playerControls .play-btn .material-symbols,
html[data-platform='tizen'] #streamContainer .cover-wrapper,
html[data-platform='tizen'] #streamContainer .title-author-texts,
html[data-platform='tizen'] #streamContainer #playerTrack,
html[data-platform='tizen'] #streamContainer #playerContent,
html[data-platform='tizen'] #streamContainer #playerControls,
html[data-platform='tizen'] #streamContainer #playerControls > .flex,
html[data-platform='tizen'] #streamContainer #playerControls .jump-icon,
html[data-platform='tizen'] #streamContainer #playerControls .next-icon,
html[data-platform='tizen'] #streamContainer #playerControls .play-btn,
html[data-platform='tizen'] #streamContainer #playerControls .play-btn .material-symbols {
  transition: none !important;
}

html[data-platform='webos'] #streamContainer:not(.fullscreen) #playerContent,
html[data-platform='tizen'] #streamContainer:not(.fullscreen) #playerContent {
  position: fixed !important;
  top: auto !important;
  right: 0 !important;
  bottom: 0 !important;
  left: 0 !important;
  width: 100vw !important;
  height: 120px !important;
  min-height: 120px !important;
  max-height: 120px !important;
  padding: 0 !important;
  background: rgb(56, 56, 56) !important;
  box-shadow: none;
  transform: none !important;
}

html[data-platform='webos'] #streamContainer:not(.fullscreen) .audio-player-gradient-minimized,
html[data-platform='tizen'] #streamContainer:not(.fullscreen) .audio-player-gradient-minimized {
  display: none;
}

html[data-platform='webos'] #streamContainer:not(.fullscreen) .cover-wrapper,
html[data-platform='tizen'] #streamContainer:not(.fullscreen) .cover-wrapper {
  right: auto;
  bottom: 20px;
  left: 24px;
  width: 80px !important;
  height: 80px !important;
  border-radius: 4px;
}

html[data-platform='webos'] #streamContainer:not(.fullscreen) .cover-wrapper > div,
html[data-platform='webos'] #streamContainer:not(.fullscreen) .cover-wrapper .relative.rounded-sm,
html[data-platform='tizen'] #streamContainer:not(.fullscreen) .cover-wrapper > div,
html[data-platform='tizen'] #streamContainer:not(.fullscreen) .cover-wrapper .relative.rounded-sm {
  width: 80px !important;
  min-width: 80px !important;
  max-width: 80px !important;
  height: 80px !important;
}

html[data-platform='webos'] #streamContainer:not(.fullscreen) .title-author-texts,
html[data-platform='tizen'] #streamContainer:not(.fullscreen) .title-author-texts {
  bottom: 37px;
  left: 124px;
  width: 178px;
  height: 46px;
  overflow: hidden;
  text-align: left;
}

html[data-platform='webos'] #streamContainer:not(.fullscreen) .title-author-texts .title-text,
html[data-platform='tizen'] #streamContainer:not(.fullscreen) .title-author-texts .title-text {
  font-size: 18px;
  font-weight: 700;
  line-height: 22px;
  color: rgb(230, 237, 243);
}

html[data-platform='webos'] #streamContainer:not(.fullscreen) .title-author-texts .author-text,
html[data-platform='tizen'] #streamContainer:not(.fullscreen) .title-author-texts .author-text {
  margin-top: 4px;
  font-size: 13px;
  line-height: 17px;
  color: rgb(160, 166, 172);
}

html[data-platform='webos'] #streamContainer:not(.fullscreen) #playerTrack,
html[data-platform='tizen'] #streamContainer:not(.fullscreen) #playerTrack {
  right: auto;
  bottom: 41px;
  left: 322px;
  width: 1271px;
  height: 40px;
  padding: 0 !important;
}

html[data-platform='webos'] #streamContainer:not(.fullscreen) #playerTrack > .flex,
html[data-platform='tizen'] #streamContainer:not(.fullscreen) #playerTrack > .flex {
  position: absolute;
  top: 18px;
  left: 0;
  width: 100%;
}

html[data-platform='webos'] #streamContainer:not(.fullscreen) #playerTrack > .relative,
html[data-platform='tizen'] #streamContainer:not(.fullscreen) #playerTrack > .relative {
  position: absolute;
  top: 0;
  left: 0;
  width: 1271px;
  height: 4px !important;
  background-color: rgb(47, 48, 48) !important;
}

html[data-platform='webos'] #streamContainer:not(.fullscreen) #playerTrack p,
html[data-platform='tizen'] #streamContainer:not(.fullscreen) #playerTrack p {
  color: rgb(160, 166, 172);
  font-size: 12px !important;
}

html[data-platform='webos'] #streamContainer:not(.fullscreen) #playerTrack .bg-track-cursor,
html[data-platform='tizen'] #streamContainer:not(.fullscreen) #playerTrack .bg-track-cursor {
  background-color: rgb(26, 214, 145) !important;
}

html[data-platform='webos'] #streamContainer:not(.fullscreen) #playerTrack .bg-track,
html[data-platform='tizen'] #streamContainer:not(.fullscreen) #playerTrack .bg-track {
  background-color: rgba(255, 255, 255, 0.28) !important;
}

html[data-platform='webos'] #streamContainer:not(.fullscreen) #playerTrack .bg-track-buffered,
html[data-platform='tizen'] #streamContainer:not(.fullscreen) #playerTrack .bg-track-buffered {
  background-color: rgba(255, 255, 255, 0.08) !important;
}

html[data-platform='webos'] #streamContainer:not(.fullscreen) #playerTrack [ref='trackCursor'],
html[data-platform='tizen'] #streamContainer:not(.fullscreen) #playerTrack [ref='trackCursor'] {
  display: none !important;
}

html[data-platform='webos'] #streamContainer:not(.fullscreen) #playerControls,
html[data-platform='tizen'] #streamContainer:not(.fullscreen) #playerControls {
  right: 24px;
  bottom: 24px;
  left: auto;
  width: 272px;
  max-width: 272px !important;
  height: 72px;
  padding: 0 !important;
  pointer-events: auto;
}

html[data-platform='webos'] #streamContainer:not(.fullscreen) #playerControls > .flex,
html[data-platform='tizen'] #streamContainer:not(.fullscreen) #playerControls > .flex {
  height: 72px;
  justify-content: space-between !important;
}

html[data-platform='webos'] #streamContainer:not(.fullscreen) #playerControls .play-btn,
html[data-platform='tizen'] #streamContainer:not(.fullscreen) #playerControls .play-btn {
  width: 72px;
  min-width: 72px;
  height: 72px;
  min-height: 72px;
  margin: 0;
  border: 3px solid rgb(26, 214, 145);
  border-radius: 40px;
  background: transparent !important;
  color: rgb(26, 214, 145) !important;
}

html[data-platform='webos'] #streamContainer:not(.fullscreen) #playerControls .play-btn > div,
html[data-platform='tizen'] #streamContainer:not(.fullscreen) #playerControls .play-btn > div {
  display: none;
}

html[data-platform='webos'] #streamContainer:not(.fullscreen) #playerControls .play-btn .material-symbols,
html[data-platform='tizen'] #streamContainer:not(.fullscreen) #playerControls .play-btn .material-symbols {
  color: rgb(26, 214, 145) !important;
  font-size: 40px;
}

html[data-platform='webos'] #streamContainer:not(.fullscreen) #playerControls .jump-icon,
html[data-platform='tizen'] #streamContainer:not(.fullscreen) #playerControls .jump-icon {
  width: 36px;
  height: 72px;
  justify-content: center;
  color: #ffffff;
  font-size: 16px;
}

html[data-platform='webos'] #streamContainer:not(.fullscreen) #playerControls .jump-icon .material-symbols,
html[data-platform='tizen'] #streamContainer:not(.fullscreen) #playerControls .jump-icon .material-symbols {
  display: none;
}

html[data-platform='webos'] #streamContainer:not(.fullscreen) #playerControls .jump-label,
html[data-platform='tizen'] #streamContainer:not(.fullscreen) #playerControls .jump-label {
  margin-top: 0;
  font-size: 16px !important;
  line-height: 18px;
}

html[data-platform='webos'] #streamContainer:not(.fullscreen) #playerControls .next-icon,
html[data-platform='tizen'] #streamContainer:not(.fullscreen) #playerControls .next-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 72px;
  color: #ffffff;
  font-size: 28px;
}
</style>

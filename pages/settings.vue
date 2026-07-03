<template>
  <div class="bb-tv-settings-page">
    <div class="bb-tv-settings-section">
      <p class="bb-tv-settings-section-title">User Interface</p>
      <div class="bb-tv-settings-list">
        <tv-settings-row
          role-name="switch"
          :checked="enableBookshelfView"
          selected
          label="Use Bookshelf View"
          data-testid="settings-bookshelf-view-row"
          @click="toggleBookshelfView"
        >
          <span class="bb-tv-settings-switch" :class="{ 'bb-tv-settings-switch-on': enableBookshelfView }" aria-hidden="true">
            <span class="bb-tv-settings-switch-knob" />
          </span>
        </tv-settings-row>

        <tv-settings-row label="Language" data-testid="settings-language-row" @click="showLanguageOptions">
          <span class="bb-tv-settings-select">
            <span>{{ languageOption }}</span>
            <span class="material-symbols" aria-hidden="true">expand_more</span>
          </span>
        </tv-settings-row>

        <tv-settings-row label="Theme" data-testid="settings-theme-row" @click="showThemeOptions">
          <span class="bb-tv-settings-select bb-tv-settings-select-compact">
            <span>{{ themeOption }}</span>
            <span class="material-symbols" aria-hidden="true">expand_more</span>
          </span>
        </tv-settings-row>
      </div>
    </div>

    <div class="bb-tv-settings-section">
      <p class="bb-tv-settings-section-title">Playback</p>
      <div class="bb-tv-settings-list">
        <tv-settings-row label="Jump Backwards Time" selected data-testid="settings-jump-back-row" @click="showJumpBackwardsOptions">
          <span class="bb-tv-settings-select">
            <span>{{ jumpBackwardsSettingsOption }}</span>
            <span class="material-symbols" aria-hidden="true">expand_more</span>
          </span>
        </tv-settings-row>

        <tv-settings-row label="Jump Forwards Time" data-testid="settings-jump-forward-row" @click="showJumpForwardOptions">
          <span class="bb-tv-settings-select">
            <span>{{ jumpForwardSettingsOption }}</span>
            <span class="material-symbols" aria-hidden="true">expand_more</span>
          </span>
        </tv-settings-row>

        <tv-settings-row
          role-name="switch"
          :checked="settings.disableAutoRewind"
          :selected="settings.disableAutoRewind"
          label="Disable Auto Rewind"
          data-testid="settings-disable-auto-rewind-row"
          @click="toggleDisableAutoRewind"
        >
          <span class="bb-tv-settings-switch" :class="{ 'bb-tv-settings-switch-on': settings.disableAutoRewind }" aria-hidden="true">
            <span class="bb-tv-settings-switch-knob" />
          </span>
        </tv-settings-row>

        <tv-settings-row
          v-if="!isiOS"
          role-name="switch"
          :checked="settings.enableMp3IndexSeeking"
          :selected="settings.enableMp3IndexSeeking"
          label="Enable MP3 Index Seeking"
          data-testid="settings-mp3-index-row"
          @click="toggleEnableMp3IndexSeeking"
        >
          <span class="bb-tv-settings-switch" :class="{ 'bb-tv-settings-switch-on': settings.enableMp3IndexSeeking }" aria-hidden="true">
            <span class="bb-tv-settings-switch-knob" />
          </span>
        </tv-settings-row>

        <tv-settings-row
          role-name="switch"
          :checked="settings.allowSeekingOnMediaControls"
          label="Allow Seeking On Media Controls"
          data-testid="settings-media-controls-seeking-row"
          @click="toggleAllowSeekingOnMediaControls"
        >
          <span class="bb-tv-settings-switch" :class="{ 'bb-tv-settings-switch-on': settings.allowSeekingOnMediaControls }" aria-hidden="true">
            <span class="bb-tv-settings-switch-knob" />
          </span>
        </tv-settings-row>
      </div>
    </div>

    <div class="bb-tv-settings-section">
      <p class="bb-tv-settings-section-title">Sleep Timer</p>
      <div class="bb-tv-settings-list">
        <tv-settings-row
          role-name="switch"
          :checked="enableShakeToResetSleepTimer"
          selected
          label="Enable Shake To Reset (only compatible with Magic Remote or touchpad)"
          data-testid="settings-shake-to-reset-row"
          @click="toggleShakeToResetSleepTimer"
        >
          <span class="bb-tv-settings-switch" :class="{ 'bb-tv-settings-switch-on': enableShakeToResetSleepTimer }" aria-hidden="true">
            <span class="bb-tv-settings-switch-knob" />
          </span>
        </tv-settings-row>
      </div>
    </div>

    <div v-show="loading" class="w-full h-full absolute top-0 left-0 flex items-center justify-center z-10">
      <ui-loading-indicator />
    </div>

    <modals-dialog v-model="showMoreMenuDialog" :items="moreMenuItems" :selected="moreMenuSelected" @action="clickMenuAction" />
    <modals-sleep-timer-length-modal v-model="showSleepTimerLengthModal" @change="sleepTimerLengthModalSelection" />
    <modals-auto-sleep-timer-rewind-length-modal v-model="showAutoSleepTimerRewindLengthModal" @change="showAutoSleepTimerRewindLengthModalSelection" />
  </div>
</template>

<script>
import { Dialog } from '@capacitor/dialog'
import jumpLabelMixin from '@/mixins/jumpLabel'

export default {
  mixins: [jumpLabelMixin],
  data() {
    return {
      loading: false,
      deviceData: null,
      showMoreMenuDialog: false,
      showSleepTimerLengthModal: false,
      showAutoSleepTimerRewindLengthModal: false,
      moreMenuSetting: '',
      zoom: '1',
      settings: {
        disableAutoRewind: false,
        enableAltView: true,
        allowSeekingOnMediaControls: false,
        jumpForwardTime: 10,
        jumpBackwardsTime: 10,
        enableMp3IndexSeeking: false,
        disableShakeToResetSleepTimer: false,
        shakeSensitivity: 'MEDIUM',
        lockOrientation: 0,
        hapticFeedback: 'LIGHT',
        autoSleepTimer: false,
        autoSleepTimerStartTime: '22:00',
        autoSleepTimerEndTime: '06:00',
        sleepTimerLength: 900000,
        disableSleepTimerFadeOut: false,
        disableSleepTimerResetFeedback: false,
        enableSleepTimerAlmostDoneChime: false,
        autoSleepTimerAutoRewind: false,
        autoSleepTimerAutoRewindTime: 300000,
        languageCode: 'en-us',
        downloadUsingCellular: 'ALWAYS',
        streamingUsingCellular: 'ALWAYS',
        androidAutoBrowseLimitForGrouping: 100,
        androidAutoBrowseSeriesSequenceOrder: 'ASC'
      },
      theme: 'dark',
      lockCurrentOrientation: false,
      settingInfo: {
        disableShakeToResetSleepTimer: {
          name: this.$strings.LabelDisableShakeToReset,
          message: this.$strings.LabelDisableShakeToResetHelp
        },
        autoSleepTimer: {
          name: this.$strings.LabelAutoSleepTimer,
          message: this.$strings.LabelAutoSleepTimerHelp
        },
        disableSleepTimerFadeOut: {
          name: this.$strings.LabelDisableAudioFadeOut,
          message: this.$strings.LabelDisableAudioFadeOutHelp
        },
        disableSleepTimerResetFeedback: {
          name: this.$strings.LabelDisableVibrateOnReset,
          message: this.$strings.LabelDisableVibrateOnResetHelp
        },
        enableSleepTimerAlmostDoneChime: {
          name: this.$strings.LabelSleepTimerAlmostDoneChime,
          message: this.$strings.LabelSleepTimerAlmostDoneChimeHelp
        },
        autoSleepTimerAutoRewind: {
          name: this.$strings.LabelAutoSleepTimerAutoRewind,
          message: this.$strings.LabelAutoSleepTimerAutoRewindHelp
        },
        enableMp3IndexSeeking: {
          name: this.$strings.LabelEnableMp3IndexSeeking,
          message: this.$strings.LabelEnableMp3IndexSeekingHelp
        },
        androidAutoBrowseLimitForGrouping: {
          name: this.$strings.LabelAndroidAutoBrowseLimitForGrouping,
          message: this.$strings.LabelAndroidAutoBrowseLimitForGroupingHelp
        }
      },
      zoomLevelItems: [
        { text: '70%', value: '0.7' },
        { text: '80%', value: '0.8' },
        { text: '90%', value: '0.9' },
        { text: '100%', value: '1' },
        { text: '110%', value: '1.1' },
        { text: '125%', value: '1.25' }
      ]
    }
  },
  computed: {
    enableBookshelfView: {
      get() {
        return !this.settings.enableAltView
      },
      set(val) {
        this.settings.enableAltView = !val
      }
    },
    enableShakeToResetSleepTimer() {
      return !this.settings.disableShakeToResetSleepTimer
    },
    isiOS() {
      return this.$platform === 'ios'
    },
    jumpForwardSecondsOptions() {
      return this.$store.state.globals.jumpForwardSecondsOptions || []
    },
    jumpBackwardsSecondsOptions() {
      return this.$store.state.globals.jumpBackwardsSecondsOptions || []
    },
    languageOptionItems() {
      return this.$languageCodeOptions || []
    },
    jumpForwardOption() {
      return this.getJumpLabel(this.settings.jumpForwardTime)
    },
    jumpBackwardsOption() {
      return this.getJumpLabel(this.settings.jumpBackwardsTime)
    },
    jumpForwardSettingsOption() {
      return this.getSettingsJumpLabel(this.settings.jumpForwardTime)
    },
    jumpBackwardsSettingsOption() {
      return this.getSettingsJumpLabel(this.settings.jumpBackwardsTime)
    },
    themeOptionItems() {
      return [
        { text: this.$strings.LabelThemeBlack, value: 'black' },
        { text: this.$strings.LabelThemeDark, value: 'dark' },
        { text: this.$strings.LabelThemeLight, value: 'light' }
      ]
    },
    languageOption() {
      return this.languageOptionItems.find((i) => i.value === this.settings.languageCode)?.text || ''
    },
    themeOption() {
      return this.themeOptionItems.find((i) => i.value === this.theme)?.text || ''
    },
    zoomLevelOption() {
      return this.zoomLevelItems.find((i) => i.value === this.zoom)?.text || '100%'
    },
    sleepTimerLengthOption() {
      if (!this.settings.sleepTimerLength) return this.$strings.LabelEndOfChapter
      const minutes = Number(this.settings.sleepTimerLength) / 1000 / 60
      return `${minutes} min`
    },
    autoSleepTimerRewindLengthOption() {
      const minutes = Number(this.settings.autoSleepTimerAutoRewindTime) / 1000 / 60
      return `${minutes} min`
    },
    moreMenuItems() {
      if (this.moreMenuSetting === 'language') return this.languageOptionItems
      else if (this.moreMenuSetting === 'theme') return this.themeOptionItems
      else if (this.moreMenuSetting === 'zoom') return this.zoomLevelItems
      else if (this.moreMenuSetting === 'jumpForward')
        return this.jumpForwardSecondsOptions.map((value) => ({ text: this.getJumpLabel(value), value }))
      else if (this.moreMenuSetting === 'jumpBackwards')
        return this.jumpBackwardsSecondsOptions.map((value) => ({ text: this.getJumpLabel(value), value }))
      return []
    },
    moreMenuSelected() {
      if (this.moreMenuSetting === 'jumpForward') return this.settings.jumpForwardTime
      if (this.moreMenuSetting === 'jumpBackwards') return this.settings.jumpBackwardsTime
      if (this.moreMenuSetting === 'language') return this.settings.languageCode
      if (this.moreMenuSetting === 'theme') return this.theme
      if (this.moreMenuSetting === 'zoom') return this.zoom
      return null
    }
  },
  methods: {
    sleepTimerLengthModalSelection(value) {
      this.settings.sleepTimerLength = value
      this.saveSettings()
    },
    showAutoSleepTimerRewindLengthModalSelection(value) {
      this.settings.autoSleepTimerAutoRewindTime = value
      this.saveSettings()
    },
    showSleepTimerOptions() {
      this.showSleepTimerLengthModal = true
    },
    showAutoSleepTimerRewindOptions() {
      this.showAutoSleepTimerRewindLengthModal = true
    },
    showLanguageOptions() {
      this.moreMenuSetting = 'language'
      this.showMoreMenuDialog = true
    },
    showThemeOptions() {
      this.moreMenuSetting = 'theme'
      this.showMoreMenuDialog = true
    },
    showZoomOptions() {
      this.moreMenuSetting = 'zoom'
      this.showMoreMenuDialog = true
    },
    showJumpForwardOptions() {
      this.moreMenuSetting = 'jumpForward'
      this.showMoreMenuDialog = true
    },
    showJumpBackwardsOptions() {
      this.moreMenuSetting = 'jumpBackwards'
      this.showMoreMenuDialog = true
    },
    getSettingsJumpLabel(value) {
      const seconds = Number(value)
      if (!Number.isFinite(seconds)) return ''
      return `${seconds} seconds`
    },
    clickMenuAction(action) {
      this.showMoreMenuDialog = false
      if (this.moreMenuSetting === 'language') {
        this.settings.languageCode = action
        this.saveSettings()
      } else if (this.moreMenuSetting === 'theme') {
        this.theme = action
        this.saveTheme(action)
      } else if (this.moreMenuSetting === 'zoom') {
        this.zoom = action
        this.applyZoom(action)
        localStorage.setItem('webos-zoom', action)
      } else if (this.moreMenuSetting === 'jumpForward') {
        this.settings.jumpForwardTime = action
        this.saveSettings()
      } else if (this.moreMenuSetting === 'jumpBackwards') {
        this.settings.jumpBackwardsTime = action
        this.saveSettings()
      }
    },
    applyZoom(value) {
      // Scale the root font-size so all rem-based Tailwind utilities resize
      // proportionally within the fixed 1920×1080 viewport (same as browser zoom).
      // webOS base is 20px; multiplying keeps the same feel at 100%.
      document.documentElement.style.fontSize = (parseFloat(value) * 20) + 'px'
    },
    saveTheme(theme) {
      document.documentElement.dataset.theme = theme
      this.$localStore.setTheme(theme)
    },
    autoSleepTimerTimeUpdated(val) {
      if (!val) return
      this.saveSettings()
    },
    showInfo(setting) {
      if (this.settingInfo[setting]) {
        Dialog.alert({
          title: this.settingInfo[setting].name,
          message: this.settingInfo[setting].message
        })
      }
    },
    showConfirmMp3IndexSeeking() {
      if (this.settingInfo.enableMp3IndexSeeking) {
        Dialog.alert({
          title: this.settingInfo.enableMp3IndexSeeking.name,
          message: this.settingInfo.enableMp3IndexSeeking.message
        })
      }
    },
    toggleEnableMp3IndexSeeking() {
      this.settings.enableMp3IndexSeeking = !this.settings.enableMp3IndexSeeking
      this.saveSettings()
    },
    toggleAutoSleepTimer() {
      this.settings.autoSleepTimer = !this.settings.autoSleepTimer
      this.saveSettings()
    },
    toggleAutoSleepTimerAutoRewind() {
      this.settings.autoSleepTimerAutoRewind = !this.settings.autoSleepTimerAutoRewind
      this.saveSettings()
    },
    toggleDisableSleepTimerFadeOut() {
      this.settings.disableSleepTimerFadeOut = !this.settings.disableSleepTimerFadeOut
      this.saveSettings()
    },
    toggleSleepTimerAlmostDoneChime() {
      this.settings.enableSleepTimerAlmostDoneChime = !this.settings.enableSleepTimerAlmostDoneChime
      this.saveSettings()
    },
    toggleDisableAutoRewind() {
      this.settings.disableAutoRewind = !this.settings.disableAutoRewind
      this.saveSettings()
    },
    toggleEnableAltView() {
      this.settings.enableAltView = !this.settings.enableAltView
      this.saveSettings()
    },
    toggleBookshelfView() {
      this.enableBookshelfView = !this.enableBookshelfView
      this.saveSettings()
    },
    toggleShakeToResetSleepTimer() {
      this.settings.disableShakeToResetSleepTimer = !this.settings.disableShakeToResetSleepTimer
      this.saveSettings()
    },
    toggleAllowSeekingOnMediaControls() {
      this.settings.allowSeekingOnMediaControls = !this.settings.allowSeekingOnMediaControls
      this.saveSettings()
    },
    async saveSettings() {
      await this.$hapticsImpact()
      const updatedDeviceData = await this.$db.updateDeviceSettings({ ...this.settings })
      if (updatedDeviceData) {
        this.$store.commit('setDeviceData', updatedDeviceData)
        this.deviceData = updatedDeviceData
        this.$setLanguageCode(updatedDeviceData.deviceSettings?.languageCode || 'en-us')
        this.setDeviceSettings()
      }
    },
    setDeviceSettings() {
      const deviceSettings = this.deviceData.deviceSettings || {}
      this.settings.disableAutoRewind = !!deviceSettings.disableAutoRewind
      this.settings.enableAltView = !!deviceSettings.enableAltView
      this.settings.allowSeekingOnMediaControls = !!deviceSettings.allowSeekingOnMediaControls
      this.settings.jumpForwardTime = deviceSettings.jumpForwardTime || 10
      this.settings.jumpBackwardsTime = deviceSettings.jumpBackwardsTime || 10
      this.settings.enableMp3IndexSeeking = !!deviceSettings.enableMp3IndexSeeking
      this.settings.lockOrientation = deviceSettings.lockOrientation || 'NONE'
      this.lockCurrentOrientation = this.settings.lockOrientation !== 'NONE'
      this.settings.hapticFeedback = deviceSettings.hapticFeedback || 'LIGHT'
      this.settings.disableShakeToResetSleepTimer = !!deviceSettings.disableShakeToResetSleepTimer
      this.settings.shakeSensitivity = deviceSettings.shakeSensitivity || 'MEDIUM'
      this.settings.autoSleepTimer = !!deviceSettings.autoSleepTimer
      this.settings.autoSleepTimerStartTime = deviceSettings.autoSleepTimerStartTime || '22:00'
      this.settings.autoSleepTimerEndTime = deviceSettings.autoSleepTimerEndTime || '06:00'
      this.settings.sleepTimerLength = !isNaN(deviceSettings.sleepTimerLength) ? deviceSettings.sleepTimerLength : 900000
      this.settings.disableSleepTimerFadeOut = !!deviceSettings.disableSleepTimerFadeOut
      this.settings.disableSleepTimerResetFeedback = !!deviceSettings.disableSleepTimerResetFeedback
      this.settings.enableSleepTimerAlmostDoneChime = !!deviceSettings.enableSleepTimerAlmostDoneChime
      this.settings.autoSleepTimerAutoRewind = !!deviceSettings.autoSleepTimerAutoRewind
      this.settings.autoSleepTimerAutoRewindTime = !isNaN(deviceSettings.autoSleepTimerAutoRewindTime) ? deviceSettings.autoSleepTimerAutoRewindTime : 300000
      this.settings.languageCode = deviceSettings.languageCode || 'en-us'
      this.settings.downloadUsingCellular = deviceSettings.downloadUsingCellular || 'ALWAYS'
      this.settings.streamingUsingCellular = deviceSettings.streamingUsingCellular || 'ALWAYS'
      this.settings.androidAutoBrowseLimitForGrouping = deviceSettings.androidAutoBrowseLimitForGrouping
      this.settings.androidAutoBrowseSeriesSequenceOrder = deviceSettings.androidAutoBrowseSeriesSequenceOrder || 'ASC'
    },
    async init() {
      this.loading = true
      this.zoom = localStorage.getItem('webos-zoom') || '1'
      this.theme = (await this.$localStore.getTheme()) || 'dark'
      this.deviceData = await this.$db.getDeviceData()
      this.$store.commit('setDeviceData', this.deviceData)
      this.setDeviceSettings()
      this.loading = false
      this.$nextTick(() => {
        window.setTimeout(() => this.focusInitialSettingsRow(), 0)
      })
    },
    focusInitialSettingsRow() {
      const platform = this.$platform || document.documentElement.dataset.platform
      if (!['webos', 'tizen'].includes(platform)) return
      if (this.$store.state.globals.isModalOpen) return

      const active = document.activeElement
      if (active && active !== document.body && this.$el.contains(active)) return

      const row = this.$el.querySelector('[data-testid="settings-bookshelf-view-row"]')
      if (!row) return

      if (this.$tvRemote?.setFocus) this.$tvRemote.setFocus(row)
      else row.focus({ preventScroll: true })
    }
  },
  mounted() {
    this.init()
  }
}
</script>

<style scoped>
.bb-tv-settings-page {
  width: 100%;
  height: 100%;
  padding: 32px 64px;
  overflow-y: auto;
  background: #232323;
  color: #e6edf3;
}

.bb-tv-settings-section + .bb-tv-settings-section {
  margin-top: 28px;
}

.bb-tv-settings-section:nth-of-type(3) {
  margin-top: 30px;
}

.bb-tv-settings-section-title {
  margin: 0 0 12px;
  color: #a0a6ac;
  font-size: 13px;
  line-height: 16px;
  font-weight: 700;
  letter-spacing: 2px;
  text-transform: uppercase;
}

.bb-tv-settings-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.bb-tv-settings-select {
  min-width: 100px;
  height: 42px;
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 14px;
  border: 1px solid #4b5559;
  border-radius: 6px;
  background: #383838;
  color: #e6edf3;
  font-size: 15px;
  line-height: 19px;
}

.bb-tv-settings-select-compact {
  min-width: 84px;
}

.bb-tv-settings-select .material-symbols {
  margin-left: 12px;
  color: #a0a6ac;
  font-size: 18px;
}

.bb-tv-settings-switch {
  width: 56px;
  height: 32px;
  display: inline-flex;
  align-items: center;
  padding: 4px;
  border: 1px solid #4b5559;
  border-radius: 16px;
  background: #383838;
  transition: background-color 160ms ease-out, border-color 160ms ease-out;
}

.bb-tv-settings-switch-on {
  border-color: #1ad691;
  background: #1ad691;
}

.bb-tv-settings-switch-knob {
  width: 24px;
  height: 24px;
  display: block;
  border-radius: 12px;
  background: #e6edf3;
  transform: translateX(0);
  transition: transform 160ms ease-out;
}

.bb-tv-settings-switch-on .bb-tv-settings-switch-knob {
  transform: translateX(24px);
}
</style>

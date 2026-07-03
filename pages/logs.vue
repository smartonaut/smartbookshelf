<template>
  <div class="bb-tv-logs-page" data-testid="logs-page">
    <section class="bb-tv-logs-action-bar" data-testid="logs-action-bar" aria-label="Log actions">
      <tv-button
        variant="secondary"
        :icon="isCopied ? 'check' : 'content_copy'"
        class="bb-tv-logs-action-button bb-tv-logs-action-copy"
        data-testid="logs-copy-button"
        aria-label="Copy logs"
        @click="copyToClipboard"
      >
        {{ isCopied ? 'Copied' : 'Copy' }}
      </tv-button>

      <tv-button
        variant="secondary"
        icon="share"
        class="bb-tv-logs-action-button bb-tv-logs-action-share"
        data-testid="logs-share-button"
        aria-label="Share logs"
        @click="shareLogs"
      >
        Share
      </tv-button>

      <tv-button
        variant="secondary"
        icon="more_vert"
        class="bb-tv-logs-action-button bb-tv-logs-action-more"
        data-testid="logs-more-button"
        aria-label="More log actions"
        @click="showDialog = true"
      >
        <span class="sr-only">More</span>
      </tv-button>
    </section>

    <section class="bb-tv-logs-table-shell" data-testid="logs-table-shell" aria-label="Application logs">
      <p v-if="!logs.length && !isLoading" class="bb-tv-logs-empty" data-testid="logs-empty">{{ $strings.MessageNoLogs }}</p>

      <div v-else ref="logContainer" class="bb-tv-logs-table" data-testid="logs-table">
        <div
          v-for="(log, index) in logs"
          :key="log.id"
          class="bb-tv-logs-row"
          :class="{ 'bb-tv-logs-row-alt': index % 2 === 0 }"
          :data-testid="`logs-row-${index + 1}`"
        >
          <span class="bb-tv-logs-cell bb-tv-logs-level" :class="logLevelClass(log.level)">{{ normalizedLevel(log.level) }}</span>
          <span class="bb-tv-logs-cell bb-tv-logs-timestamp">{{ formatLogTimestamp(log.timestamp) }}</span>
          <span class="bb-tv-logs-cell bb-tv-logs-tag">{{ formatLogTag(log.tag) }}</span>
          <span class="bb-tv-logs-cell bb-tv-logs-message">{{ maskServerAddress ? log.maskedMessage : log.message }}</span>
        </div>
      </div>
    </section>

    <modals-dialog v-model="showDialog" :items="dialogItems" @action="dialogAction" />
  </div>
</template>
<script>
import { AbsLogger } from '@/plugins/webos'
import { FileSharer } from '@webnativellc/capacitor-filesharer'

export default {
  data() {
    return {
      logs: [],
      isLoading: true,
      isCopied: false,
      hasScrolled: false,
      maskServerAddress: false,
      showDialog: false
    }
  },
  computed: {
    dialogItems() {
      return [
        {
          text: this.maskServerAddress ? this.$strings.ButtonUnmaskServerAddress : this.$strings.ButtonMaskServerAddress,
          value: 'toggle-mask-server-address',
          icon: this.maskServerAddress ? 'shield_with_heart' : 'shield'
        },
        {
          text: this.$strings.ButtonClearLogs,
          value: 'clear-logs',
          icon: 'delete'
        }
      ]
    }
  },
  methods: {
    async dialogAction(action) {
      await this.$hapticsImpact()

      if (action === 'clear-logs') {
        await AbsLogger.clearLogs()
        this.logs = []
      } else if (action === 'toggle-mask-server-address') {
        this.maskServerAddress = !this.maskServerAddress
      }
      this.showDialog = false
    },
    toggleMaskServerAddress() {
      this.maskServerAddress = !this.maskServerAddress
    },
    async copyToClipboard() {
      await this.$hapticsImpact()
      this.$copyToClipboard(this.getLogsString()).then(() => {
        this.isCopied = true
        setTimeout(() => {
          this.isCopied = false
        }, 2000)
      })
    },
    /**
     * Formats an epoch timestamp to YYYY-MM-DD HH:mm:ss.SSS
     * Use 24 hour time format
     * @param {number} epoch
     * @returns {string}
     */
    formatEpochToDatetimeString(epoch) {
      return new Date(epoch)
        .toLocaleString('en-US', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          fractionalSecondDigits: 3,
          hour12: false
        })
        .replace(',', '')
    },
    formatLogTimestamp(epoch) {
      const date = new Date(epoch)
      const pad = (value) => `${value}`.padStart(2, '0')
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
    },
    formatLogTag(tag) {
      if (!tag) return '[]'
      return tag.startsWith('[') ? tag : `[${tag}]`
    },
    normalizedLevel(level) {
      return (level || 'info').toUpperCase()
    },
    logLevelClass(level) {
      return `bb-tv-logs-level-${(level || 'info').toLowerCase()}`
    },
    getLogsString() {
      return this.logs
        .map((log) => {
          const logMessage = this.maskServerAddress ? log.maskedMessage : log.message
          return `${this.formatEpochToDatetimeString(log.timestamp)} [${log.level.toUpperCase()}] ${logMessage}`
        })
        .join('\n')
    },
    async shareLogs() {
      await this.$hapticsImpact()
      // Share .txt file with logs
      const base64Data = Buffer.from(this.getLogsString()).toString('base64')

      FileSharer.share({
        filename: `abs_logs_${this.$platform}_${this.$config.version}.txt`,
        contentType: 'text/plain',
        base64Data
      }).catch((error) => {
        if (error.message !== 'USER_CANCELLED') {
          console.error('Failed to share', error.message)
          this.$toast.error('Failed to share: ' + error.message)
        }
      })
    },
    scrollToBottom() {
      if (!this.$refs.logContainer) return
      this.$refs.logContainer.scrollTop = this.$refs.logContainer.scrollHeight
      this.hasScrolled = this.$refs.logContainer.scrollTop > 0
    },
    maskLogMessage(message) {
      return message.replace(/(https?:\/\/)\S+/g, '$1[SERVER_ADDRESS]')
    },
    loadLogs() {
      this.isLoading = true
      AbsLogger.getAllLogs()
        .then((logData) => {
          const logs = logData.value || []
          this.logs = logs.map((log) => {
            log.maskedMessage = this.maskLogMessage(log.message)
            return log
          })
          this.$nextTick(() => {
            this.scrollToBottom()
          })
          this.isLoading = false
        })
        .catch((error) => {
          this.isLoading = false
          console.error('Failed to load logs', error)
          this.$toast.error('Failed to load logs: ' + error.message)
        })
    }
  },
  mounted() {
    AbsLogger.addListener('onLog', (log) => {
      log.maskedMessage = this.maskLogMessage(log.message)
      this.logs.push(log)
      this.logs.sort((a, b) => a.timestamp - b.timestamp)

      this.$nextTick(() => {
        this.scrollToBottom()
      })
    })
    this.loadLogs()
  },
  beforeDestroy() {
    AbsLogger.removeAllListeners()
  }
}
</script>

<style scoped>
.bb-tv-logs-page {
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #202020;
  color: #f4f7f8;
}

.bb-tv-logs-action-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  height: 56px;
  padding: 8px 32px;
  background: #383838;
}

.bb-tv-logs-action-button.bb-tv-button {
  min-width: auto;
  min-height: 40px;
  height: 40px;
  padding: 0 14px;
  border-radius: 5px;
  border-color: #59666a;
  background: #383838;
  color: #f2f5f6;
  font-size: 12px;
  line-height: 15px;
  font-weight: 800;
  letter-spacing: 1.4px;
}

.bb-tv-logs-action-copy {
  width: 78px;
}

.bb-tv-logs-action-share {
  width: 88px;
}

.bb-tv-logs-action-more {
  width: 58px;
}

.bb-tv-logs-action-button.bb-tv-button:focus,
.bb-tv-logs-action-button.bb-tv-button.webos-focused {
  border-color: #1ad691;
  box-shadow: 0 0 0 3px rgba(26, 214, 145, 0.9), 0 0 12px 2px rgba(26, 214, 145, 0.28);
  transform: none;
}

.bb-tv-logs-table-shell {
  width: 100%;
  height: calc(100% - 137px);
  margin-top: 81px;
  overflow: hidden;
  background: #202020;
}

.bb-tv-logs-table {
  width: 100%;
  height: 100%;
  overflow-y: auto;
}

.bb-tv-logs-row {
  display: grid;
  grid-template-columns: 98px 190px 120px minmax(0, 1fr);
  align-items: center;
  width: 100%;
  height: 46px;
  padding: 0 32px;
  background: #232323;
  font-family: Consolas, 'Courier New', monospace;
  font-size: 12px;
  line-height: 16px;
}

.bb-tv-logs-row-alt {
  background: #2f3030;
}

.bb-tv-logs-cell {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bb-tv-logs-level {
  font-weight: 800;
}

.bb-tv-logs-level-info {
  color: #18a7ff;
}

.bb-tv-logs-level-debug {
  color: #aeb6bc;
}

.bb-tv-logs-level-warning {
  color: #ff9f1a;
}

.bb-tv-logs-level-error {
  color: #ff4a5d;
}

.bb-tv-logs-timestamp,
.bb-tv-logs-tag {
  color: #aeb6bc;
}

.bb-tv-logs-message {
  color: #f3f4f4;
}

.bb-tv-logs-empty {
  height: 46px;
  display: flex;
  align-items: center;
  padding: 0 32px;
  color: #aeb6bc;
  font-size: 14px;
  line-height: 18px;
}
</style>


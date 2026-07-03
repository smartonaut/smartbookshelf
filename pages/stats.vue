<template>
  <div class="bb-tv-stats-page" data-testid="stats-page">
    <stats-year-in-review-banner v-if="showYearInReviewBanner && !isTvPlatform" />

    <section class="bb-tv-stats-summary-panel" data-testid="stats-summary-panel" aria-label="Listening summary">
      <div
        v-for="metric in summaryMetrics"
        :key="metric.label"
        class="bb-tv-stats-summary-metric"
        :class="`bb-tv-stats-summary-metric-${metric.align}`"
      >
        <p class="bb-tv-stats-summary-value">{{ metric.value }}</p>
        <p class="bb-tv-stats-summary-label">{{ metric.label }}</p>
        <p class="bb-tv-stats-summary-subtitle">{{ metric.subtitle }}</p>
      </div>
    </section>

    <div class="bb-tv-stats-content">
      <section class="bb-tv-stats-panel bb-tv-stats-chart-panel" data-testid="stats-chart-panel" aria-label="Daily listening chart">
        <h1 class="bb-tv-stats-panel-title">Daily Listening &mdash; Last 30 Days</h1>

        <div class="bb-tv-stats-chart" data-testid="stats-chart">
          <div class="bb-tv-stats-chart-axis" aria-hidden="true">
            <span v-for="label in chartAxisLabels" :key="label">{{ label }}</span>
          </div>

          <div class="bb-tv-stats-chart-bars" aria-hidden="true">
            <span
              v-for="(day, index) in chartDays"
              :key="day.date"
              class="bb-tv-stats-chart-bar"
              :class="{ 'bb-tv-stats-chart-bar-active': index === chartDays.length - 1 }"
              :style="{ height: getBarHeight(day.minutes) }"
            />
          </div>
        </div>
      </section>

      <section class="bb-tv-stats-panel bb-tv-stats-sessions-panel" data-testid="stats-sessions-panel" aria-label="Recent listening sessions">
        <h2 class="bb-tv-stats-panel-title">{{ $strings.HeaderStatsRecentSessions }}</h2>

        <div v-if="mostRecentListeningSessions.length" class="bb-tv-stats-session-list">
          <tv-list-row
            v-for="(item, index) in mostRecentListeningSessions"
            :key="item.id || `${item.libraryItemId || 'session'}-${index}`"
            class="bb-tv-stats-session-row"
            :data-testid="`stats-session-row-${index + 1}`"
            :aria-label="`Open ${getSessionTitle(item)}`"
            @click="openSession(item)"
          >
            <span class="bb-tv-stats-session-copy">
              <span class="bb-tv-stats-session-title">{{ getSessionTitle(item) }}</span>
              <span class="bb-tv-stats-session-date">{{ getSessionDate(item) }}</span>
            </span>
            <span class="bb-tv-stats-session-duration">{{ $elapsedPretty(item.timeListening || 0) }}</span>
          </tv-list-row>
        </div>

        <p v-else class="bb-tv-stats-empty" data-testid="stats-empty-sessions">{{ $strings.MessageNoListeningSessions }}</p>
      </section>
    </div>

    <stats-year-in-review-banner v-if="!showYearInReviewBanner && !isTvPlatform" />
  </div>
</template>

<script>
export default {
  data() {
    return {
      listeningStats: null,
      windowWidth: 0,
      showYearInReviewBanner: false
    }
  },
  watch: {
    currentLibraryId(newVal) {
      if (newVal) {
        this.init()
      }
    }
  },
  computed: {
    isTvPlatform() {
      return ['webos', 'tizen'].includes(this.$platform)
    },
    user() {
      return this.$store.state.user.user
    },
    username() {
      return this.user ? this.user.username : ''
    },
    currentLibraryId() {
      return this.$store.state.libraries.currentLibraryId
    },
    userMediaProgress() {
      return this.user ? this.user.mediaProgress : []
    },
    userItemsFinished() {
      return this.userMediaProgress.filter((lip) => !!lip.isFinished)
    },
    mostRecentListeningSessions() {
      if (!this.listeningStats) return []
      return (this.listeningStats.recentSessions || this.listeningStats.items || []).slice(0, 10)
    },
    totalItemsFinished() {
      if (Number.isFinite(this.listeningStats?.itemsFinished)) return this.listeningStats.itemsFinished
      return this.userItemsFinished.length
    },
    totalMinutesListening() {
      if (!this.listeningStats) return 0
      if (Number.isFinite(this.listeningStats.totalMinutes)) return this.listeningStats.totalMinutes
      return Math.round((this.listeningStats.totalTime || 0) / 60)
    },
    totalDaysListened() {
      if (!this.listeningStats) return 0
      if (Number.isFinite(this.listeningStats.totalDays)) return this.listeningStats.totalDays
      return Object.keys(this.normalizedListeningDays).length
    },
    averageMinutesListening() {
      if (Number.isFinite(this.listeningStats?.averageTimePerDay)) {
        return Math.round(this.listeningStats.averageTimePerDay / 60)
      }
      if (!this.totalDaysListened) return 0
      return Math.round(this.totalMinutesListening / this.totalDaysListened)
    },
    summaryMetrics() {
      return [
        {
          align: 'start',
          value: this.$formatNumber(this.totalItemsFinished),
          label: this.$strings.LabelStatsItemsFinished,
          subtitle: 'All time'
        },
        {
          align: 'center',
          value: this.$formatNumber(this.totalDaysListened),
          label: this.$strings.LabelStatsDaysListened,
          subtitle: 'Lifetime'
        },
        {
          align: 'end',
          value: this.$formatNumber(this.totalMinutesListening),
          label: this.$strings.LabelStatsMinutesListening,
          subtitle: `Avg ${this.$formatNumber(this.averageMinutesListening)}m/day`
        }
      ]
    },
    normalizedListeningDays() {
      const days = this.listeningStats?.days || {}
      if (Array.isArray(days)) {
        return days.reduce((acc, day) => {
          if (day?.date) acc[day.date] = day.timeListening || day.time || 0
          return acc
        }, {})
      }
      return days
    },
    chartDays() {
      const entries = Object.entries(this.normalizedListeningDays)
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-30)

      return entries.map(([date, seconds]) => ({
        date,
        minutes: Math.round((seconds || 0) / 60)
      }))
    },
    chartMaxMinutes() {
      return Math.max(60, ...this.chartDays.map((day) => day.minutes))
    },
    chartAxisLabels() {
      const maxHours = Math.max(2, Math.ceil(this.chartMaxMinutes / 60))
      return [2, 4, 6, 8, 10].map((fallback) => {
        const value = Math.max(fallback, Math.round((maxHours * fallback) / 10))
        return `${value}h`
      })
    }
  },
  methods: {
    getBarHeight(minutes) {
      if (!minutes) return '0%'
      return `${Math.max(8, Math.round((minutes / this.chartMaxMinutes) * 100))}%`
    },
    getSessionTitle(item) {
      return item.mediaMetadata?.title || item.libraryItem?.media?.metadata?.title || item.displayTitle || item.title || 'Listening Session'
    },
    getSessionDate(item) {
      if (!item.updatedAt) return ''
      return this.$dateDistanceFromNow(item.updatedAt)
    },
    openSession(item) {
      const libraryItemId = item.libraryItemId || item.libraryItem?.id
      if (!libraryItemId) return
      if (item.episodeId) this.$router.push(`/item/${libraryItemId}/${item.episodeId}`)
      else this.$router.push(`/item/${libraryItemId}`)
    },
    async init() {
      this.listeningStats = await this.$nativeHttp.get(`/api/me/listening-stats`).catch((err) => {
        console.error('Failed to load listening sessions', err)
        return {}
      })

      let month = new Date().getMonth()
      // January and December show year in review on non-TV layouts.
      if (month === 11 || month === 0) {
        this.showYearInReviewBanner = true
      }
    }
  },
  mounted() {
    this.init()
  }
}
</script>

<style scoped>
.bb-tv-stats-page {
  width: 100%;
  height: 100%;
  padding: 32px 64px 80px;
  overflow-y: auto;
  background: #232323;
  color: #e6edf3;
}

.bb-tv-stats-summary-panel {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  align-items: center;
  width: 1792px;
  height: 140px;
  background: #2f3030;
  border-radius: 8px;
}

.bb-tv-stats-summary-metric {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 8px;
}

.bb-tv-stats-summary-metric-start {
  align-items: flex-start;
  padding-left: 88px;
}

.bb-tv-stats-summary-metric-center {
  align-items: center;
}

.bb-tv-stats-summary-metric-end {
  align-items: flex-end;
  padding-right: 82px;
}

.bb-tv-stats-summary-value {
  color: #27d99a;
  font-size: 50px;
  font-weight: 800;
  line-height: 0.9;
}

.bb-tv-stats-summary-label {
  color: #e0e6e9;
  font-size: 15px;
  font-weight: 700;
  line-height: 1;
}

.bb-tv-stats-summary-subtitle {
  color: #9da6ac;
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
}

.bb-tv-stats-content {
  display: grid;
  grid-template-columns: 1240px 520px;
  gap: 32px;
  margin-top: 24px;
}

.bb-tv-stats-panel {
  height: 740px;
  overflow: hidden;
  background: #2f3030;
  border-radius: 8px;
}

.bb-tv-stats-chart-panel {
  padding: 28px 32px 40px;
}

.bb-tv-stats-sessions-panel {
  padding: 27px 28px 40px;
}

.bb-tv-stats-panel-title {
  color: #edf3f6;
  font-size: 20px;
  font-weight: 800;
  line-height: 1.2;
}

.bb-tv-stats-chart {
  position: relative;
  height: 612px;
  margin-top: 54px;
}

.bb-tv-stats-chart-axis {
  position: absolute;
  top: 0;
  bottom: 0;
  left: -17px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  color: #9da6ac;
  font-size: 12px;
  line-height: 1;
}

.bb-tv-stats-chart-bars {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 48px;
  display: grid;
  height: 520px;
  grid-template-columns: repeat(30, 1fr);
  align-items: end;
  gap: 8px;
}

.bb-tv-stats-chart-bar {
  display: block;
  min-height: 0;
  border: 1px solid #59626a;
  border-radius: 4px;
  background: #222323;
}

.bb-tv-stats-chart-bar-active {
  border-color: #27d99a;
  background: #27d99a;
}

.bb-tv-stats-session-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 33px;
}

.bb-tv-stats-session-row {
  width: 100%;
  min-height: 51px;
  padding: 4px 8px;
  justify-content: space-between;
  border-color: transparent;
  background: transparent;
}

.bb-tv-stats-session-row:hover,
.bb-tv-stats-session-row:focus-visible,
.bb-tv-stats-session-row.webos-focused {
  background: rgba(255, 255, 255, 0.04);
}

.bb-tv-stats-session-copy {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 6px;
  text-align: left;
}

.bb-tv-stats-session-title {
  max-width: 300px;
  overflow: hidden;
  color: #e4eaed;
  font-size: 16px;
  font-weight: 800;
  line-height: 1;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bb-tv-stats-session-date {
  color: #9da6ac;
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
}

.bb-tv-stats-session-duration {
  color: #27d99a;
  font-size: 14px;
  font-weight: 800;
  line-height: 1;
  white-space: nowrap;
}

.bb-tv-stats-empty {
  margin-top: 34px;
  color: #e4eaed;
  font-size: 16px;
  font-weight: 700;
}
</style>

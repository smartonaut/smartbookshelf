<template>
  <div class="bb-tv-account-page" data-testid="account-page">
    <section class="bb-tv-account-profile" data-testid="account-profile-card" aria-label="Account profile">
      <div class="bb-tv-account-profile-main">
        <div class="bb-tv-account-avatar" data-testid="account-avatar" aria-hidden="true">{{ initials }}</div>
        <div class="bb-tv-account-identity">
          <h1 data-testid="account-display-name">{{ displayName }}</h1>
          <p data-testid="account-email">{{ contactLine }}</p>
          <div class="bb-tv-account-meta">
            <span v-if="isAdminOrUp" class="bb-tv-account-badge" data-testid="account-admin-badge">Admin</span>
            <span data-testid="account-member-since">{{ memberSinceText }}</span>
          </div>
        </div>
      </div>

      <tv-button
        variant="secondary"
        class="bb-tv-account-edit"
        data-testid="account-edit-profile"
        aria-label="Edit profile"
        @click="editProfile"
      >
        Edit Profile
      </tv-button>
    </section>

    <section class="bb-tv-account-stats" data-testid="account-stats" aria-label="Listening totals">
      <div
        v-for="metric in accountMetrics"
        :key="metric.label"
        class="bb-tv-account-stat-card"
        :data-testid="metric.testId"
      >
        <p class="bb-tv-account-stat-value">{{ metric.value }}</p>
        <p class="bb-tv-account-stat-label">{{ metric.label }}</p>
        <p class="bb-tv-account-stat-subtitle">{{ metric.subtitle }}</p>
      </div>
    </section>

    <p class="bb-tv-account-section-label" data-testid="account-quick-actions-label">Quick Actions</p>
    <section class="bb-tv-account-actions" data-testid="account-quick-actions" aria-label="Quick actions">
      <tv-list-row
        v-for="action in quickActions"
        :key="action.label"
        class="bb-tv-account-action"
        :data-testid="action.testId"
        :aria-label="action.label"
        @click="goTo(action.to)"
      >
        <span class="material-symbols" aria-hidden="true">{{ action.icon }}</span>
        <span>{{ action.label }}</span>
      </tv-list-row>
    </section>

    <section class="bb-tv-account-permissions" data-testid="account-permissions" aria-label="Account permissions">
      <header class="bb-tv-account-permissions-header">
        <div class="bb-tv-account-permissions-title">
          <span data-testid="account-permissions-label">Account Permissions</span>
          <span v-if="isAdminOrUp" class="bb-tv-account-badge" data-testid="account-permissions-admin">Admin</span>
        </div>
        <tv-button
          variant="secondary"
          icon="logout"
          class="bb-tv-account-signout"
          data-testid="account-sign-out"
          aria-label="Sign out"
          @click="signOut"
        >
          Sign Out
        </tv-button>
      </header>

      <div class="bb-tv-account-permission-list">
        <div
          v-for="permission in permissionRows"
          :key="permission.label"
          class="bb-tv-account-permission-row"
          :data-testid="permission.testId"
        >
          <span class="material-symbols" aria-hidden="true">{{ permission.icon }}</span>
          <span class="bb-tv-account-permission-label">{{ permission.label }}</span>
          <span class="bb-tv-account-permission-value">{{ permission.value }}</span>
        </div>
      </div>
    </section>
  </div>
</template>

<script>
export default {
  asyncData({ redirect, store }) {
    if (!store.state.socketConnected) {
      return redirect('/connect')
    }
    return {}
  },
  data() {
    return {
      listeningStats: null
    }
  },
  computed: {
    user() {
      return this.$store.state.user.user || {}
    },
    serverConnectionConfig() {
      return this.$store.state.user.serverConnectionConfig || {}
    },
    libraries() {
      return this.$store.state.libraries.libraries || []
    },
    username() {
      return this.user.username || ''
    },
    displayName() {
      return this.user.name || this.user.displayName || this.formatUsername(this.username) || 'Account'
    },
    contactLine() {
      return this.user.email || this.serverConnectionConfig.address || this.username || 'Signed in'
    },
    initials() {
      const parts = this.displayName.split(/\s+/).filter(Boolean)
      const source = parts.length > 1 ? parts.map((part) => part[0]).join('') : this.displayName.slice(0, 2)
      return source.slice(0, 2).toUpperCase()
    },
    isAdminOrUp() {
      return this.$store.getters['user/getIsAdminOrUp']
    },
    memberSinceText() {
      const value = this.user.createdAt || this.user.created || this.user.addedAt
      if (!value) return 'Member'
      const date = new Date(value)
      if (Number.isNaN(date.getTime())) return 'Member'
      return `Member since ${date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`
    },
    totalItemsFinished() {
      if (Number.isFinite(this.listeningStats?.itemsFinished)) return this.listeningStats.itemsFinished
      const progress = this.user.mediaProgress || []
      return progress.filter((item) => item.isFinished).length
    },
    totalHoursListened() {
      if (Number.isFinite(this.listeningStats?.hoursListened)) return this.listeningStats.hoursListened
      if (Number.isFinite(this.listeningStats?.totalHours)) return this.listeningStats.totalHours
      if (Number.isFinite(this.listeningStats?.totalMinutes)) return Math.round(this.listeningStats.totalMinutes / 60)
      if (Number.isFinite(this.listeningStats?.totalTime)) return Math.round(this.listeningStats.totalTime / 3600)
      return 0
    },
    totalDaysListened() {
      if (Number.isFinite(this.listeningStats?.daysListened)) return this.listeningStats.daysListened
      if (Number.isFinite(this.listeningStats?.totalDays)) return this.listeningStats.totalDays
      const days = this.listeningStats?.days || {}
      if (Array.isArray(days)) return days.length
      return Object.keys(days).length
    },
    accountMetrics() {
      return [
        {
          testId: 'account-books-finished',
          value: this.$formatNumber(this.totalItemsFinished),
          label: 'Books Finished',
          subtitle: 'All time'
        },
        {
          testId: 'account-hours-listened',
          value: this.$formatNumber(this.totalHoursListened),
          label: 'Hours Listened',
          subtitle: 'Lifetime'
        },
        {
          testId: 'account-days-listened',
          value: this.$formatNumber(this.totalDaysListened),
          label: 'Days Listened',
          subtitle: this.totalHoursListened ? `Across ${this.$formatNumber(this.totalHoursListened)} hours` : 'Across all sessions'
        }
      ]
    },
    quickActions() {
      return [
        { testId: 'account-action-library', label: 'My Library', icon: 'library_books', to: '/bookshelf/library' },
        { testId: 'account-action-stats', label: 'Stats', icon: 'bar_chart', to: '/stats' },
        { testId: 'account-action-settings', label: 'Settings', icon: 'settings', to: '/settings' }
      ]
    },
    permissionRows() {
      return [
        {
          testId: 'account-permission-library',
          icon: 'library_books',
          label: 'Library Access',
          value: this.libraryAccessText
        },
        {
          testId: 'account-permission-downloads',
          icon: 'cloud_download',
          label: 'Downloads Allowed',
          value: this.user.permissions?.download ? 'Yes - local copies enabled' : 'No - streaming only'
        },
        {
          testId: 'account-permission-server',
          icon: 'lock',
          label: 'Server Permissions',
          value: this.serverPermissionText
        }
      ]
    },
    libraryAccessText() {
      const total = this.libraries.length
      const accessible = this.user.permissions?.accessAllLibraries ? total : this.user.librariesAccessible?.length || 0
      if (!total) return this.user.permissions?.accessAllLibraries ? 'Full read access' : 'No libraries loaded'
      return `${accessible} of ${total} libraries - ${this.user.permissions?.accessAllLibraries ? 'Full read access' : 'Limited access'}`
    },
    serverPermissionText() {
      if (this.isAdminOrUp) return 'Manage server settings, users, and libraries'
      const permissions = []
      if (this.user.permissions?.update) permissions.push('update')
      if (this.user.permissions?.delete) permissions.push('delete')
      return permissions.length ? `Can ${permissions.join(' and ')} library items` : 'Read-only account'
    }
  },
  methods: {
    formatUsername(value) {
      if (!value) return ''
      return value
        .split(/[._\s-]+/)
        .filter(Boolean)
        .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
        .join(' ')
    },
    goTo(path) {
      this.$router.push(path)
    },
    editProfile() {
      this.$toast.info('Profile editing is available from the server web app.')
    },
    async clearSavedSession() {
      const config = this.serverConnectionConfig
      if (!config?.id) return

      await this.$db.clearRefreshToken(config.id).catch((error) => {
        console.error('Failed to clear saved refresh token', error)
      })
      await this.$db.setServerConnectionConfig({
        ...config,
        token: null,
        refreshToken: null
      })
    },
    async signOut() {
      await this.$hapticsImpact()
      await this.clearSavedSession()
      await this.$store.dispatch('user/logout')
      this.$router.replace('/connect')
    },
    async init() {
      this.listeningStats = await this.$nativeHttp.get('/api/me/listening-stats').catch((err) => {
        console.error('Failed to load account listening stats', err)
        return {}
      })
    }
  },
  mounted() {
    this.init()
  }
}
</script>

<style scoped>
.bb-tv-account-page {
  width: 100%;
  height: 100%;
  padding: 32px 64px 64px;
  overflow: hidden;
  background: #232323;
  color: #e6edf3;
  font-family: var(--font-sans);
}

.bb-tv-account-profile {
  display: flex;
  width: 1792px;
  height: 200px;
  align-items: center;
  justify-content: space-between;
  padding: 0 40px;
  border-radius: 12px;
  background: #2f3030;
}

.bb-tv-account-profile-main {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 38px;
}

.bb-tv-account-avatar {
  display: flex;
  width: 140px;
  height: 140px;
  flex: 0 0 140px;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  background: #22d392;
  color: #10241d;
  font-size: 52px;
  font-weight: 900;
  line-height: 1;
}

.bb-tv-account-identity {
  display: flex;
  min-width: 0;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  transform: translateY(9px);
}

.bb-tv-account-identity h1 {
  margin: 0;
  color: #e5edf0;
  font-size: 36px;
  font-weight: 800;
  line-height: 40px;
}

.bb-tv-account-identity p {
  margin: 9px 0 0;
  color: #9fa8ad;
  font-size: 17px;
  font-weight: 400;
  line-height: 22px;
}

.bb-tv-account-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 10px;
  color: #9fa8ad;
  font-size: 13px;
  line-height: 18px;
}

.bb-tv-account-badge {
  display: inline-flex;
  height: 23px;
  align-items: center;
  justify-content: center;
  padding: 0 12px;
  border-radius: 4px;
  background: #22d392;
  color: #06130f;
  font-size: 11px;
  font-weight: 900;
  line-height: 14px;
  text-transform: uppercase;
}

.bb-tv-account-edit.bb-tv-button {
  width: 130px !important;
  min-width: 130px !important;
  height: 40px !important;
  min-height: 40px !important;
  padding: 0 !important;
  border-color: #566166 !important;
  border-radius: 6px !important;
  background: #383838 !important;
  color: #f1f4f5 !important;
  font-size: 12px !important;
  font-weight: 900 !important;
  text-transform: uppercase;
}

.bb-tv-account-stats {
  display: grid;
  width: 1792px;
  height: 160px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 24px;
  margin-top: 40px;
}

.bb-tv-account-stat-card {
  display: flex;
  min-width: 0;
  flex-direction: column;
  justify-content: center;
  padding: 0 28px;
  border-radius: 8px;
  background: #2f3030;
}

.bb-tv-account-stat-value {
  margin: 0;
  color: #27d99a;
  font-size: 40px;
  font-weight: 900;
  line-height: 45px;
}

.bb-tv-account-stat-label {
  margin: 10px 0 0;
  color: #e5edf0;
  font-size: 16px;
  font-weight: 800;
  line-height: 20px;
}

.bb-tv-account-stat-subtitle {
  margin: 6px 0 0;
  color: #9fa8ad;
  font-size: 13px;
  font-weight: 500;
  line-height: 17px;
}

.bb-tv-account-section-label {
  width: 1792px;
  height: 16px;
  margin: 32px 0 20px;
  color: #a0a7ad;
  font-size: 13px;
  font-weight: 800;
  line-height: 16px;
  text-transform: uppercase;
}

.bb-tv-account-actions {
  display: grid;
  width: 1792px;
  height: 80px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  overflow: hidden;
  border-radius: 8px;
  background: #2f3030;
}

.bb-tv-account-action.bb-tv-list-row {
  display: flex;
  width: 100%;
  height: 80px;
  min-height: 80px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: #e7eef1;
  font-size: 13px;
  font-weight: 800;
  line-height: 16px;
  text-align: center;
}

.bb-tv-account-action.bb-tv-list-row:not(.bb-tv-add-playlist-row) {
  border-color: transparent !important;
  background: transparent !important;
}

.bb-tv-account-action .material-symbols {
  color: #dce4e7;
  font-size: 22px;
  line-height: 22px;
}

.bb-tv-account-action.bb-tv-list-row:focus,
.bb-tv-account-action.bb-tv-list-row.webos-focused {
  background: rgba(255, 255, 255, 0.04);
  box-shadow: inset 0 0 0 3px #1ad691;
}

.bb-tv-account-permissions {
  width: 1792px;
  height: 273px;
  margin-top: 32px;
  overflow: hidden;
  border-radius: 12px;
  background: #2f3030;
}

.bb-tv-account-permissions-header {
  display: flex;
  height: 86px;
  align-items: center;
  justify-content: space-between;
  padding: 40px 40px 0 32px;
}

.bb-tv-account-permissions-title {
  display: flex;
  align-items: center;
  gap: 12px;
  color: #a0a7ad;
  font-size: 13px;
  font-weight: 900;
  line-height: 16px;
  text-transform: uppercase;
}

.bb-tv-account-signout.bb-tv-button {
  width: 124px !important;
  min-width: 124px !important;
  height: 46px !important;
  min-height: 46px !important;
  padding: 0 !important;
  border: 1px solid #ff535d !important;
  border-radius: 6px !important;
  background: transparent !important;
  color: #ff535d !important;
  font-size: 12px !important;
  font-weight: 900 !important;
  text-transform: uppercase;
}

.bb-tv-account-signout.bb-tv-button:focus,
.bb-tv-account-signout.bb-tv-button.webos-focused {
  box-shadow: 0 0 0 3px rgba(255, 83, 93, 0.95), 0 0 0 8px rgba(255, 83, 93, 0.18);
}

.bb-tv-account-permission-list {
  display: flex;
  flex-direction: column;
  gap: 0;
  margin-top: 28px;
  padding: 0 32px;
}

.bb-tv-account-permission-row {
  display: grid;
  height: 48px;
  grid-template-columns: 24px 220px minmax(0, 1fr);
  align-items: center;
  column-gap: 12px;
}

.bb-tv-account-permission-row .material-symbols {
  color: #22d392;
  font-size: 21px;
  line-height: 21px;
}

.bb-tv-account-permission-label {
  color: #e4eaed;
  font-size: 14px;
  font-weight: 800;
  line-height: 18px;
}

.bb-tv-account-permission-value {
  min-width: 0;
  overflow: hidden;
  color: #9fa8ad;
  font-size: 14px;
  font-weight: 500;
  line-height: 18px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>

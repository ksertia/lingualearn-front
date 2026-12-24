<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useApiService } from '~/services/api';
import type { UserSessionItem, SessionDeviceInfo } from '~/types/auth'

const { t, locale } = useI18n()

const sessions = ref<UserSessionItem[]>([])
const isLoading = ref(true)
const error = ref<string | null>(null)
const apiService = useApiService();

const search = ref('')
const statusFilter = ref<'all' | 'active' | 'expired'>('all')
const currentPage = ref(1)
const itemsPerPage = 5

const fetchSessions = async () => {
  isLoading.value = true
  error.value = null
  try {
    // ✅ Utilisation de l'instance importée "apiService" (en minuscule)
    const res = await apiService.getSessions()
    if (res.success && res.data) {
      const allSessions: UserSessionItem[] = []
      if (res.data.current) allSessions.push(res.data.current)
      if (Array.isArray(res.data.history)) {
        const historyFiltered = res.data.history.filter(
          h => h.id !== res.data.current?.id
        )
        allSessions.push(...historyFiltered)
      }
      sessions.value = allSessions
    }
  } catch (err: any) {
    error.value = err?.data?.message || err?.message || 'Impossible de récupérer les sessions'
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
  fetchSessions()
})

// ✅ Typage corrigé avec "SessionDeviceInfo"
const formatDevice = (device: SessionDeviceInfo) => {
  if (device.deviceName) return device.deviceName
  const ua = device.userAgent || ''

  let browser = 'Navigateur inconnu'
  if (ua.includes('Firefox')) browser = 'Firefox'
  else if (ua.includes('Edg')) browser = 'Edge'
  else if (ua.includes('Chrome')) browser = 'Chrome'
  else if (ua.includes('Safari')) browser = 'Safari'

  let os = device.platform || ''
  if (!os) {
    if (ua.includes('Android')) os = 'Android'
    else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS'
    else if (ua.includes('Windows')) os = 'Windows'
    else if (ua.includes('Mac OS')) os = 'macOS'
    else if (ua.includes('Linux')) os = 'Linux'
  }

  return os ? `${browser} / ${os}` : browser
}

const filteredSessions = computed(() =>
  sessions.value.filter(session => {
    const q = search.value.toLowerCase()
    const deviceLabel = formatDevice(session.device).toLowerCase()
    const matchSearch =
      session.ipAddress.toLowerCase().includes(q) ||
      deviceLabel.includes(q) ||
      (session.device.userAgent || '').toLowerCase().includes(q)

    const matchStatus =
      statusFilter.value === 'all'
        ? true
        : statusFilter.value === 'active'
          ? !session.isExpired
          : session.isExpired

    return matchSearch && matchStatus
  })
)

const totalPages = computed(() => Math.ceil(filteredSessions.value.length / itemsPerPage))
const paginatedSessions = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage
  return filteredSessions.value.slice(start, start + itemsPerPage)
})

const resetPagination = () => {
  currentPage.value = 1
}

const formatDate = (d: string) => {
  if (!d) return '-'
  return new Date(d).toLocaleString(locale.value || 'fr-FR', {
    dateStyle: 'short',
    timeStyle: 'medium'
  })
}

const activeCount = computed(() => sessions.value.filter(s => !s.isExpired).length)
const expiredCount = computed(() => sessions.value.filter(s => s.isExpired).length)
</script>


<template>
  <div class="s-card">
    <!-- Header -->
    <div class="s-card-header">
      <div class="s-card-icon s-card-icon--blue">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
      </div>
      <div class="flex-1">
        <h2 class="s-card-title">{{ t('sessions.title', 'Historique des sessions') }}</h2>
        <p class="s-card-desc">{{ t('sessions.description', 'Appareils connectés et activité récente de votre compte') }}</p>
      </div>
      <!-- Stats pills -->
      <div class="s-header-pills">
        <span class="s-pill s-pill--green">{{ activeCount }} {{ t('sessions.active', 'Actives') }}</span>
        <span class="s-pill s-pill--red">{{ expiredCount }} {{ t('sessions.expired', 'Expirées') }}</span>
      </div>
    </div>

    <!-- Body -->
    <div class="s-card-body">
      <!-- Filters -->
      <div class="s-filters">
        <div class="s-search-wrap">
          <svg class="s-search-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0" />
          </svg>
          <input
            v-model="search"
            @input="resetPagination"
            type="text"
            :placeholder="t('sessions.search', 'Rechercher par IP ou appareil...')"
            class="s-search"
          />
        </div>
        <select v-model="statusFilter" @change="resetPagination" class="s-select">
          <option value="all">{{ t('sessions.allStatuses', 'Tous les statuts') }}</option>
          <option value="active">{{ t('sessions.activeStatus', 'Actives') }}</option>
          <option value="expired">{{ t('sessions.expiredStatus', 'Expirées') }}</option>
        </select>
      </div>

      <!-- État de chargement -->
      <div v-if="isLoading" class="s-empty">
        <p>{{ t('common.loading', 'Chargement des sessions...') }}</p>
      </div>

      <!-- État d'erreur -->
      <div v-else-if="error" class="s-empty" style="color: #DC2626;">
        <p>{{ error }}</p>
        <button class="s-page-btn" @click="fetchSessions">{{ t('common.retry', 'Réessayer') }}</button>
      </div>

      <!-- Table -->
      <div v-else class="s-table-wrap">
        <table class="s-table">
          <thead>
            <tr>
              <th>{{ t('sessions.device', 'Appareil') }}</th>
              <th>{{ t('sessions.ip', 'Adresse IP') }}</th>
              <th>{{ t('sessions.status', 'Statut') }}</th>
              <th>{{ t('sessions.lastActivity', 'Dernière activité') }}</th>
              <th>{{ t('sessions.createdAt', 'Connexion') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="session in paginatedSessions" :key="session.id" class="s-row">
              <td>
                <div style="display: flex; align-items: center; gap: 8px;">
                  <p class="s-cell-name">{{ formatDevice(session.device) }}</p>
                  <span v-if="session.isCurrent" class="s-badge-current">
                    {{ t('sessions.current', 'Actuelle') }}
                  </span>
                </div>
                <p class="s-cell-sub" :title="session.device.userAgent">
                  {{ session.device.userAgent?.slice(0, 45) }}{{ (session.device.userAgent?.length || 0) > 45 ? '...' : '' }}
                </p>
              </td>
              <td>
                <p class="s-cell-mono">{{ session.ipAddress }}</p>
                <p v-if="session.device.platform" class="s-cell-sub">{{ session.device.platform }}</p>
              </td>
              <td>
                <span class="s-status" :class="!session.isExpired ? 's-status--ok' : 's-status--fail'">
                  <span class="s-status-dot"></span>
                  {{ !session.isExpired ? t('sessions.activeStatus', 'Active') : t('sessions.expiredStatus', 'Expirée') }}
                </span>
              </td>
              <td class="s-cell-date">{{ formatDate(session.lastActivity) }}</td>
              <td class="s-cell-date">{{ formatDate(session.createdAt) }}</td>
            </tr>
          </tbody>
        </table>

        <div v-if="filteredSessions.length === 0" class="s-empty">
          <svg class="w-8 h-8" style="color:#D1D5DB" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2" />
          </svg>
          <p>{{ t('sessions.none', 'Aucune session trouvée') }}</p>
        </div>
      </div>

      <!-- Pagination -->
      <div v-if="!isLoading && totalPages > 1" class="s-pagination">
        <span class="s-page-info">{{ t('sessions.page', 'Page') }} {{ currentPage }} / {{ totalPages }}</span>
        <div class="s-page-btns">
          <button class="s-page-btn" :disabled="currentPage === 1" @click="currentPage--">{{ t('sessions.previous', 'Précédent') }}</button>
          <button class="s-page-btn" :disabled="currentPage === totalPages" @click="currentPage++">{{ t('sessions.next', 'Suivant') }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>

.s-badge-current {
  font-size: 10.5px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 6px;
  background: #DBEAFE;
  color: #1D4ED8;
}


.s-card {
  background: #FFFFFF;
  border-radius: 14px;
  overflow: hidden;
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,0.9),
    0 1px 2px rgba(0,0,0,0.05),
    0 3px 10px rgba(0,0,0,0.05),
    0 0 0 1px rgba(17,24,39,0.05);
}

.s-card-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 24px;
  border-bottom: 1px solid #F3F4F6;
}

.s-card-icon {
  width: 34px; height: 34px;
  border-radius: 9px;
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
}

.s-card-icon--blue { background: rgba(59,130,246,0.10); color: #2563EB; }

.s-card-title { font-size: 13.5px; font-weight: 600; color: #111827; line-height: 1.3; }
.s-card-desc  { font-size: 12px; color: #9CA3AF; margin-top: 1px; }
.s-card-body  { padding: 20px 24px 24px; }

.s-header-pills { display: flex; gap: 6px; margin-left: auto; }

.s-pill {
  font-size: 11.5px;
  font-weight: 500;
  padding: 3px 10px;
  border-radius: 100px;
}

.s-pill--green { background: #DCFCE7; color: #15803D; }
.s-pill--red   { background: #FEE2E2; color: #DC2626; }

/* Filters */
.s-filters {
  display: flex;
  gap: 10px;
  margin-bottom: 16px;
}

.s-search-wrap {
  flex: 1;
  position: relative;
}

.s-search-icon {
  position: absolute;
  left: 10px;
  top: 50%;
  transform: translateY(-50%);
  width: 14px;
  height: 14px;
  color: #9CA3AF;
  pointer-events: none;
}

.s-search {
  width: 100%;
  height: 36px;
  padding: 0 12px 0 32px;
  font-size: 13px;
  color: #111827;
  background: #F9FAFB;
  border: 1px solid #E5E7EB;
  border-radius: 8px;
  outline: none;
  transition: border-color 0.12s, box-shadow 0.12s;
}

.s-search:focus {
  background: white;
  border-color: #16A34A;
  box-shadow: 0 0 0 3px rgba(22,163,74,0.10);
}

.s-select {
  height: 36px;
  padding: 0 10px;
  font-size: 13px;
  color: #374151;
  background: #F9FAFB;
  border: 1px solid #E5E7EB;
  border-radius: 8px;
  outline: none;
  cursor: pointer;
  transition: border-color 0.12s;
}

.s-select:focus { border-color: #16A34A; }

/* Table */
.s-table-wrap { overflow-x: auto; }

.s-table {
  width: 100%;
  border-collapse: collapse;
}

.s-table thead tr {
  border-bottom: 1px solid #F3F4F6;
}

.s-table th {
  text-align: left;
  padding: 9px 12px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #9CA3AF;
}

.s-row { border-bottom: 1px solid #F9FAFB; transition: background 0.1s; }
.s-row:hover { background: #FAFAFA; }
.s-row:last-child { border-bottom: none; }

.s-table td { padding: 10px 12px; vertical-align: middle; }

.s-cell-name { font-size: 13px; font-weight: 500; color: #111827; line-height: 1.3; }
.s-cell-sub  { font-size: 11px; color: #9CA3AF; margin-top: 1px; }
.s-cell-mono { font-size: 12px; font-family: 'Menlo', monospace; color: #374151; }
.s-cell-text { font-size: 13px; color: #6B7280; }
.s-cell-date { font-size: 12px; color: #9CA3AF; white-space: nowrap; }

/* Status */
.s-status {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11.5px;
  font-weight: 500;
  padding: 3px 9px;
  border-radius: 100px;
}

.s-status--ok   { background: #DCFCE7; color: #15803D; }
.s-status--fail { background: #FEE2E2; color: #DC2626; }

.s-status-dot {
  width: 5px; height: 5px;
  border-radius: 50%;
  background: currentColor;
  flex-shrink: 0;
}

/* Empty */
.s-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 40px 0;
  color: #9CA3AF;
  font-size: 13px;
}

/* Pagination */
.s-pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid #F3F4F6;
}

.s-page-info { font-size: 12px; color: #9CA3AF; }

.s-page-btns { display: flex; gap: 6px; }

.s-page-btn {
  height: 30px;
  padding: 0 12px;
  font-size: 12px;
  font-weight: 500;
  color: #374151;
  background: #F3F4F6;
  border: none;
  border-radius: 7px;
  cursor: pointer;
  transition: background 0.12s;
}

.s-page-btn:hover:not(:disabled) { background: #E5E7EB; }
.s-page-btn:disabled { opacity: 0.4; cursor: not-allowed; }
</style>

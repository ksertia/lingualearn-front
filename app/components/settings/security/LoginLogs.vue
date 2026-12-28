<script setup lang="ts">
import { ref, computed, watch, onMounted, nextTick } from 'vue'
import { useApiService } from '~/services/api';
import type { UserSessionItem, SessionDeviceInfo } from '~/types/auth'

const { t, locale } = useI18n()

// Session renvoyée par la route admin : l'utilisateur peut arriver sous l'une de ces formes
type AdminSession = UserSessionItem & {
  userId?: string
  user?: { id?: string; email?: string }
}

const sessions = ref<AdminSession[]>([])
const isLoading = ref(true)
const error = ref<string | null>(null)
const apiService = useApiService();

const search = ref('')
const statusFilter = ref<'all' | 'active' | 'expired'>( 'all')
const currentPage = ref(1)
const itemsPerPage = 20
const totalPages = ref(1)

const getUserId = (session: AdminSession) => session.userId || session.user?.id || ''

const disconnectingId = ref<string | null>(null)
const actionError = ref<string | null>(null)
const pendingSession = ref<AdminSession | null>(null)
const dialogRef = ref<HTMLDialogElement | null>(null)

// silent = true : on actualise la liste sans réafficher l'écran de chargement
const fetchSessions = async (silent = false) => {
  isLoading.value = !silent
  error.value = null
  const page = currentPage.value
  try {
    const res: any = await apiService.getSessions(page, itemsPerPage)
    if (!res?.success) {
      error.value = res?.message || 'Impossible de récupérer les sessions'
      return
    }
    // Une réponse arrivée après un changement de page est ignorée
    if (page !== currentPage.value) return

    const data = res.data
    const list = Array.isArray(data) ? data : data?.sessions ?? data?.items ?? data?.data ?? data?.history
    if (!Array.isArray(list)) {
      error.value = 'Format de réponse inattendu'
      return
    }
    sessions.value = list

    const meta = res.meta ?? res.pagination ?? data?.meta ?? data?.pagination ?? data ?? {}
    const total = Number(meta.total ?? meta.totalItems)
    totalPages.value = Number(meta.totalPages)
      || (total ? Math.ceil(total / itemsPerPage) : 0)
      // Sans total : on propose la page suivante tant que la page est pleine
      || (list.length === itemsPerPage ? page + 1 : page)

    // La page demandée n'existe plus (dernière session supprimée) : on recule
    if (list.length === 0 && page > 1) currentPage.value = page - 1
  } catch (err: any) {
    error.value = err?.data?.message || err?.message || 'Impossible de récupérer les sessions'
  } finally {
    isLoading.value = false
  }
}

watch(currentPage, () => fetchSessions())

onMounted(() => {
  fetchSessions()
})

// Ouvre la fenêtre de confirmation
const askDisconnect = async (session: AdminSession) => {
  if (!getUserId(session) || session.isCurrent || disconnectingId.value) return
  actionError.value = null
  pendingSession.value = session
  await nextTick()
  dialogRef.value?.showModal()
}

const closeDialog = () => {
  if (disconnectingId.value) return // pas de fermeture pendant l'appel
  dialogRef.value?.close()
  pendingSession.value = null
  actionError.value = null
}

// Déconnecter un appareil à distance
const confirmDisconnect = async () => {
  const session = pendingSession.value
  if (!session || disconnectingId.value) return

  disconnectingId.value = session.id
  actionError.value = null
  const fallback = t('sessions.disconnectError', 'Impossible de déconnecter cet appareil')
  try {
    const res = await apiService.deconnectSessions(getUserId(session), session.id)
    if (res && !res.success) {
      actionError.value = fallback
      return
    }
    disconnectingId.value = null
    closeDialog()
    await fetchSessions(true)
  } catch (err: any) {
    actionError.value = err?.data?.message || err?.message || fallback
  } finally {
    disconnectingId.value = null
  }
}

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
        <p class="s-card-desc">{{ t('sessions.description', 'Appareils connectés et activité récente des utilisateurs') }}</p>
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
            type="text"
            :placeholder="t('sessions.search', 'Rechercher par IP ou appareil...')"
            class="s-search"
          />
        </div>
        <select v-model="statusFilter" class="s-select">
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
        <button class="s-page-btn" @click="fetchSessions()">{{ t('common.retry', 'Réessayer') }}</button>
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
              <th>{{ t('sessions.actions', 'Actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="session in filteredSessions" :key="session.id" class="s-row">
              <td>
                <div style="display: flex; align-items: center; gap: 8px;">
                  <p class="s-cell-name">{{ formatDevice(session.device) }}</p>
                  <span v-if="session.isCurrent" class="s-badge-current">
                    {{ t('sessions.current', 'Actuelle') }}
                  </span>
                </div>
                <p v-if="session.user?.email" class="s-cell-sub">{{ session.user.email }}</p>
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
              <td>
                <button
                  v-if="!session.isCurrent && !session.isExpired && getUserId(session)"
                  type="button"
                  class="s-disconnect-btn"
                  :disabled="disconnectingId !== null"
                  @click="askDisconnect(session)"
                >
                  {{ t('sessions.disconnect', 'Déconnecter') }}
                </button>
              </td>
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

    <!-- Fenêtre de confirmation -->
    <Teleport to="body">
      <dialog
        v-if="pendingSession"
        ref="dialogRef"
        class="s-modal"
        aria-labelledby="s-modal-title"
        @cancel.prevent="closeDialog"
        @click.self="closeDialog"
      >
        <div class="s-modal-content">
          <div class="s-modal-icon">
            <svg width="22" height="22" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </div>

          <h3 id="s-modal-title" class="s-modal-title">
            {{ t('sessions.confirmTitle', 'Déconnecter cet appareil ?') }}
          </h3>
          <p class="s-modal-text">
            {{ t('sessions.confirmText', 'La session sera fermée et une nouvelle connexion sera nécessaire sur cet appareil.') }}
          </p>

          <div class="s-modal-device">
            <p class="s-cell-name">{{ formatDevice(pendingSession.device) }}</p>
            <p v-if="pendingSession.user?.email" class="s-modal-meta">{{ pendingSession.user.email }}</p>
            <p class="s-modal-meta">{{ t('sessions.ip', 'Adresse IP') }} : {{ pendingSession.ipAddress }}</p>
            <p class="s-modal-meta">{{ t('sessions.lastActivity', 'Dernière activité') }} : {{ formatDate(pendingSession.lastActivity) }}</p>
          </div>

          <p v-if="actionError" class="s-action-error" role="alert">{{ actionError }}</p>

          <div class="s-modal-actions">
            <button type="button" class="s-modal-btn" autofocus :disabled="disconnectingId !== null" @click="closeDialog">
              {{ t('common.cancel', 'Annuler') }}
            </button>
            <button type="button" class="s-modal-btn s-modal-btn--danger" :disabled="disconnectingId !== null" @click="confirmDisconnect">
              {{ disconnectingId
                ? t('sessions.disconnecting', 'Déconnexion...')
                : t('sessions.disconnect', 'Déconnecter') }}
            </button>
          </div>
        </div>
      </dialog>
    </Teleport>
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

/* Déconnexion */
.s-disconnect-btn {
  height: 28px;
  padding: 0 10px;
  font-size: 12px;
  font-weight: 500;
  color: #DC2626;
  background: #FEE2E2;
  border: none;
  border-radius: 7px;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.12s;
}

.s-disconnect-btn:hover:not(:disabled) { background: #FECACA; }
.s-disconnect-btn:disabled { opacity: 0.4; cursor: not-allowed; }

.s-action-error { font-size: 12px; color: #DC2626; margin-bottom: 12px; }

/* Fenêtre de confirmation */
.s-modal {
  position: fixed;
  inset: 0;
  margin: auto;
  width: min(400px, calc(100vw - 32px));
  padding: 0;
  border: none;
  border-radius: 16px;
  background: #FFFFFF;
  box-shadow: 0 20px 50px rgba(0,0,0,0.20);
}
.s-modal[open] { animation: s-modal-in 0.16s ease-out; }
.s-modal::backdrop { background: rgba(17,24,39,0.45); backdrop-filter: blur(2px); }

@keyframes s-modal-in {
  from { opacity: 0; transform: translateY(8px) scale(0.97); }
  to   { opacity: 1; transform: none; }
}

.s-modal-content { padding: 24px; text-align: center; }
.s-modal-icon {
  width: 46px; height: 46px;
  margin: 0 auto 14px;
  border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  background: #FEE2E2; color: #DC2626;
}
.s-modal-title { font-size: 16px; font-weight: 600; color: #111827; }
.s-modal-text  { font-size: 13px; color: #6B7280; margin-top: 6px; line-height: 1.5; }
.s-modal-device {
  margin: 16px 0;
  padding: 12px 14px;
  text-align: left;
  background: #F9FAFB;
  border: 1px solid #E5E7EB;
  border-radius: 10px;
}
.s-modal-meta { font-size: 12px; color: #6B7280; margin-top: 3px; overflow-wrap: anywhere; }
.s-modal-actions { display: flex; gap: 10px; }
.s-modal-btn {
  flex: 1;
  height: 38px;
  font-size: 13px;
  font-weight: 500;
  color: #374151;
  background: #F3F4F6;
  border: none;
  border-radius: 9px;
  cursor: pointer;
}
.s-modal-btn:hover:not(:disabled) { background: #E5E7EB; }
.s-modal-btn--danger { color: #FFFFFF; background: #DC2626; }
.s-modal-btn--danger:hover:not(:disabled) { background: #B91C1C; }
.s-modal-btn:disabled { opacity: 0.6; cursor: not-allowed; }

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

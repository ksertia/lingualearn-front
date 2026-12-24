<template>
  <div class="profil-container">
    <!-- Barre d'actions supérieure -->
    <div class="profil-topbar">
      <button type="button" class="btn-back" @click="router.back()">
        <svg class="btn-ico" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
        <span>{{ t('profile.actions.back') }}</span>
      </button>

      <button type="button" class="btn-save" :disabled="isSaving || isLoading" @click="saveProfile">
        <span v-if="isSaving">{{ t('profile.actions.saving') }}</span>
        <span v-else>{{ t('profile.actions.save') }}</span>
      </button>
    </div>

    <!-- Message de confirmation ou d'erreur -->
    <div v-if="feedback.message" :class="['feedback-banner', feedback.type]" role="status">
      {{ feedback.message }}
    </div>
    <div>
    <div class="profil-grid">
      <!-- Carte 1 : Identité (Lecture seule) -->

        <div class="avatar-wrapper">
          <img
            v-if="authStore.user?.profile?.avatarUrl"
            :src="authStore.user.profile.avatarUrl"
            :alt="t('profile.avatarAlt')"
            class="avatar-img"
          />
          <span v-else class="avatar-initial">
            {{ authStore.fullname?.charAt(0) || form.username?.charAt(0) || 'A' }}
          </span>
        </div>


          <h2 class="profil-name">{{ authStore.fullname }}</h2>
          <span class="role-badge">{{ roleLabel }}</span>
          <p class="profil-email">{{ form.email }}</p>
        </div>
      </div>

      <!-- Carte 2 : Informations modifiables -->
      <form class="profil-card" @submit.prevent="saveProfile">
        <h3 class="card-title">{{ t('profile.accountInfo.title') }}</h3>
        <p class="card-subtitle">{{ t('profile.accountInfo.subtitle') }}</p>

        <div v-if="isLoading" class="loading-text">
          {{ t('profile.loading') }}
        </div>

        <div v-else class="form-grid">
          <div class="form-group">
            <label for="username">{{ t('profile.fields.username') }}</label>
            <input
              id="username"
              v-model="form.username"
              type="text"
              class="form-input"
              autocomplete="username"
              required
            />
          </div>

          <div class="form-group">
            <label for="email">{{ t('profile.fields.email') }}</label>
            <input
              id="email"
              v-model="form.email"
              type="email"
              class="form-input"
              autocomplete="email"
              required
            />
          </div>
        </div>
      </form>
    </div>
</template>



<script setup>
import { useApiService } from '~/services/api'

const { t } = useI18n()
const authStore = useAuthStore()
const apiService = useApiService()
const router = useRouter()

const isLoading = ref(true)
const isSaving = ref(false)

const feedback = reactive({
  type: '',
  message: ''
})

const form = reactive({
  username: '',
  email: ''
})

const roleLabel = computed(() => {
  switch (authStore.user?.accountType) {
    case 'admin':
      return t('profile.roles.admin')
    case 'plateform_manager':
      return t('profile.roles.manager')
    case 'teacher':
      return t('profile.roles.trainer')
    case 'learner':
    case 'sub_account_learner':
      return t('profile.roles.learner')
    default:
      return authStore.user?.accountType || t('profile.roles.user')
  }
})

const fillForm = (user) => {
  if (!user) return
  form.username =
    user.username ||
    user.profile?.username ||
    user.name ||
    user.profile?.firstName ||
    ''
  form.email = user.email || ''
}

onMounted(async () => {
  if (authStore.user && (authStore.user.username || authStore.user.email)) {
    fillForm(authStore.user)
    isLoading.value = false
    return
  }

  try {
    if (authStore.token) {
      apiService.setAccessToken(authStore.token)
    }

    const res = await apiService.getMe()
    const freshUser = res?.data?.user

    if (freshUser) {
      if (authStore.setUser) authStore.setUser(freshUser)
      else authStore.user = freshUser
      fillForm(freshUser)
    }
  } catch (error) {
    showFeedback('error', t('profile.messages.loadError'))
  } finally {
    isLoading.value = false
  }
})

const showFeedback = (type, message) => {
  feedback.type = type
  feedback.message = message
  setTimeout(() => { feedback.message = '' }, 4000)
}

const saveProfile = async () => {
  isSaving.value = true
  try {
    const body = {}
    const currentUser = authStore.user

    if (form.username && form.username !== currentUser?.username) {
      body.username = form.username.trim()
    }
    if (form.email && form.email !== currentUser?.email) {
      body.email = form.email.trim()
    }

    if (Object.keys(body).length === 0) {
      isSaving.value = false
      return showFeedback('success', t('profile.messages.noChanges'))
    }

    await apiService.api('/v1/users/me', {
      method: 'PUT',
      body
    })

    const refreshed = await apiService.getMe()
    if (refreshed?.data?.user) {
      if (authStore.setUser) authStore.setUser(refreshed.data.user)
      else authStore.user = refreshed.data.user
      fillForm(refreshed.data.user)
    }

    showFeedback('success', t('profile.messages.saveSuccess'))
  } catch (error) {
    showFeedback('error', error?.data?.message || t('profile.messages.saveError'))
  } finally {
    isSaving.value = false
  }
}
</script>

<style scoped>
.profil-container {
  width: 100%;
  max-width: 960px;
  margin: 0 auto;
  padding: clamp(16px, 3vw, 28px);
  box-sizing: border-box;
}

/* ── Barre supérieure ───────────────────────── */
.profil-topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: clamp(16px, 2.5vw, 22px);
}

.btn-back,
.btn-save {
  min-height: 38px;
  padding: 8px 16px;
  font-size: 13px;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.15s, opacity 0.15s;
  white-space: nowrap;
}

.btn-back {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-weight: 500;
  color: var(--app-text, #374151);
  background: var(--app-sidebar, #ffffff);
  border: 1px solid var(--app-border, #DFE0E6);
}
.btn-back:hover {
  background: var(--app-border, #E8E9EF);
}

.btn-ico {
  width: 15px;
  height: 15px;
  flex-shrink: 0;
}

.btn-save {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  color: #ffffff;
  background: #166534;
  border: none;
}
.btn-save:hover:not(:disabled) {
  background: #15803d;
}
.btn-save:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* Très petits écrans (< 380px) : boutons empilés */
@media (max-width: 380px) {
  .profil-topbar {
    flex-direction: column-reverse;
    align-items: stretch;
  }
}

/* ── Notification ───────────────────────────── */
.feedback-banner {
  padding: 11px 14px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
  margin-bottom: 18px;
  line-height: 1.4;
}
.feedback-banner.success {
  background: rgba(16, 185, 129, 0.12);
  color: #10B981;
  border: 1px solid rgba(16, 185, 129, 0.25);
}
.feedback-banner.error {
  background: rgba(239, 68, 68, 0.12);
  color: #EF4444;
  border: 1px solid rgba(239, 68, 68, 0.25);
}

/* ── Grille principale ──────────────────────── */
.profil-grid {
  display: grid;
  grid-template-columns: 250px minmax(0, 1fr);
  gap: clamp(16px, 2.5vw, 22px);
  align-items: start;
}

/* ── Cartes ─────────────────────────────────── */
.profil-card {
  background: var(--app-sidebar, #ffffff);
  border: 1px solid var(--app-border, #DFE0E6);
  border-radius: 12px;
  padding: clamp(16px, 2.5vw, 22px);
  min-width: 0;
}

/* Carte identité : colonne centrée sur desktop */
.profil-identity {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 12px;
}

.identity-meta {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 0;
  width: 100%;
}

.avatar-wrapper {
  width: 76px;
  height: 76px;
  border-radius: 50%;
  background: linear-gradient(135deg, #16A34A, #065F46);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  flex-shrink: 0;
}

.avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.avatar-initial {
  font-size: 26px;
  font-weight: 700;
  color: #ffffff;
}

.profil-name {
  font-size: 15px;
  font-weight: 600;
  color: var(--app-text, #111827);
  margin: 0 0 6px;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.role-badge {
  display: inline-block;
  font-size: 11px;
  font-weight: 600;
  padding: 3px 10px;
  border-radius: 100px;
  background: rgba(16, 185, 129, 0.12);
  color: #16A34A;
  margin-bottom: 8px;
}

.profil-email {
  font-size: 12px;
  color: var(--app-muted, #6B7280);
  margin: 0;
  word-break: break-word;
  max-width: 100%;
}

/* Tablette & Mobile (< 768px) : grille 1 colonne et identité horizontale */
@media (max-width: 768px) {
  .profil-grid {
    grid-template-columns: 1fr;
  }

  .profil-identity {
    flex-direction: row;
    text-align: left;
    gap: 16px;
  }

  .identity-meta {
    align-items: flex-start;
  }

  .avatar-wrapper {
    width: 60px;
    height: 60px;
  }

  .avatar-initial {
    font-size: 22px;
  }
}

/* Très petit mobile (< 420px) : identité recentrée */
@media (max-width: 420px) {
  .profil-identity {
    flex-direction: column;
    text-align: center;
  }

  .identity-meta {
    align-items: center;
  }
}

/* ── Formulaire ─────────────────────────────── */
.card-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--app-text, #111827);
  margin: 0 0 4px;
}

.card-subtitle {
  font-size: 12.5px;
color: var(--app-muted, #6B7280);
margin: 0 0 18px;
line-height: 1.4;
}
.loading-text {
font-size: 13px;
color: var(--app-muted, #6B7280);
padding: 12px 0;
}
.form-grid {
display: grid;
grid-template-columns: repeat(2, minmax(0, 1fr));
gap: 16px;
}
@media (max-width: 640px) {
.form-grid {
grid-template-columns: 1fr;
gap: 14px;
}
}
.form-group {
display: flex;
flex-direction: column;
gap: 6px;
min-width: 0;
}
.form-group label {
font-size: 12.5px;
font-weight: 500;
color: var(--app-text, #374151);
}
.form-input {
width: 100%;
min-height: 40px;
padding: 9px 12px;
font-size: 13.5px;
color: var(--app-text, #111827);
background: var(--app-bg, #F4F6F9);
border: 1px solid var(--app-border, #DFE0E6);
border-radius: 8px;
box-sizing: border-box;
transition: border-color 0.15s, box-shadow 0.15s;
}
/* Évite le zoom automatique sur iPhone/iPad lors du focus */
@media (max-width: 640px) {
.form-input {
font-size: 16px;
}
}
.form-input:focus {
outline: none;
border-color: #16A34A;
box-shadow: 0 0 0 3px rgba(22, 163, 74, 0.12);
}
</style>

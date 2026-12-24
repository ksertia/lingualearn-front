<template>
  <div class="profil-container">
    <!-- Barre d'actions supérieure -->
    <div class="profil-topbar">
      <button type="button" class="btn-back" @click="router.back()">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
        <span>Retour</span>
      </button>

      <button type="button" class="btn-save" :disabled="isSaving || isLoading" @click="saveProfile">
        <span v-if="isSaving">Enregistrement...</span>
        <span v-else>Sauvegarder</span>
      </button>
    </div>

    <!-- Message de confirmation ou d'erreur -->
    <div v-if="feedback.message" :class="['feedback-banner', feedback.type]">
      {{ feedback.message }}
    </div>

    <div class="profil-grid">
      <!-- Carte 1 : Identité (Lecture seule) -->
      <div class="profil-card profil-card--center">
        <div class="avatar-wrapper">
          <img
            v-if="authStore.user?.profile?.avatarUrl"
            :src="authStore.user.profile.avatarUrl"
            alt="Avatar"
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

      <!-- Carte 2 : Informations modifiables -->
      <form class="profil-card" @submit.prevent="saveProfile">
        <h3 class="card-title">Informations du compte</h3>
        <p class="card-subtitle">Modifiez votre nom d'utilisateur ou votre adresse e-mail.</p>

        <div v-if="isLoading" class="loading-text">
          Chargement des informations...
        </div>

        <div v-else class="form-grid">
          <div class="form-group">
            <label for="username">Nom d'utilisateur</label>
            <input
              id="username"
              v-model="form.username"
              type="text"
              class="form-input"
              required
            />
          </div>

          <div class="form-group">
            <label for="email">Adresse e-mail</label>
            <input
              id="email"
              v-model="form.email"
              type="email"
              class="form-input"
              required
            />
          </div>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { useApiService } from '~/services/api'

definePageMeta({
  layout: 'admin'
})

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
      return 'Administrateur'
    case 'plateform_manager':
      return 'Gestionnaire'
    case 'teacher':
      return 'Formateur'
    default:
      return authStore.user?.accountType || 'Utilisateur'
  }
})

const fillForm = (user) => {
  if (!user) return
  console.log('Réponse exacte de getMe :', user) // À retirer une fois vérifié

  form.username =
    user.username ||
    user.profile?.username ||
    user.name ||
    user.profile?.firstName ||
    ''

  form.email = user.email || ''
}


// 1. Chargement via apiService.getMe()
onMounted(async () => {
  if (authStore.user) {
    fillForm(authStore.user)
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
    showFeedback('error', 'Impossible de charger les informations du profil.')
  } finally {
    isLoading.value = false
  }
})

const showFeedback = (type, message) => {
  feedback.type = type
  feedback.message = message
  setTimeout(() => { feedback.message = '' }, 4000)
}

// 2. Sauvegarde (uniquement username et email)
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

    // Si rien n'a été modifié, inutile d'appeler l'API
    if (Object.keys(body).length === 0) {
      isSaving.value = false
      return showFeedback('success', 'Aucune modification détectée.')
    }

    await apiService.api('/v1/users/me', {
      method: 'PUT', // Teste aussi 'PATCH' si PUT plante côté serveur
      body
    })

    const refreshed = await apiService.getMe()
    if (refreshed?.data?.user) {
      if (authStore.setUser) authStore.setUser(refreshed.data.user)
      else authStore.user = refreshed.data.user
      fillForm(refreshed.data.user)
    }

    showFeedback('success', 'Profil mis à jour avec succès.')
  } catch (error) {
    showFeedback('error', error?.data?.message || 'Erreur serveur lors de la mise à jour.')
  } finally {
    isSaving.value = false
  }
}

</script>

<style scoped>
.profil-container {
  max-width: 880px;
  margin: 0 auto;
  padding: 24px 28px;
}

.profil-topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.btn-back {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  font-size: 13px;
  font-weight: 500;
  color: var(--app-text);
  background: var(--app-sidebar);
  border: 1px solid var(--app-border);
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.15s;
}
.btn-back:hover {
  background: var(--app-border);
}

.btn-save {
  padding: 8px 18px;
  font-size: 13px;
  font-weight: 600;
  color: #ffffff;
  background: #166534;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.15s;
}
.btn-save:hover:not(:disabled) {
  background: #15803d;
}
.btn-save:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.feedback-banner {
  padding: 10px 14px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
  margin-bottom: 18px;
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

.profil-grid {
  display: grid;
  grid-template-columns: 240px 1fr;
  gap: 20px;
  align-items: start;
}

@media (max-width: 768px) {
  .profil-grid {
    grid-template-columns: 1fr;
  }
}

.profil-card {
  background: var(--app-sidebar);
  border: 1px solid var(--app-border);
  border-radius: 12px;
  padding: 20px;
}

.profil-card--center {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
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
  margin-bottom: 12px;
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
  color: var(--app-text);
  margin: 0 0 6px;
}

.role-badge {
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
  color: var(--app-muted);
  margin: 0;
  word-break: break-all;
}

.card-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--app-text);
  margin: 0 0 4px;
}

.card-subtitle {
  font-size: 12px;
  color: var(--app-muted);
  margin: 0 0 18px;
}

.loading-text {
  font-size: 13px;
  color: var(--app-muted);
  padding: 12px 0;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

@media (max-width: 600px) {
  .form-grid {
    grid-template-columns: 1fr;
  }
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.form-group label {
  font-size: 12px;
  font-weight: 500;
  color: var(--app-text);
}

.form-input {
  padding: 8px 12px;
  font-size: 13px;
  color: var(--app-text);
  background: var(--app-bg);
  border: 1px solid var(--app-border);
  border-radius: 8px;
  transition: border-color 0.15s;
}

.form-input:focus {
  outline: none;
  border-color: #16A34A;
}
</style>

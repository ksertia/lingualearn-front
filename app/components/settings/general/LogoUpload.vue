<script setup lang="ts">
import { ref } from 'vue'
const { t } = useI18n()

// Logo actuel (simulé)
const currentLogo = ref<string | null>(null)
const previewLogo = ref<string | null>(null)
const isLoading = ref(false)
const isSaving = ref(false)
const showSuccess = ref(false)
const dragOver = ref(false)
const feedback = ref({ message: '', type: 'success' as 'success' | 'error' })
const confirmRemove = ref(false)

const showFeedback = (message: string, type: 'success' | 'error' = 'success') => {
  feedback.value = { message, type }
  setTimeout(() => {
    feedback.value.message = ''
  }, 3000)
}

// Gérer le drag & drop
const handleDragOver = (e: DragEvent) => {
  e.preventDefault()
  dragOver.value = true
}

const handleDragLeave = () => {
  dragOver.value = false
}

const handleDrop = (e: DragEvent) => {
  e.preventDefault()
  dragOver.value = false
  const files = e.dataTransfer?.files
  if (files && files.length > 0) {
    const file = files[0]
    if (file) {
      handleFile(file)
    }
  }
}

// Gérer la sélection de fichier
const handleFileInput = (e: Event) => {
  const target = e.target as HTMLInputElement
  const files = target.files
  if (files && files.length > 0) {
    const file = files[0]
    if (file) {
      handleFile(file)
    }
  }
}

const handleFile = (file: File) => {
  // Valider le type de fichier
  const validTypes = ['image/jpeg', 'image/png', 'image/svg+xml', 'image/webp']
  if (!validTypes.includes(file.type)) {
    showFeedback('Veuillez sélectionner un fichier image (JPEG, PNG, SVG ou WebP).', 'error')
    return
  }

  // Valider la taille (max 2MB)
  if (file.size > 2 * 1024 * 1024) {
    showFeedback('La taille du fichier ne doit pas dépasser 2MB.', 'error')
    return
  }

  // Créer un aperçu
  const reader = new FileReader()
  reader.onload = (e) => {
    previewLogo.value = e.target?.result as string
  }
  reader.readAsDataURL(file)
}

// Sauvegarder le logo
const saveLogo = async () => {
  if (!previewLogo.value) return
  
  isSaving.value = true
  await new Promise(resolve => setTimeout(resolve, 1000))
  
  currentLogo.value = previewLogo.value
  previewLogo.value = null
  
  isSaving.value = false
  showSuccess.value = true
  showFeedback('Le logo a été enregistré avec succès.')
  setTimeout(() => {
    showSuccess.value = false
  }, 3000)
}

// Annuler la sélection
const cancelUpload = () => {
  previewLogo.value = null
}

// Supprimer le logo
const removeLogo = async () => {
  confirmRemove.value = true
}

const confirmRemoveLogo = async () => {
  confirmRemove.value = false
  isLoading.value = true
  await new Promise(resolve => setTimeout(resolve, 500))
  currentLogo.value = null
  isLoading.value = false
  showSuccess.value = true
  showFeedback('Le logo a été supprimé avec succès.')
  setTimeout(() => {
    showSuccess.value = false
  }, 3000)
}
</script>

<template>
  <div class="bg-white rounded-2xl shadow-sm p-6">
    <div class="flex items-center gap-3 mb-6">
      <div class="p-2 bg-orange-100 rounded-lg">
        <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5 text-orange-600" viewBox="0 0 256 256" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="4" y="4" width="16" height="16" rx="2" />
          <rect x="20" y="4" width="16" height="16" rx="2" />
          <rect x="36" y="4" width="16" height="16" rx="2" />
          <rect x="4" y="20" width="16" height="16" rx="2" />
          <rect x="20" y="20" width="16" height="16" rx="2" />
          <rect x="36" y="20" width="16" height="16" rx="2" />
          <rect x="4" y="36" width="16" height="16" rx="2" />
          <rect x="20" y="36" width="16" height="16" rx="2" />
          <rect x="36" y="36" width="16" height="16" rx="2" />
        </svg>
      </div>
      <div>
        <h2 class="text-lg font-semibold text-slate-900">{{ t('admin.logo.title') }}</h2>
        <p class="text-sm text-slate-500">{{ t('admin.logo.description') }}</p>
      </div>
    </div>

    <div v-if="isLoading" class="flex items-center justify-center py-8">
      <div class="w-8 h-8 border-4 border-slate-200 border-t-[#1A7A1A] rounded-full animate-spin"></div>
    </div>

    <div v-else class="space-y-6">
      <!-- Zone d'aperçu actuel -->
      <div v-if="currentLogo && !previewLogo" class="flex items-center gap-6 p-6 bg-gray-50 rounded-xl">
        <div class="w-32 h-32 flex items-center justify-center bg-white rounded-xl shadow-sm p-4">
          <img :src="currentLogo" alt="Logo actuel" class="max-w-full max-h-full object-contain" />
        </div>
        <div class="flex-1">
          <h3 class="font-semibold text-slate-900 mb-1">{{ t('admin.logo.current') }}</h3>
          <p class="text-sm text-slate-500 mb-4">{{ t('admin.logo.currentDesc') }}</p>
          <button
            @click="removeLogo"
            class="px-4 py-2 text-sm font-medium text-red-600 bg-red-100 rounded-lg hover:bg-red-200 transition"
          >
            {{ t('admin.logo.remove') }}
          </button>
        </div>
      </div>

      <!-- Zone de prévisualisation -->
      <div v-if="previewLogo" class="flex items-center gap-6 p-6 bg-[#F0B429]/5 rounded-xl border-2 border-[#F0B429]/30">
        <div class="w-32 h-32 flex items-center justify-center bg-white rounded-xl shadow-sm p-4">
          <img :src="previewLogo" alt="Nouveau logo" class="max-w-full max-h-full object-contain" />
        </div>
        <div class="flex-1">
          <h3 class="font-semibold text-slate-900 mb-1">{{ t('admin.logo.preview') }}</h3>
          <p class="text-sm text-slate-500 mb-4">{{ t('admin.logo.previewDesc') }}</p>
          <div class="flex gap-2">
            <button
              @click="saveLogo"
              :disabled="isSaving"
              class="px-4 py-2 text-sm font-medium bg-[#1A7A1A] text-white rounded-lg hover:bg-[#000066] transition disabled:opacity-50"
            >
              {{ isSaving ? t('admin.appSettings.saving') : t('admin.appSettings.save') }}
            </button>
            <button
              @click="cancelUpload"
              class="px-4 py-2 text-sm font-medium text-slate-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition"
            >
              {{ t('admin.users.cancel') }}
            </button>
          </div>
        </div>
      </div>

      <!-- Zone de dépôt -->
      <div v-if="!previewLogo">
        <div
          @dragover="handleDragOver"
          @dragleave="handleDragLeave"
          @drop="handleDrop"
          class="border-2 border-dashed rounded-xl p-8 text-center transition"
          :class="dragOver 
            ? 'border-[#F0B429] bg-[#F0B429]/5' 
            : 'border-gray-200 hover:border-[#F0B429] hover:bg-gray-50'"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="w-12 h-12 mx-auto text-slate-400 mb-4" viewBox="0 0 256 256" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
          <p class="text-slate-600 mb-2">
            <label for="logo-upload" class="cursor-pointer text-[#1A7A1A] hover:underline font-medium">
              {{ t('admin.logo.clickUpload') }}
            </label>
            {{ t('admin.logo.dragDrop') }}
          </p>
          <p class="text-sm text-slate-400">{{ t('admin.logo.formats') }}</p>
          <input
            id="logo-upload"
            type="file"
            accept="image/jpeg,image/png,image/svg+xml,image/webp"
            class="hidden"
            @change="handleFileInput"
          />
        </div>
      </div>

      <!-- Message de succès -->
      <div v-if="showSuccess" class="p-4 bg-emerald-50 text-emerald-700 rounded-xl flex items-center gap-2">
        <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" viewBox="0 0 256 256">
          <path fill="currentColor" d="M128 24a104 104 0 1 0 104 104A104.11 104.11 0 0 0 128 24Zm45.66 85.66l-56 56a8 8 0 0 1-11.32 0l-24-24a8 8 0 0 1 11.32-11.32L112 148.69l50.34-50.35a8 8 0 0 1 11.32 11.32Z"/>
        </svg>
        {{ t('admin.logo.saved') }}
      </div>
      <div
        v-if="feedback.message"
        class="p-4 rounded-xl flex items-center gap-2"
        :class="feedback.type === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'"
      >
        {{ feedback.message }}
      </div>
    </div>
    <div v-if="confirmRemove" class="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div class="bg-white rounded-2xl p-6 w-full max-w-md">
        <h3 class="text-lg font-semibold text-slate-900 mb-2">{{ t('admin.logo.remove') }}</h3>
        <p class="text-sm text-slate-600 mb-6">{{ t('admin.logo.removeConfirm') }}</p>
        <div class="flex justify-end gap-3">
          <button class="px-4 py-2 rounded-lg border border-slate-200 text-slate-600" @click="confirmRemove = false">{{ t('admin.users.cancel') }}</button>
          <button class="px-4 py-2 rounded-lg bg-red-600 text-white" @click="confirmRemoveLogo">{{ t('admin.users.delete') }}</button>
        </div>
      </div>
    </div>
  </div>
</template>


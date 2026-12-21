<template>
  <div class="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
    <div class="bg-white rounded-lg shadow-lg w-full max-w-md p-6">
      <h2 class="text-xl font-bold mb-4 text-[#1A7A1A]">
        {{ t('admin.createUser.title') }}
      </h2>

      <div class="space-y-3">
        <!-- Prénom -->
        <div>
          <label class="block text-sm font-medium mb-1">{{ t('admin.users.firstName') }}</label>
          <input
            v-model="form.prenom"
            placeholder="Ex: Jean"
            class="w-full border px-3 py-2 rounded"
            :class="{ 'border-red-500': errors.prenom }"
          />
          <p v-if="errors.prenom" class="text-red-500 text-sm mt-1">
            {{ errors.prenom }}
          </p>
        </div>

        <!-- Nom -->
        <div>
          <label class="block text-sm font-medium mb-1">{{ t('admin.users.lastName') }}</label>
          <input
            v-model="form.nom"
            placeholder="Ex: Dupont"
            class="w-full border px-3 py-2 rounded"
            :class="{ 'border-red-500': errors.nom }"
          />
          <p v-if="errors.nom" class="text-red-500 text-sm mt-1">
            {{ errors.nom }}
          </p>
        </div>

        <!-- Email -->
        <div>
          <label class="block text-sm font-medium mb-1">{{ t('admin.users.email') }}</label>
          <input
            v-model="form.email"
            placeholder="exemple@mail.com"
            class="w-full border px-3 py-2 rounded"
            :class="{ 'border-red-500': errors.email }"
          />
          <p v-if="errors.email" class="text-red-500 text-sm mt-1">
            {{ errors.email }}
          </p>
        </div>

        <!-- Téléphone -->
        <div>
          <label class="block text-sm font-medium mb-1">{{ t('admin.createUser.phone') }}</label>
          <input
            v-model="form.phone"
            placeholder="Ex: +226 00000000 "
            class="w-full border px-3 py-2 rounded"
            :class="{ 'border-red-500': errors.phone }"
          />
          <p v-if="errors.phone" class="text-red-500 text-sm mt-1">
            {{ errors.phone }}
          </p>
        </div>

        <!-- Mot de passe -->
        <div>
          <label class="block text-sm font-medium mb-1">{{ t('admin.createUser.password') }}</label>
          <input
            v-model="form.password"
            type="password"
            placeholder="••••••"
            class="w-full border px-3 py-2 rounded"
            :class="{ 'border-red-500': errors.password }"
          />
          <p v-if="errors.password" class="text-red-500 text-sm mt-1">
            {{ errors.password }}
          </p>
        </div>

        <!-- Rôle -->
        <div>
          <label class="block text-sm font-medium mb-1">{{ t('admin.users.role') }}</label>
          <select
            v-model="form.accountType"
            class="w-full border px-3 py-2 rounded"
          >
            <option value="admin">{{ t('admin.users.admin') }}</option>
            <option value="plateform_manager">{{ t('admin.createUser.platformManager') }}</option>
            <option value="teacher">{{ t('admin.users.teacher') }}</option>
          </select>
        </div>
      </div>

      <!-- Actions -->
      <div class="flex justify-end mt-4 gap-2">
        <button
          @click="$emit('close')"
          class="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300"
        >
          {{ t('admin.users.cancel') }}
        </button>

        <button
          @click="submit"
          class="px-4 py-2 bg-[#1A7A1A] text-white rounded hover:brightness-90"
        >
          {{ t('admin.createUser.create') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useUserStore } from '~/stores/userStore'
import type { AccountType } from '~/types/user'

const emit = defineEmits<{
  (e: 'close'): void
}>()
const { t } = useI18n()

const userStore = useUserStore()

const form = ref({
  prenom: '',
  nom: '',
  email: '',
  password: '',
  phone: '',
  accountType: 'teacher'
})

const errors = ref({
  prenom: '',
  nom: '',
  email: '',
  password: '',
  phone: ''
})

const validateForm = () => {
  errors.value = { prenom: '', nom: '', email: '', password: '', phone: '' }
  let isValid = true

  if (!form.value.prenom.trim()) {
    errors.value.prenom = t('admin.createUser.firstNameRequired')
    isValid = false
  }

  if (!form.value.nom.trim()) {
    errors.value.nom = 'Le nom est requis'
    isValid = false
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!form.value.email.trim()) {
    errors.value.email = "L'email est requis"
    isValid = false
  } else if (!emailRegex.test(form.value.email)) {
    errors.value.email = 'Email invalide'
    isValid = false
  }

  if (!form.value.password) {
    errors.value.password = 'Le mot de passe est requis'
    isValid = false
  } else if (form.value.password.length < 6) {
    errors.value.password = t('admin.createUser.passwordMin')
    isValid = false
  }
  if (!form.value.password) {
    errors.value.password = 'Le mot de passe est requis'
    isValid = false
  } else if (form.value.password.length < 6) {
    errors.value.password = t('admin.createUser.passwordMin')
    isValid = false
  } else if (!/[a-zA-Z]/.test(form.value.password)) {
    errors.value.password = 'Le mot de passe doit contenir au moins une lettre'
    isValid = false
  }

  return isValid
}

const submit = async () => {
  if (!validateForm()) return


await userStore.createUser({
  firstName: form.value.prenom,
  lastName: form.value.nom,
  email: form.value.email,
  password: form.value.password,
  accountType: form.value.accountType as AccountType,
});


  if (!userStore.error) {
    // Si création réussie, fermer la modal et réinitialiser le formulaire
    form.value = {
      prenom: '',
      nom: '',
      email: '',
      password: '',
      phone: '',
      accountType: 'teacher'
    }
    emit('close')
  }
}
</script>

<template>
  <div class="space-y-6 max-w-2xl mx-auto mt-6">

    <h1 class="text-2xl font-bold text-[#1A7A1A]">{{ t('admin.profile.title') }}</h1>

    <button type="submit" @click="returnTo()">{{ t('admin.profile.back') }}</button>

    <div class="bg-white shadow rounded-lg p-6 space-y-6">

      <div class="flex items-center gap-6">
        <div class="relative w-24 h-24">
          <img
            :src="authStore.user?.profile?.avatarUrl || defaultAvatar"
            alt="Photo de profil"
            class="w-24 h-24 rounded-full object-cover border-2 border-[#F0B429]"
          />
        </div>
        <!-- <div>
          <p class="text-gray-700 font-medium">Cliquez sur la photo pour changer</p>
        </div> -->
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label class="block text-gray-600 font-medium mb-1">{{ t('admin.users.firstName') }}</label>
          <input type="text" :value="profile?.firstName??''" readonly 
          class="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#1A7A1A]"/>
        </div>
        <div>
          <label class="block text-gray-600 font-medium mb-1">{{ t('admin.users.lastName') }}</label>
          <input type="text" :value="profile?.lastName??''" readonly  class="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#1A7A1A]"/>
        </div>
        <div>
          <label class="block text-gray-600 font-medium mb-1">{{ t('admin.users.email') }}</label>
          <input type="email" :value="authStore.user?.email" readonly  class="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#1A7A1A]"/>
        </div>
      </div>

      <div>
        <label class="block text-gray-600 font-medium mb-1">{{ t('admin.users.role') }}</label>
        <input type="text" :value="accountTypeLabel[authStore.user?.accountType] || authStore.user?.accountType" readonly  disabled class="w-full border border-gray-300 rounded-md px-3 py-2 bg-gray-100 text-gray-700"/>
      </div>

    </div>
  </div>
</template>

<script setup>
import { onMounted, computed } from 'vue'
import { useAuthStore } from '~/stores/authStore';
import { accountTypeLabel } from '~/utils/labels';


const defaultAvatar = '/default-avatar.png' 
const authStore = useAuthStore()
const { t } = useI18n()
const localePath = useLocalePath()
const profile = computed(() => authStore.user?.profile)

// const token = useCookie('token')

function returnTo() {
  navigateTo(localePath('/admin/users'))
};

onMounted(async () => {
 if(!authStore.user){
  await authStore.initAuth()
 }
})

</script>

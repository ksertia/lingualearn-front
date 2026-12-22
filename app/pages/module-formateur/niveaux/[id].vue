<template>
  <div class="page-root">
    <div class="page-hero">
      <button class="btn-back" type="button" @click="router.back()" :title="t('trainerModule.common.back')" :aria-label="t('trainerModule.common.back')">
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" class="back-ico">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
        </svg>
      </button>
      <div>
        <h1 class="page-heading">{{ t('trainerModule.levels.title') }}</h1>
        <p class="page-sub">{{ languageName || t('trainerModule.levels.selectHint') }}</p>
      </div>
    </div>

    <div v-if="levelStore.loading" class="state-center">
      <div class="spinner"></div>
      <p class="state-text">{{ t('trainerModule.levels.loading') }}</p>
    </div>

    <div v-else-if="levels.length" class="level-grid">
      <article v-for="level in levels" :key="level.id" class="level-card">
        <div class="level-card-top">
          <div class="level-icon">{{ level.code || level.name?.charAt(0) }}</div>
          <div>
            <h2 class="level-name">{{ level.name }}</h2>
            <p class="level-code">{{ level.code || t('trainerModule.levels.fallback') }}</p>
          </div>
        </div>
        <p class="level-desc">{{ level.description || t('trainerModule.common.noDescription') }}</p>
        <div class="level-footer">
          <span class="theme-count">{{ t('trainerModule.levels.themeCount', { count: themeCounts[level.id] ?? 0 }) }}</span>
          <button class="btn-primary" type="button" @click="goToThemes(level.id)">
            {{ t('trainerModule.levels.manageThemes') }}
            <svg class="btn-arrow" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </article>
    </div>

    <div v-else class="empty-card">
      <div class="empty-icon">📚</div>
      <p class="empty-title">{{ t('trainerModule.levels.emptyTitle') }}</p>
      <p class="empty-sub">{{ t('trainerModule.levels.emptyDescription') }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useLanguageStore } from '~/stores/languageStore'
import { useLevelStore } from '~/stores/levelStore'
import { useThemeStore } from '~/stores/themeStore'

definePageMeta({
  layout: 'formateur',
})

const route = useRoute()
const { t } = useI18n()
const router = useRouter()
const languageStore = useLanguageStore()
const levelStore = useLevelStore()
const themeStore = useThemeStore()
const localePath = useLocalePath()
const languageId = route.params.id as string
const themeCounts = ref<Record<string, number>>({})

const languageName = computed(() =>
  languageStore.languages.find(language => language.id === languageId)?.name || '',
)

const levels = computed(() =>
  levelStore.levels.filter(level =>
    !level.languageId || String(level.languageId) === languageId,
  ),
)

const goToThemes = (levelId: string) => {
  router.push(localePath(`/module-formateur/themes/${levelId}`))
}

onMounted(async () => {
  await languageStore.fetchLanguages()
  await levelStore.fetchLevelsByLanguage(languageId)

  const themesByLevel = await Promise.all(
    levels.value.map(level => themeStore.fetchByLevel(level.id)),
  )
  levels.value.forEach((level, index) => {
    themeCounts.value[level.id] = themesByLevel[index]?.length ?? 0
  })
})
</script>

<style scoped>
.page-root {
  padding: 32px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.page-hero {
  display: flex;
  align-items: center;
  gap: 12px;
}

.btn-back {
  width: 32px;
  height: 32px;
  border: 1px solid #E5E7EB;
  border-radius: 8px;
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #6B7280;
  cursor: pointer;
  flex-shrink: 0;
}

.back-ico { width: 16px; height: 16px; }

.page-heading {
  font-size: 22px;
  font-weight: 700;
  color: #111827;
  letter-spacing: -0.03em;
  margin: 0;
}

.page-sub {
  font-size: 13px;
  color: #9CA3AF;
  margin: 3px 0 0;
}

.state-center {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80px 0;
  gap: 12px;
}

.spinner {
  width: 28px;
  height: 28px;
  border: 2.5px solid #E5E7EB;
  border-top-color: #16A34A;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

@keyframes spin { to { transform: rotate(360deg); } }
.state-text { font-size: 13px; color: #9CA3AF; }

.level-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 14px;
}

.level-card {
  background: #fff;
  border-radius: 12px;
  padding: 20px 22px;
  box-shadow: 0 1px 2px rgba(0,0,0,.04), 0 0 0 1px rgba(0,0,0,.06);
  border-left: 3px solid #16A34A;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 210px;
  transition: box-shadow .2s, transform .2s;
}

.level-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 14px rgba(0,0,0,.08), 0 0 0 1px rgba(0,0,0,.07);
}

.level-card-top {
  display: flex;
  align-items: center;
  gap: 12px;
}

.level-icon {
  width: 44px;
  height: 44px;
  border-radius: 10px;
  background: rgba(22,163,74,.08);
  color: #16A34A;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
  font-weight: 700;
  flex-shrink: 0;
  text-transform: uppercase;
}

.level-name {
  font-size: 14px;
  font-weight: 600;
  color: #111827;
  margin: 0;
}

.level-code {
  font-size: 12px;
  color: #9CA3AF;
  margin: 2px 0 0;
  text-transform: uppercase;
}

.level-desc {
  font-size: 13px;
  color: #6B7280;
  line-height: 1.6;
  flex: 1;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  margin: 0;
}

.level-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.theme-count {
  font-size: 12px;
  color: #9CA3AF;
}

.btn-primary {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  background: #16A34A;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  box-shadow: 0 1px 3px rgba(22,163,74,.3);
  font-family: inherit;
}

.btn-primary:hover { background: #15803D; }
.btn-arrow { width: 14px; height: 14px; }

.empty-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 64px 32px;
  gap: 10px;
  background: #fff;
  border-radius: 14px;
  box-shadow: 0 1px 2px rgba(0,0,0,.04), 0 0 0 1px rgba(0,0,0,.06);
  text-align: center;
}

.empty-icon { font-size: 40px; }
.empty-title { font-size: 15px; font-weight: 600; color: #111827; margin: 0; }
.empty-sub { font-size: 13px; color: #9CA3AF; margin: 0; }
</style>

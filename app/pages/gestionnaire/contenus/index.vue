<script setup lang="ts">
import { useContenuStore } from '~/stores/contenuStore'
import ContentFilters from '~/components/gestionnaire/gestionContenus/ContentFilters.vue'
import ContentTable from '~/components/gestionnaire/gestionContenus/ContentTable.vue'
import ContentDetailsDrawer from '~/components/gestionnaire/gestionContenus/ContentDetailsDrawer.vue'
import ConfirmDialog from '~/components/ui/ConfirmDialog.vue'
import ToastNotice from '~/components/ui/ToastNotice.vue'
import type { Contenu } from '~/types/contenu'

definePageMeta({ layout: 'gestionnaire' })
const { t } = useI18n()

const store = useContenuStore()

const showDrawer = ref(false)
const selectedContenuId = ref<string | null>(null)
const contenuToDeleteId = ref<string | null>(null)
const toast = ref<{ show: boolean; message: string; type: 'success' | 'error' }>({ show: false, message: '', type: 'success' })

const showToast = (message: string, type: 'success' | 'error' = 'success') => {
  toast.value = { show: true, message, type }
}

onMounted(async () => {
  await store.fetchContenus()
})

const handleView = (id: string) => { selectedContenuId.value = id; showDrawer.value = true }
const closeDrawer = () => { showDrawer.value = false; selectedContenuId.value = null }

const handleDisable = async (contenu: Contenu) => {
  const reason = prompt(t('manager.contentPage.optionalReason'))
  const r = await store.disableContenu(contenu.id, reason || undefined)
  showToast(r.success ? t('manager.contentPage.disabledToast') : t('manager.pages.actionFailed'), r.success ? 'success' : 'error')
}

const handleEnable = async (id: string) => {
  const r = await store.enableContenu(id)
  showToast(r.success ? t('manager.contentPage.enabledToast') : t('manager.pages.actionFailed'), r.success ? 'success' : 'error')
}

const handleDelete = (id: string) => { contenuToDeleteId.value = id }

const confirmDelete = async () => {
  if (!contenuToDeleteId.value) return
  const r = await store.deleteContenu(contenuToDeleteId.value)
  showToast(r.success ? t('manager.contentPage.deletedToast') : t('manager.pages.actionFailed'), r.success ? 'success' : 'error')
  if (r.success) showDrawer.value = false
  contenuToDeleteId.value = null
}

const stats = computed(() => [
  { label: t('manager.formateurs.total'), getValue: () => store.statsSummary.total, color: 'blue', icon: 'M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10' },
  { label: t('manager.pages.active'), getValue: () => store.statsSummary.active, color: 'green', icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' },
  { label: t('manager.pages.disabledItems'), getValue: () => store.statsSummary.disabled, color: 'red', icon: 'M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636' },
  { label: `${t('manager.formateurs.total')} ${t('manager.pages.subscribers').toLowerCase()}`, getValue: () => store.statsSummary.totalEnrolled, color: 'purple', icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 005.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z' },
])
</script>

<template>
  <div class="page-root">

    <div class="page-hero">
      <div>
        <h1 class="page-heading">{{ t('manager.pages.contentsTitle') }}</h1>
        <p class="page-sub">{{ t('manager.pages.contentsDescription') }}</p>
      </div>
    </div>

    <!-- Stats -->
    <div class="stats-grid">
      <div v-for="s in stats" :key="s.label" class="sc" :class="`sc--${s.color}`">
        <div class="sc-top">
          <div class="sc-icon" :class="`sc-icon--${s.color}`">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path :d="s.icon" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" />
            </svg>
          </div>
          <span class="sc-lbl">{{ s.label }}</span>
        </div>
        <div class="sc-val">{{ s.getValue() ?? '—' }}</div>
      </div>
    </div>

    <!-- Filters -->
    <div class="filters-wrap">
      <ContentFilters />
    </div>

    <!-- Table -->
    <ContentTable @view="handleView" @disable="handleDisable" @enable="handleEnable" @delete="handleDelete" />

    <!-- Drawer -->
    <ContentDetailsDrawer :contenu-id="selectedContenuId" @close="closeDrawer" />

    <ConfirmDialog
      :open="Boolean(contenuToDeleteId)"
      :title="t('manager.contentPage.deleteTitle')"
      :message="t('manager.contentPage.deleteWarning')"
      :confirm-label="t('manager.contentPage.delete')"
      :cancel-label="t('manager.contentPage.cancel')"
      @cancel="contenuToDeleteId = null"
      @confirm="confirmDelete"
    />
    <ToastNotice v-model:visible="toast.show" :message="toast.message" :type="toast.type" />

  </div>
</template>

<style scoped>
.page-root { padding: 32px; display: flex; flex-direction: column; gap: 20px; }
.page-heading { font-size: 22px; font-weight: 700; color: #111827; letter-spacing: -0.03em; }
.page-sub { font-size: 13px; color: #9CA3AF; margin-top: 3px; }

.stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }

.sc {
  padding: 18px 20px 16px;
  background: #FFFFFF; border-radius: 12px;
  box-shadow: 0 1px 2px rgba(0,0,0,0.04), 0 0 0 1px rgba(0,0,0,0.06);
  position: relative; overflow: hidden;
  display: flex; flex-direction: column; gap: 12px;
  transition: box-shadow 0.2s, transform 0.2s;
}
.sc::after {
  content: ''; position: absolute; top: 0; left: 0; right: 0; height: 3px;
}
.sc--blue::after   { background: linear-gradient(90deg, #1D4ED8, #60A5FA); }
.sc--green::after  { background: linear-gradient(90deg, #15803D, #4ade80); }
.sc--red::after    { background: linear-gradient(90deg, #991B1B, #F87171); }
.sc--purple::after { background: linear-gradient(90deg, #5B21B6, #A78BFA); }
.sc:hover { box-shadow: 0 4px 14px rgba(0,0,0,0.08), 0 0 0 1px rgba(0,0,0,0.07); transform: translateY(-1px); }

.sc-top { display: flex; align-items: center; justify-content: space-between; }

.sc-icon {
  width: 36px; height: 36px; border-radius: 9px;
  display: flex; align-items: center; justify-content: center; flex-shrink: 0;
}
.sc-icon--blue   { background: rgba(59,130,246,0.10);  color: #2563EB; }
.sc-icon--green  { background: rgba(22,163,74,0.10);   color: #16A34A; }
.sc-icon--red    { background: rgba(220,38,38,0.10);   color: #DC2626; }
.sc-icon--purple { background: rgba(124,58,237,0.10);  color: #7C3AED; }

.sc-lbl { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.07em; color: #9CA3AF; }
.sc-val { font-size: 36px; font-weight: 800; color: #111827; line-height: 1; letter-spacing: -0.04em; }

.filters-wrap {
  background: #FFFFFF;
  border-radius: 12px;
  box-shadow: 0 1px 2px rgba(0,0,0,0.04), 0 0 0 1px rgba(0,0,0,0.06);
  overflow: hidden;
}

</style>

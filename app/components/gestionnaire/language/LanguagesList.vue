<template>
  <div class="languages-section">
    <div class="languages-grid">
      <div
        v-for="language in languageStore.visibleLanguages"

        :key="language.id"
        :class="[
          'language-card',
          { active: languageStore.selectedLanguageId === language.id },
        ]"
        @click="selectLanguage(language.id)"
      >
        <div class="card-header">
          <h3 class="language-name">{{ language.name }}</h3>

          <div class="header-actions">
            <!-- Bouton publier / désactiver -->
            <button
              class="btn-toggle"
              :class="{ active: language.isActive }"
              @click.stop="toggleLanguage(language)"
            >
              {{ language.isActive ? t('manager.languageAdmin.disable') : t('manager.languageAdmin.publish') }}
            </button>

            <!-- Bouton supprimer -->
            <button class="btn-delete" @click.stop="deleteLanguage(language.id)">
              <span>✕</span>
            </button>
          </div>
        </div>


        <p class="language-subtitle">{{ language.nativeLanguage }}</p>

        <div class="language-code">
          <span class="badge">{{ language.code.toUpperCase() }}</span>
        </div>

        <p class="language-meta">
          {{ t('manager.languageAdmin.levelCount', { count: language.levels.length }) }} · {{ t('manager.pages.createdAt') }} {{ formatDate(language.createdAt) }}
        </p>

        <div class="card-action">
          <span class="arrow">→</span>
        </div>
      </div>
    </div>

    <div v-if="languageToDeleteId" class="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div class="bg-white rounded-2xl p-6 w-full max-w-md">
        <h3 class="text-lg font-semibold text-slate-900 mb-2">{{ t('manager.pages.language.delete') }}</h3>
        <p class="text-sm text-slate-600 mb-6">{{ t('manager.pages.language.deleteConfirm') }}</p>
        <div class="flex justify-end gap-3">
          <button class="px-4 py-2 rounded-lg border border-slate-200 text-slate-600" @click="languageToDeleteId = null">{{ t('manager.pages.cancel') }}</button>
          <button class="px-4 py-2 rounded-lg bg-red-600 text-white" @click="confirmDeleteLanguage">{{ t('manager.pages.language.deleteAction') }}</button>
        </div>
      </div>
    </div>

    <div v-if="languageStore.languages.length === 0" class="empty-state">
      <p class="empty-icon">🌍</p>
      <p class="empty-text">{{ t('manager.pages.language.noLanguages') }}</p>
      <p class="empty-subtext">{{ t('manager.pages.language.createHint') }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useLanguageStore } from "../../../stores/languageStore";
import type { LanguageWithLevels } from "~/types/language-level";
const { t, locale } = useI18n()

const languageStore = useLanguageStore();
const languageToDeleteId = ref<string | null>(null);

const selectLanguage = (languageId: string | undefined) => {
  if (!languageId) return;
  languageStore.selectLanguage(languageId);
};
const toggleLanguage = (language: LanguageWithLevels) => {
  if (!language?.id) return;
  languageStore.toggleLanguageStatus(language.id);
};


const deleteLanguage = (languageId: string | undefined) => {
  if (!languageId) return;
  languageToDeleteId.value = languageId;
};

const confirmDeleteLanguage = () => {
  if (!languageToDeleteId.value) return;
  languageStore.deleteLanguage(languageToDeleteId.value);
  languageToDeleteId.value = null;
};

const formatDate = (date: string | undefined) => {
  if (!date) return t('manager.languageAdmin.unknownDate');
  try {
    return new Date(date).toLocaleDateString(locale.value, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return t('manager.languageAdmin.invalidDate');
  }
};
</script>


<style scoped>

.header-actions {
  display: flex;
  gap: 6px;
}

.btn-toggle {
  border: none;
  padding: 4px 9px;
  border-radius: 6px;
  font-size: 11px;
  cursor: pointer;
  font-weight: 600;
  transition: all 0.15s;
}

.btn-toggle.active {
  background: rgba(220,38,38,0.08);
  color: #DC2626;
}

.btn-toggle:not(.active) {
  background: rgba(22,163,74,0.12);
  color: #15803D;
}

.btn-toggle:hover { opacity: 0.8; }



.languages-section {
  width: 100%;
}

.languages-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.section-title {
  font-size: 15px;
  font-weight: 600;
  color: #111827;
  margin: 0;
  letter-spacing: -0.02em;
}

.languages-count {
  font-size: 12px;
  color: #6B7280;
  margin: 0;
  padding: 4px 10px;
  background: #F3F4F6;
  border-radius: 100px;
  font-weight: 500;
}

.languages-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
  margin-bottom: 32px;
}

.language-card {
  background: #FFFFFF;
  border-radius: 12px;
  padding: 18px 20px;
  box-shadow: 0 1px 2px rgba(0,0,0,0.04), 0 0 0 1px rgba(0,0,0,0.06);
  cursor: pointer;
  transition: box-shadow 0.2s, transform 0.2s;
  border: 2px solid transparent;
  position: relative;
  overflow: hidden;
}

.language-card::before {
  content: "";
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 3px;
  background: linear-gradient(90deg, #15803D, #4ade80);
  transform: scaleX(0);
  transition: transform 0.25s ease;
}

.language-card:hover {
  box-shadow: 0 4px 14px rgba(0,0,0,0.08), 0 0 0 1px rgba(0,0,0,0.07);
  transform: translateY(-2px);
}

.language-card:hover::before { transform: scaleX(1); }

.language-card.active {
  border-color: #16A34A;
  background: rgba(22,163,74,0.03);
}

.language-card.active::before { transform: scaleX(1); }

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 12px;
  gap: 8px;
}

.language-name {
  font-size: 14px;
  font-weight: 600;
  color: #111827;
  margin: 0;
  flex: 1;
}

.btn-delete {
  background: rgba(244, 67, 54, 0.1);
  border: none;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  color: #f44336;
  cursor: pointer;
  font-size: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
  flex-shrink: 0;
}

.btn-delete:hover {
  background: #f44336;
  color: #fff;
  transform: scale(1.05);
}

.language-subtitle {
  font-size: 13px;
  color: #666;
  margin: 0 0 12px 0;
  font-weight: 500;
}

.language-code {
  margin-bottom: 12px;
}

.badge {
  display: inline-block;
  background: rgba(22,163,74,0.10);
  color: #15803D;
  padding: 3px 9px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.05em;
}

.language-meta {
  font-size: 12px;
  color: #999;
  margin: 0 0 12px 0;
}

.card-action {
  position: absolute;
  bottom: 14px;
  right: 16px;
  opacity: 0;
  color: #16A34A;
  font-size: 18px;
  font-weight: 700;
  transition: all 0.2s;
}

.language-card:hover .card-action,
.language-card.active .card-action {
  opacity: 1;
  transform: translateX(3px);
}

.empty-state {
  text-align: center;
  padding: 56px 24px;
  background: #FFFFFF;
  border-radius: 14px;
  box-shadow: 0 1px 2px rgba(0,0,0,0.04), 0 0 0 1px rgba(0,0,0,0.06);
}

.empty-icon {
  font-size: 40px;
  margin: 0 0 14px 0;
}

.empty-text {
  font-size: 15px;
  font-weight: 600;
  color: #111827;
  margin: 0 0 6px 0;
}

.empty-subtext {
  font-size: 13px;
  color: #9CA3AF;
  margin: 0;
}

@media (max-width: 1200px) {
  .languages-grid {
    grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  }
}

@media (max-width: 768px) {
  .languages-grid {
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
    gap: 16px;
  }

  .section-title {
    font-size: 20px;
  }

  .languages-header {
    flex-direction: column;
    gap: 12px;
  }

  .language-card {
    padding: 16px;
  }

  .card-header {
    gap: 4px;
    margin-bottom: 8px;
  }

  .language-name {
    font-size: 16px;
  }

  .btn-delete {
    width: 24px;
    height: 24px;
    font-size: 14px;
  }

  .language-subtitle {
    font-size: 12px;
  }

  .language-meta {
    font-size: 11px;
    margin-bottom: 8px;
  }

  .badge {
    font-size: 10px;
    padding: 3px 8px;
  }
}

@media (max-width: 640px) {
  .languages-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  .section-title {
    font-size: 18px;
  }

  .languages-count {
    font-size: 12px;
  }

  .language-card {
    padding: 12px;
  }

  .language-name {
    font-size: 14px;
  }

  .card-action {
    bottom: 12px;
    right: 12px;
    font-size: 16px;
  }

  .empty-state {
    padding: 32px 16px;
  }

  .empty-icon {
    font-size: 40px;
    margin: 0 0 12px 0;
  }

  .empty-text {
    font-size: 16px;
  }

  .empty-subtext {
    font-size: 13px;
  }
}

@media (max-width: 480px) {
  .languages-header {
    flex-direction: column;
    gap: 8px;
  }

  .section-title {
    font-size: 16px;
  }

  .language-card {
    padding: 10px;
  }

  .language-name {
    font-size: 13px;
  }

  .language-subtitle {
    font-size: 11px;
  }

  .language-meta {
    font-size: 10px;
  }
}
</style>

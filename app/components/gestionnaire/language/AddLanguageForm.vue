<template>
  <div class="add-language-form">
    <Teleport to="body">
       <Transition name="fade">
        <div v-if="isOpen" class="modal-overlay" @click.self="closeModal">
          <div class="modal-content">
            <div class="modal-header">
              <h3 class="modal-title">{{ t('manager.pages.language.addNew') }}</h3>
              <button class="btn-close" @click="closeModal">✕</button>
            </div>
            <p v-if="feedback.message" :class="['feedback-message', feedback.type === 'error' ? 'feedback-error' : 'feedback-success']">
              {{ feedback.message }}
            </p>

            <form @submit.prevent="submitForm" class="form">
              <!-- Nom langue -->
              <div class="form-group">
                <label class="form-label">{{ t('manager.pages.language.name') }}</label>
                <input
                  v-model="formData.name"
                  type="text"
                  class="form-input"
                  :placeholder="t('manager.pages.language.nameExample')"
                  required
                />
              </div>

              <!-- Nom natif -->
              <div class="form-group">
                <label class="form-label">{{ t('manager.pages.language.nativeName') }}</label>
                <input
                  v-model="formData.nativeLanguage"
                  type="text"
                  class="form-input"
                  :placeholder="t('manager.pages.language.nativeExample')"
                  required
                />
              </div>

              <!-- Sélection des niveaux -->
              <div class="form-group">
                <label class="form-label">{{ t('manager.pages.language.levelsToCreate') }}</label>

                <div
                  v-for="(level, index) in formData.levels"
                  :key="index"
                  class="level-row"
                >
                  <input
                    v-model="level.enabled"
                    type="checkbox"
                  />

                  <span class="level-name">
                    {{ level.name }}
                  </span>
                </div>
              </div>

              <div class="form-actions">
                <button
                  type="button"
                  class="btn btn-secondary"
                  @click="closeModal"
                >
                  {{ t("manager.pages.cancel") }}
                </button>
                <button type="submit" class="btn btn-primary" :disabled="loading">
                  {{ loading ? t('manager.discovery.saving') : t('manager.pages.language.addLanguage') }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </Transition>
    </Teleport>

    <button v-if="!isOpen" class="btn-add" @click="openModal">
      <span class="btn-icon">+</span>
      <span class="btn-text">{{ t('manager.pages.language.addLanguage') }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">

import { ref } from "vue";
import { useLanguageStore } from "~/stores/languageStore";
const { t } = useI18n()

const languageStore = useLanguageStore();

const isOpen = ref(false);
const loading = ref(false);
const feedback = ref({ message: "", type: "success" as "success" | "error" });

// niveaux par défaut
const defaultLevels = () => [
  { name: t('manager.languageAdmin.beginner'), code: "debutant", enabled: true },
  { name: t('manager.languageAdmin.intermediate'), code: "intermediate", enabled: true },
  { name: t('manager.languageAdmin.advanced'), code: "advanced", enabled: true },
];

const formData = ref({
  name: "",
  nativeLanguage: "",
  levels: defaultLevels(),
});

const openModal = () => (isOpen.value = true);

const closeModal = () => {
  isOpen.value = false;
  resetForm();
};

const resetForm = () => {
  formData.value = {
    name: "",
    nativeLanguage: "",
    levels: defaultLevels(),
  };
  feedback.value.message = "";
};

const showFeedback = (message: string, type: "success" | "error" = "success") => {
  feedback.value = { message, type };
};

const submitForm = async () => {
  if (!formData.value.name.trim() || !formData.value.nativeLanguage.trim()) {
    showFeedback(t('manager.languageAdmin.requiredFields'), 'error');
    return;
  }

  loading.value = true;

  try {
    // Code langue
    const baseCode = formData.value.name.substring(0, 2).toLowerCase();
    const uniqueSuffix = Date.now().toString().slice(-3);
    const code = `${baseCode}${uniqueSuffix}`;

    // 1️⃣ créer la langue
    const newLanguage = await languageStore.addLanguage({
      name: formData.value.name.trim(),
      code,
      description: formData.value.nativeLanguage.trim(),
      iconUrl: undefined,
      isActive: true,
    });

    // 2️⃣ créer les niveaux cochés
    const selectedLevels = formData.value.levels.filter(l => l.enabled);

    for (const [i, level] of selectedLevels.entries()) {
      await languageStore.addLevelToLanguage(newLanguage.id, {
        name: level.name,
        code: level.code,
        description: "",
        index: i,
        isActive: true,
      });
    }

    showFeedback(t('manager.languageAdmin.languageCreated', { name: newLanguage.name }));
    setTimeout(() => {
      closeModal();
    }, 1200);
  } catch (error) {
    console.error(error);
    showFeedback(t('manager.languageAdmin.createError'), 'error');
  } finally {
    loading.value = false;
  }
};
</script>

<style scoped>
.add-language-form {
  position: relative;
}

.btn-add {
  background: #16A34A;
  border: none;
  color: #fff;
  padding: 8px 14px;
  border-radius: 8px;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.15s;
  font-size: 13px;
  display: flex;
  align-items: center;
  gap: 7px;
  box-shadow: 0 1px 3px rgba(22,163,74,.3);
}

.btn-add:hover { background: #15803D; }

.btn-add:active {
  transform: translateY(0);
}

.btn-icon {
  font-size: 18px;
  font-weight: 700;
}

.btn-text {
  font-size: 14px;
}

/* Modal */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 16px;
}

.modal-content {
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  width: 100%;
  max-width: 420px;
  overflow: hidden;
  animation: slideUp 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.feedback-message {
  margin: 12px 24px 0;
  padding: 10px 12px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
}

.feedback-success {
  background: #dcfce7;
  color: #166534;
}

.feedback-error {
  background: #fee2e2;
  color: #991b1b;
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(16px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.modal-header {
  padding: 28px 24px;
  border-bottom: 1px solid #eee;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.modal-title {
  font-size: 20px;
  font-weight: 700;
  color: #111827;
  margin: 0;
}

.btn-close {
  background: transparent;
  border: none;
  font-size: 24px;
  color: #999;
  cursor: pointer;
  padding: 0;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.btn-close:hover {
  color: #111827;
  background: #f5f5f5;
  border-radius: 6px;
}

.form {
  padding: 24px;
}

.form-group {
  margin-bottom: 20px;
}

.form-label {
  display: block;
  font-size: 14px;
  font-weight: 600;
  color: #111827;
  margin-bottom: 8px;
}

.form-input {
  width: 100%;
  padding: 12px 14px;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  font-size: 14px;
  transition: all 0.2s;
  font-family: inherit;
}

.form-input:focus {
  outline: none;
  border-color: #16A34A;
  box-shadow: 0 0 0 3px rgba(22,163,74,0.1);
}

.form-info {
  background: rgba(22,163,74,0.06);
  padding: 12px;
  border-radius: 8px;
  border-left: 3px solid #16A34A;
  margin-bottom: 24px;
  display: flex;
  gap: 8px;
}

.info-icon {
  flex-shrink: 0;
  font-size: 16px;
}

.info-text {
  font-size: 13px;
  color: #666;
  margin: 0;
  line-height: 1.5;
}

.form-actions {
  display: flex;
  gap: 12px;
  margin-top: 24px;
}

.btn {
  border: none;
  padding: 12px 20px;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  flex: 1;
}

.btn-primary {
  background: #16A34A;
  color: #fff;
}

.btn-primary:hover { background: #15803D; }

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-secondary {
  background: #f5f5f5;
  color: #666;
}

.btn-secondary:hover {
  background: #efefef;
}

/* Transitions */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* Level rows */
.level-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 10px;
  border-radius: 8px;
  transition: background 0.12s;
  cursor: pointer;
}

.level-row:hover { background: #F9FAFB; }

.level-row input[type="checkbox"] {
  width: 16px;
  height: 16px;
  accent-color: #16A34A;
  cursor: pointer;
  flex-shrink: 0;
}

.level-name {
  font-size: 13px;
  font-weight: 500;
  color: #374151;
}

/* Responsive Design */
@media (max-width: 768px) {
  .btn-add {
    padding: 10px 16px;
    font-size: 13px;
    gap: 6px;
  }

  .btn-icon {
    font-size: 16px;
  }

  .modal-content {
    max-width: 90%;
  }

  .modal-header {
    padding: 20px 20px;
  }

  .modal-title {
    font-size: 18px;
  }

  .btn-close {
    width: 28px;
    height: 28px;
    font-size: 20px;
  }

  .form {
    padding: 20px;
  }

  .form-label {
    font-size: 13px;
  }

  .form-input {
    padding: 10px 12px;
    font-size: 13px;
  }

  .form-info {
    padding: 10px;
    gap: 6px;
  }

  .info-icon {
    font-size: 14px;
  }

  .info-text {
    font-size: 12px;
  }

  .form-actions {
    gap: 8px;
    margin-top: 20px;
  }

  .btn {
    padding: 10px 16px;
    font-size: 12px;
  }
}

@media (max-width: 640px) {
  .btn-add {
    padding: 8px 12px;
    font-size: 12px;
  }

  .btn-text {
    display: none;
  }

  .btn-add {
    width: 44px;
    height: 44px;
    justify-content: center;
    border-radius: 10px;
  }

  .modal-overlay {
    padding: 12px;
  }

  .modal-content {
    max-width: 95%;
  }

  .modal-header {
    padding: 16px;
    flex-direction: row;
  }

  .modal-title {
    font-size: 16px;
  }

  .form {
    padding: 16px;
  }

  .form-group {
    margin-bottom: 16px;
  }

  .form-label {
    font-size: 12px;
    margin-bottom: 6px;
  }

  .form-input {
    padding: 8px 10px;
    font-size: 12px;
    border-radius: 6px;
  }

  .form-info {
    padding: 8px;
    margin-bottom: 16px;
    gap: 4px;
  }

  .form-actions {
    gap: 6px;
    margin-top: 16px;
  }

  .btn {
    padding: 8px 12px;
    font-size: 11px;
    border-radius: 6px;
  }
}

@media (max-width: 480px) {
  .modal-content {
    max-width: 98%;
  }

  .modal-header {
    padding: 12px;
  }

  .modal-title {
    font-size: 14px;
  }

  .form {
    padding: 12px;
  }

  .form-group {
    margin-bottom: 12px;
  }

  .btn-close {
    width: 24px;
    height: 24px;
    font-size: 16px;
  }

  .form-actions {
    flex-direction: column;
  }

  .btn {
    width: 100%;
  }
}
</style>

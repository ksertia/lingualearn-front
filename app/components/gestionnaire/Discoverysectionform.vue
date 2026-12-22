<template>
  <div class="space-y-6">
    <div class="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">

      <!-- Header -->
      <div class="flex items-center justify-between mb-6">
        <h2 class="text-2xl font-bold text-slate-900">
          {{ editingId ? t('manager.discovery.editSection') : t('manager.discovery.createSection') }}
        </h2>
        <span
            v-if="formData.type"
            class="px-3 py-1 rounded-full text-xs font-semibold"
            :class="formData.type === 'lesson' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'"
        >
          {{ formData.type === 'lesson' ? t('manager.pages.lesson') : t('manager.pages.exercise') }}
        </span>
      </div>

      <!-- Champs section -->
      <div class="space-y-4">

        <!-- Titre -->
        <div>
          <label class="block text-sm font-semibold text-slate-700 mb-2">
            {{ t('manager.discovery.title') }} *
          </label>
          <input
              v-model="formData.title"
              type="text"
              class="w-full rounded-lg border border-slate-200 px-4 py-2 text-sm focus:outline-none focus:border-indigo-500"
              :placeholder="t('manager.discovery.titleExample')"
          />
        </div>

        <!-- Type -->
        <div>
          <label class="block text-sm font-semibold text-slate-700 mb-2">
            {{ t('manager.discovery.type') }} *
          </label>
          <div class="grid grid-cols-2 gap-3">
            <button
                type="button"
                class="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 text-sm font-semibold transition-all"
                :class="formData.type === 'lesson'
                ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'"
                @click="formData.type = 'lesson'"
            >
              {{ t('manager.pages.lesson') }}
            </button>
            <button
                type="button"
                class="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 text-sm font-semibold transition-all"
                :class="formData.type === 'exercise'
                ? 'border-amber-500 bg-amber-50 text-amber-700'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'"
                @click="formData.type = 'exercise'"
            >
              {{ t('manager.pages.exercise') }}
            </button>
          </div>
        </div>

        <!-- Langue -->
        <div>
          <label class="block text-sm font-semibold text-slate-700 mb-2">
            {{ t('manager.pages.language') }} *
          </label>
          <select
              v-model="formData.language"
              class="w-full rounded-lg border border-slate-200 px-4 py-2 text-sm focus:outline-none focus:border-indigo-500 bg-white"
              :disabled="languageStore.loading"
          >
            <option value="" disabled>
              {{ languageStore.loading ? t('manager.pages.languagesLoading') : t('manager.pages.selectLanguage') }}
            </option>
            <option
                v-for="lang in languageStore.visibleLanguages"
                :key="lang.id"
                :value="lang.name"
            >
              {{ lang.name }}
            </option>
          </select>
          <p v-if="!languageStore.loading && !languageStore.visibleLanguages.length" class="text-xs text-red-400 mt-1">
            {{ t("manager.pages.noLanguages") }}
          </p>
        </div>

      </div>

      <!-- Contenus -->
      <div class="mt-8 pt-8 border-t border-slate-200">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-lg font-bold text-slate-900">
            {{ t('manager.discovery.contents') }}
            <span v-if="formData.contents.length" class="ml-2 text-sm font-normal text-slate-400">
              ({{ formData.contents.length }})
            </span>
          </h3>
          <button
              type="button"
              class="px-3 py-2 rounded-lg bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700"
              @click="addContent"
          >
            + {{ t('manager.discovery.addContent') }}
          </button>
        </div>

        <div
            v-for="(content, cIndex) in formData.contents"
            :key="cIndex"
            class="mb-4 p-4 border border-slate-200 rounded-xl bg-slate-50 space-y-3"
        >
          <!-- Header contenu -->
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-slate-500 uppercase tracking-wide">
              {{ t('manager.discovery.contentNumber', { number: cIndex + 1 }) }}
            </span>
            <button
                type="button"
                class="text-red-400 hover:text-red-600 text-xs font-semibold"
                @click="removeContent(cIndex)"
            >
              {{ t('manager.discovery.delete') }}
            </button>
          </div>

          <!-- Ordre -->
          <div class="flex items-center gap-3">
            <label class="text-xs font-semibold text-slate-500 shrink-0">{{ t('manager.discovery.order') }}</label>
            <input
                v-model.number="content.order"
                type="number"
                min="0"
                class="w-20 rounded-lg border border-slate-200 px-2 py-1 text-sm bg-white"
            />
          </div>

          <!-- Question -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">
                {{ t('manager.discovery.questionType') }} *
              </label>
              <select
                  v-model="content.questionType"
                  class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                <option v-for="mt in mediaTypes" :key="mt.value" :value="mt.value">
                  {{ mt.label }}
                </option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">
                {{ t('manager.discovery.questionValue') }} *
              </label>
              <template v-if="content.questionType === 'text'">
                <textarea
                    v-model="content.questionValue"
                    rows="2"
                    class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
                    :placeholder="t('manager.discovery.questionTextPlaceholder')"
                />
              </template>
              <template v-else>
                <div class="flex gap-2">
                  <input
                      v-model="content.questionValue"
                      type="text"
                      class="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
                      :placeholder="t('manager.discovery.mediaUrlPlaceholder')"
                  />
                  <button
                      type="button"
                      class="px-3 py-2 rounded-lg bg-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-300"
                      :disabled="uploadingMap[`q-${cIndex}`]"
                      @click="triggerUpload(`q-${cIndex}`)"
                  >
                    {{ uploadingMap[`q-${cIndex}`] ? '...' : '📎' }}
                  </button>
                  <input
                      :ref="el => setUploadRef(el, `q-${cIndex}`)"
                      type="file"
                      class="hidden"
                      :accept="acceptForType(content.questionType)"
                      @change="e => handleUpload(e, cIndex, 'question')"
                  />
                </div>
              </template>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">
                {{ t('manager.discovery.answerType') }}
              </label>
              <select
                  v-model="content.answerType"
                  class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                <option value="">{{ t('manager.discovery.none') }}</option>
                <option v-for="mt in mediaTypes" :key="mt.value" :value="mt.value">
                   {{ mt.label }}
                </option>
              </select>
            </div>
            <div v-if="content.answerType">
              <label class="block text-xs font-semibold text-slate-600 mb-1">
                {{ t('manager.discovery.answerValue') }}
              </label>
              <template v-if="content.answerType === 'text'">
                <textarea
                    v-model="content.answerValue"
                    rows="2"
                    class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
                    :placeholder="t('manager.discovery.answerTextPlaceholder')"
                />
              </template>
              <template v-else>
                <div class="flex gap-2">
                  <input
                      v-model="content.answerValue"
                      type="text"
                      class="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
                      :placeholder="t('manager.discovery.mediaUrlShortPlaceholder')"
                  />
                  <button
                      type="button"
                      class="px-3 py-2 rounded-lg bg-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-300"
                      :disabled="uploadingMap[`a-${cIndex}`]"
                      @click="triggerUpload(`a-${cIndex}`)"
                  >
                    {{ uploadingMap[`a-${cIndex}`] ? '...' : t('manager.discovery.chooseContent') }}
                  </button>
                  <input
                      :ref="el => setUploadRef(el, `a-${cIndex}`)"
                      type="file"
                      class="hidden"
                      :accept="acceptForType(content.answerType)"
                      @change="e => handleUpload(e, cIndex, 'answer')"
                  />
                </div>
              </template>
            </div>
          </div>

          <!-- Options (uniquement pour exercise) -->
          <div v-if="formData.type === 'exercise'">
            <div class="flex items-center justify-between mb-2">
              <label class="text-xs font-semibold text-slate-600">
                {{ t('manager.discovery.options') }}
                <span class="text-slate-400 font-normal ml-1">{{ t('manager.discovery.markCorrect') }}</span>
              </label>
              <button
                  type="button"
                  class="text-indigo-600 hover:text-indigo-800 text-xs font-semibold"
                  @click="addOption(cIndex)"
              >
                + {{ t('manager.discovery.addOption') }}
              </button>
            </div>
            <div
                v-for="(opt, oIndex) in content.options"
                :key="oIndex"
                class="flex items-center gap-2 mb-2"
            >
              <input
                  v-model="opt.isCorrect"
                  type="checkbox"
                  class="w-4 h-4 rounded accent-indigo-600"
                  :title="t('manager.discovery.correctAnswer')"
              />
              <input
                  v-model="opt.value"
                  type="text"
                  class="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm bg-white"
                  :placeholder="t('manager.discovery.optionNumber', { number: oIndex + 1 })"
              />
              <input
                  v-model.number="opt.order"
                  type="number"
                  class="w-14 rounded-lg border border-slate-200 px-2 py-1.5 text-sm bg-white"
                  :placeholder="t('manager.discovery.orderShort')"
              />
              <button
                  type="button"
                  class="text-red-400 hover:text-red-600 text-xs"
                  @click="removeOption(cIndex, oIndex)"
              >
                ✕
              </button>
            </div>
            <p v-if="!content.options?.length" class="text-xs text-slate-400 italic">
              {{ t('manager.discovery.addOptionsHint') }}
            </p>
          </div>
        </div>

        <p v-if="!formData.contents.length" class="text-sm text-slate-400 italic text-center py-6">
          {{ t('manager.discovery.emptyContents') }}
        </p>
      </div>

      <!-- Boutons -->
      <div class="flex gap-3 mt-8 pt-6 border-t border-slate-200">
        <button
            type="button"
            class="flex-1 px-4 py-2 rounded-lg bg-indigo-600 text-white font-bold hover:bg-indigo-700 disabled:opacity-50"
            :disabled="isSubmitting"
            @click="handleSubmit"
        >
          {{ isSubmitting ? t('manager.discovery.saving') : (editingId ? t('manager.discovery.update') : t('manager.discovery.createSection')) }}
        </button>
        <button
            type="button"
            class="flex-1 px-4 py-2 rounded-lg bg-slate-200 text-slate-700 font-bold hover:bg-slate-300"
            @click="$emit('cancel')"
        >
          {{ t('manager.pages.cancel') }}
        </button>
      </div>
    </div>

    <!-- Toast -->
    <Transition name="toast">
      <div
          v-if="toast.show"
          class="fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg"
          :class="toast.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'"
      >
        <span class="font-medium">{{ toast.message }}</span>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from "vue";
const { t } = useI18n();
import { useDiscoveryStore } from "~/stores/discoveryStore";
import type {
  DiscoverContent,
  SectionType,
  CreateDiscoverSectionRequest,
  CreateDiscoverContentRequest,
} from "~/types/discovery";

import { useLanguageStore } from "~/stores/languageStore";

const languageStore = useLanguageStore();

// ── Props / Emits ─────────────────────────────────────────────────────────────

const props = defineProps<{
  sectionId?: string;
}>();

const emit = defineEmits<{
  cancel: [];
  saved: [];
}>();

const store = useDiscoveryStore();
const editingId = props.sectionId ?? null;

// ── Constantes UI ─────────────────────────────────────────────────────────────

const mediaTypes = computed(() => [
  { value: 'text',  label: t('manager.discovery.mediaText') },
  { value: 'audio', label: t('manager.discovery.mediaAudio')},
  { value: 'image', label: t('manager.discovery.mediaImage')},
  { value: 'video', label: t('manager.discovery.mediaVideo')},
  { value: 'file',  label: t('manager.discovery.mediaFile')},
]);

// ── État formulaire ────────────────────────────────────────────────────────────

const formData = reactive<{
  title: string;
  type: SectionType;
  language: string;
  contents: DiscoverContent[];
}>({
  title: '',
  type: 'lesson',
  language: '',
  contents: [],
});

const isSubmitting = ref(false);
const toast = reactive({ show: false, message: '', type: 'success' as 'success' | 'error' });

// ── Upload ────────────────────────────────────────────────────────────────────

const uploadRefs = ref<Record<string, HTMLInputElement | null>>({});
const uploadingMap = ref<Record<string, boolean>>({});

const setUploadRef = (el: any, key: string) => {
  if (el) uploadRefs.value[key] = el as HTMLInputElement;
};
const triggerUpload = (key: string) => uploadRefs.value[key]?.click();

const acceptForType = (type?: string) => {
  if (type === 'audio') return 'audio/*,video/mp4,.mp4,.m4a';
  if (type === 'video') return 'video/*';
  if (type === 'image') return 'image/*';
  return '*/*';
};

const handleUpload = async (event: Event, cIndex: number, field: 'question' | 'answer') => {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;

  const key = `${field === 'question' ? 'q' : 'a'}-${cIndex}`;
  uploadingMap.value[key] = true;
  console.log('le fichier : ', file)
  console.log('le type : ', typeof file, file instanceof File)
  try {
    const extension = file.name.split('.').pop()
    const safeName = `image-${Date.now()}.${extension}`
    const safeFile = new File([file], safeName, { type: file.type })
    const data = await store.uploadAdminMedia(safeFile);
    //console.log('le data : ', data)
    // enlever l'url
    //const config = useRuntimeConfig();
    //const baseUrl = config.public.apiBase
    //const url = baseUrl  + data;
    //console.log('le url : ', url)

    if (data) {
      const content = formData.contents[cIndex];
      if (content) {
        if (field === 'question') content.questionValue = data;
        else content.answerValue = data;
      }
      showToast(t('manager.discovery.uploadSuccess'));
      console.log('Reponse backend', data)
    } else {
      showToast(t('manager.discovery.uploadFailure'), 'error');
    }
  } catch {
    showToast(t('manager.discovery.uploadError'), 'error');
  } finally {
    uploadingMap.value[key] = false;
    target.value = '';
  }
};

// ── Gestion contenus ──────────────────────────────────────────────────────────

const addContent = () => {
  formData.contents.push({
    order: formData.contents.length,
    questionType: 'text',
    questionValue: '',
    answerType: undefined,
    answerValue: '',
    options: [],
  });
};

const removeContent = (index: number) => {
  formData.contents.splice(index, 1);
};

const addOption = (cIndex: number) => {
  const c = formData.contents[cIndex];
  if (!c) return;
  if (!c.options) c.options = [];
  c.options.push({ value: '', isCorrect: false, order: c.options.length });
};

const removeOption = (cIndex: number, oIndex: number) => {
  formData.contents[cIndex]?.options?.splice(oIndex, 1);
};

// ── Toast ─────────────────────────────────────────────────────────────────────

const showToast = (message: string, type: 'success' | 'error' = 'success') => {
  toast.show = true;
  toast.message = message;
  toast.type = type;
  setTimeout(() => (toast.show = false), 3000);
};

// ── Chargement édition ────────────────────────────────────────────────────────

const loadSectionForEdit = async () => {
  if (!editingId) return;
  let section = store.adminSections.find(s => s.id === editingId);
  if (!section) {
    await store.fetchAdminSections();
    section = store.adminSections.find(s => s.id === editingId);
  }
  if (section) {
    formData.title    = section.title;
    formData.type     = section.type;
    formData.language = section.language;
    formData.contents = JSON.parse(JSON.stringify(section.contents ?? []));
  } else {
    showToast(t('manager.discovery.sectionNotFound'), 'error');
  }
};

// ── Soumission ────────────────────────────────────────────────────────────────

const handleSubmit = async () => {
  if (!formData.title.trim()) {
    showToast(t('manager.discovery.titleRequired'), 'error');
    return;
  }
  if (!formData.language.trim()) {
    showToast(t('manager.discovery.languageRequired'), 'error');
    return;
  }
  for (const c of formData.contents) {
    if (!c.questionValue.trim()) {
      showToast(t('manager.discovery.questionRequired'), 'error');
      return;
    }
  }

  isSubmitting.value = true;

  try {
    // Payload section — exactement ce qu'attend l'API
    const sectionPayload: CreateDiscoverSectionRequest = {
      title:    formData.title.trim(),
      type:     formData.type,
      language: formData.language.trim(),
    };

    let sectionId: string;

    if (editingId) {
      const result = await store.updateAdminSection(editingId, sectionPayload);
      if (!result) {
        showToast(t('manager.discovery.updateError'), 'error');
        return;
      }
      sectionId = editingId;

      // Sync contenus
      const existing = store.adminSections.find(s => s.id === editingId)?.contents ?? [];
      for (const content of formData.contents) {
        const payload: CreateDiscoverContentRequest = buildContentPayload(content);
        if (content.id) {
          await store.updateContent(content.id, payload);
        } else {
          await store.addContentToSection(sectionId, payload);
        }
      }
      // Supprimer les contenus retirés
      for (const ex of existing) {
        if (ex.id && !formData.contents.some(c => c.id === ex.id)) {
          await store.deleteContent(sectionId, ex.id);
        }
      }
      showToast(t('manager.discovery.sectionUpdated'));
    } else {
      const result = await store.createAdminSection(sectionPayload);
      if (!result?.id) {
        showToast(t('manager.discovery.createError'), 'error');
        return;
      }
      sectionId = result.id;

      for (const content of formData.contents) {
        await store.addContentToSection(sectionId, buildContentPayload(content));
      }
      showToast(t('manager.discovery.sectionCreated'));
    }

    emit('saved');
  } catch (err: any) {
    showToast(t('manager.discovery.saveError'), 'error');
  } finally {
    isSubmitting.value = false;
  }
};

// Construit le payload contenu propre
const buildContentPayload = (content: DiscoverContent): CreateDiscoverContentRequest => ({
  ...(content.order !== undefined ? { order: content.order } : {}),
  questionType:  content.questionType,
  questionValue: content.questionValue,
  ...(content.answerType  ? { answerType:  content.answerType  } : {}),
  ...(content.answerValue ? { answerValue: content.answerValue } : {}),
  ...(content.options?.length ? { options: content.options } : {}),
});

// ── Init ──────────────────────────────────────────────────────────────────────

onMounted(async () => {
  if (!languageStore.languages.length) {
    await languageStore.fetchLanguages();
  }
  if (editingId) await loadSectionForEdit();
});
</script>

<style scoped>
.toast-enter-active, .toast-leave-active { transition: all 0.3s ease; }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translateY(12px); }
</style>
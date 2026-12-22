<template>
  <div class="page-root">
    <div class="page-hero">
      <div>
        <h1 class="page-heading">{{ t('manager.pages.discoveryTitle') }}</h1>
        <p class="page-sub">{{ t('manager.pages.discoveryDescription') }}</p>
      </div>
    </div>

    <div v-if="store.isLoadingLanguages" class="state-card">
      <div class="spinner"></div>
      <p>{{ t('manager.pages.languagesLoading') }}</p>
    </div>

    <template v-else>
      <div v-if="store.error" class="error-card">{{ t('manager.pages.actionFailed') }}</div>

      <div v-if="languages.length" class="layout">
        <aside class="language-panel">
          <div class="panel-heading">
            <h2>{{ t('manager.pages.languages') }}</h2>
            <span>{{ languages.length }}</span>
          </div>
          <button
            v-for="language in languages"
            :key="language.id || language.code"
            type="button"
            class="language-item"
            :class="{ active: selectedCode === language.code }"
            @click="selectLanguage(language)"
          >
            <span class="language-avatar">{{ language.code?.slice(0, 2) }}</span>
            <span class="language-text">
              <strong>{{ language.name || language.code }}</strong>
              <small>{{ language.code }}</small>
            </span>
          </button>
        </aside>

        <main class="content-panel">
          <div v-if="!selectedCode" class="placeholder">
            <div class="placeholder-icon">◎</div>
            <h2>{{ t('manager.pages.selectLanguage') }}</h2>
            <p>{{ t('manager.pages.selectLanguageHint') }}</p>
          </div>

          <div v-else-if="loadingDetail" class="state-card">
            <div class="spinner"></div>
            <p>{{ t('manager.pages.loadingPreview') }}</p>
          </div>

          <template v-else>
            <section v-if="preview" class="language-summary">
              <div class="summary-icon">{{ preview.code?.slice(0, 2) }}</div>
              <div>
                <span class="eyebrow">{{ t('manager.pages.language') }}</span>
                <h2>{{ preview.name || selectedLanguage?.name }}</h2>
                <p>{{ preview.description || selectedLanguage?.description || t('manager.pages.descriptionUnavailable') }}</p>
              </div>
            </section>

            <section class="section-block">
              <div class="section-title">
                <div>
                  <span class="eyebrow">{{ t('manager.pages.pedagogicalPreview') }}</span>
                  <h2>{{ t('manager.pages.languageProgram') }}</h2>
                </div>
                <span class="count">{{ t('manager.pages.levelsCount', { count: previewLevels.length }) }}</span>
              </div>

              <div v-if="previewLevels.length" class="levels">
                <article v-for="level in previewLevels" :key="level.id" class="level-card">
                  <div class="level-head">
                    <span class="level-code">{{ level.code || level.index + 1 }}</span>
                    <div>
                      <h3>{{ level.name }}</h3>
                      <p>{{ level.description || t('manager.pages.noDescription') }}</p>
                    </div>
                  </div>
                  <div v-if="level.themes?.length" class="themes">
                    <div v-for="theme in level.themes" :key="theme.id" class="theme">
                      <span class="theme-number">{{ (theme.index ?? 0) + 1 }}</span>
                      <div>
                        <strong>{{ theme.title }}</strong>
                        <p>{{ theme.description || t('manager.pages.noDescription') }}</p>
                      </div>
                    </div>
                  </div>
                  <p v-else class="muted">{{ t('manager.pages.noThemes') }}</p>
                </article>
              </div>
              <div v-else class="empty-inline">{{ t('manager.pages.noLevels') }}</div>
            </section>

            <section class="section-block demo-block">
              <div class="section-title">
                <div>
                  <span class="eyebrow">{{ t('manager.pages.publicContent') }}</span>
                  <h2>{{ t('manager.pages.demonstration') }}</h2>
                </div>
                <span v-if="demoSubTheme" class="demo-badge">{{ t('manager.pages.demonstration') }}</span>
              </div>

              <template v-if="demoSubTheme">
                <div class="demo-context">
                  <div>
                    <span>{{ t('manager.pages.subTheme') }}</span>
                    <strong>{{ demoSubTheme.title }}</strong>
                  </div>
                  <div v-if="demoSubTheme.description">
                    <span>{{ t('manager.pages.description') }}</span>
                    <p>{{ demoSubTheme.description }}</p>
                  </div>
                </div>

                <div v-if="demoCourses.length" class="contents">
                  <article v-for="content in demoCourses" :key="content.id" class="content-card">
                    <div class="content-head">
                      <span class="content-type">{{ t('manager.pages.course') }}</span>
                      <h3>{{ content.title }}</h3>
                    </div>
                    <p v-if="content.summary" class="content-summary">{{ content.summary }}</p>
                    <div v-if="content.blocks?.length" class="blocks">
                      <div v-for="block in sortedBlocks(content.blocks)" :key="block.id" class="block">
                        <span>{{ block.caption || block.sectionType }}</span>
                        <p>{{ block.content }}</p>
                      </div>
                    </div>
                  </article>
                </div>

                <div v-if="demoExercises.length" class="exercise-section">
                  <h3>{{ t('manager.pages.demoExercises') }}</h3>
                  <article v-for="exercise in demoExercises" :key="exercise.id" class="exercise-card">
                    <div>
                      <span class="content-type exercise">{{ t('manager.pages.exercise') }}</span>
                      <h4>{{ exercise.title }}</h4>
                    </div>
                    <p v-if="exercise.statement" class="exercise-statement">{{ exercise.statement }}</p>
                    <p class="question">{{ exercise.question }}</p>
                    <div class="answers">
                      <label v-for="answerOption in exercise.possibleAnswers || []" :key="answerOption" class="answer">
                        <input v-model="exerciseAnswers[exercise.id]" type="radio" :value="answerOption" />
                        <span>{{ answerOption }}</span>
                      </label>
                    </div>
                    <button
                      type="button"
                      class="try-button"
                      :disabled="!exerciseAnswers[exercise.id]"
                      @click="tryExercise(exercise)"
                    >
                      {{ t('manager.pages.testAnswer') }}
                    </button>
                    <div v-if="attemptResults[exercise.id]" class="attempt-result" :class="attemptResults[exercise.id].isCorrect ? 'correct' : 'incorrect'">
                      {{ attemptResults[exercise.id].isCorrect ? t('manager.pages.correctAnswer') : t('manager.pages.incorrectAnswer') }}
                      <p v-if="attemptResults[exercise.id].explanation">{{ attemptResults[exercise.id].explanation }}</p>
                    </div>
                  </article>
                </div>
              </template>
              <p v-else class="empty-inline">{{ t('manager.pages.noDemo') }}</p>
            </section>
          </template>
        </main>
      </div>
      <div v-else class="empty-card">{{ t('manager.pages.noLanguages') }}</div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { useDiscoveryStore } from "~/stores/discoveryStore";
import type {
  DiscoveryDemoAttemptResult,
  DiscoveryDemoBlock,
  DiscoveryDemoContent,
  DiscoveryDemoResponse,
  DiscoveryLanguage,
  DiscoveryLanguagePreview,
} from '~/types/discovery'

definePageMeta({ layout: "gestionnaire" });
const { t } = useI18n()

const store = useDiscoveryStore();
const selectedCode = ref("");
const selectedLanguage = ref<DiscoveryLanguage | null>(null);
const preview = ref<DiscoveryLanguagePreview | null>(null);
const demo = ref<DiscoveryDemoResponse | null>(null);
const loadingDetail = ref(false);
const exerciseAnswers = ref<Record<string, string>>({});
const attemptResults = ref<Record<string, DiscoveryDemoAttemptResult>>({});

const languages = computed(() => store.languages);
const previewLevels = computed(() => preview.value?.levels || []);
const demoSubTheme = computed(() => demo.value?.subTheme || null);
const demoContents = computed(() => Array.isArray(demo.value?.contents) ? demo.value.contents : []);
const demoCourses = computed(() => demoContents.value.filter((content) => content.contentType === "course"));
const demoExercises = computed(() => demoContents.value.filter((content) => content.contentType === "exercise"));

const sortedBlocks = (blocks: DiscoveryDemoBlock[] = []) =>
  [...blocks].sort((a, b) => (a.index ?? 0) - (b.index ?? 0));

const selectLanguage = async (language: DiscoveryLanguage) => {
  selectedCode.value = language.code;
  selectedLanguage.value = language;
  preview.value = null;
  demo.value = null;
  exerciseAnswers.value = {};
  attemptResults.value = {};
  loadingDetail.value = true;

  const [previewResult, demoResult] = await Promise.all([
    store.fetchLanguagePreview(language.code),
    store.fetchLanguageDemo(language.code),
  ]);
  preview.value = previewResult;
  demo.value = demoResult;
  loadingDetail.value = false;
};

const tryExercise = async (exercise: DiscoveryDemoContent) => {
  const answer = exerciseAnswers.value[exercise.id];
  if (!exercise.id || !answer) return;
  const result = await store.tryDemo(exercise.id, answer);
  if (result) attemptResults.value[exercise.id] = result;
};

onMounted(async () => {
  await store.fetchLanguages();
});
</script>

<style scoped>
.page-root { padding: 32px; }
.page-hero { margin-bottom: 24px; }
.page-heading { margin: 0; font-size: 22px; font-weight: 700; color: #111827; }
.page-sub { margin: 4px 0 0; color: #9ca3af; font-size: 13px; }
.layout { display: grid; grid-template-columns: 250px minmax(0, 1fr); gap: 20px; align-items: start; }
.language-panel, .content-panel { background: #fff; border-radius: 14px; box-shadow: 0 0 0 1px rgba(0,0,0,.06); }
.language-panel { padding: 16px; position: sticky; top: 20px; }
.panel-heading { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.panel-heading h2 { margin: 0; font-size: 15px; }
.panel-heading span { background: #f1f5f9; color: #64748b; border-radius: 999px; padding: 3px 8px; font-size: 12px; }
.language-item { width: 100%; display: flex; align-items: center; gap: 10px; border: 1px solid transparent; background: transparent; border-radius: 10px; padding: 9px; margin-bottom: 6px; cursor: pointer; text-align: left; }
.language-item:hover { background: #f8fafc; }
.language-item.active { background: #f0fdf4; border-color: #bbf7d0; }
.language-avatar, .summary-icon { display: grid; place-items: center; background: #16a34a; color: white; border-radius: 10px; font-weight: 700; text-transform: uppercase; flex-shrink: 0; }
.language-avatar { width: 38px; height: 38px; font-size: 12px; }
.language-text { display: flex; flex-direction: column; min-width: 0; }
.language-text strong { color: #111827; font-size: 13px; }
.language-text small { color: #94a3b8; }
.content-panel { overflow: hidden; }
.language-summary { display: flex; gap: 16px; padding: 24px; background: linear-gradient(135deg,#f0fdf4,#fff); border-bottom: 1px solid #e5e7eb; }
.summary-icon { width: 54px; height: 54px; font-size: 16px; }
.language-summary h2 { margin: 3px 0 6px; font-size: 21px; }
.language-summary p { max-width: 800px; color: #64748b; line-height: 1.6; font-size: 13px; }
.eyebrow { color: #16a34a; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; }
.section-block { padding: 24px; border-bottom: 1px solid #edf0f2; }
.section-block:last-child { border-bottom: 0; }
.section-title { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 16px; }
.section-title h2 { margin: 3px 0 0; font-size: 17px; }
.count, .demo-badge { color: #64748b; background: #f1f5f9; border-radius: 999px; padding: 5px 9px; font-size: 11px; }
.demo-badge { color: #15803d; background: #dcfce7; }
.levels { display: grid; gap: 12px; }
.level-card { border: 1px solid #e5e7eb; border-radius: 12px; padding: 16px; }
.level-head { display: flex; gap: 12px; align-items: flex-start; }
.level-code { min-width: 38px; height: 38px; display: grid; place-items: center; background: #eff6ff; color: #2563eb; border-radius: 9px; font-size: 12px; font-weight: 700; }
.level-head h3 { margin: 0 0 4px; font-size: 15px; }
.level-head p, .theme p { color: #64748b; font-size: 12px; line-height: 1.5; margin: 0; }
.themes { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 8px; margin-top: 14px; padding-left: 50px; }
.theme { display: flex; gap: 8px; padding: 10px; background: #f8fafc; border-radius: 9px; }
.theme strong { font-size: 12px; }
.theme-number { color: #16a34a; font-size: 11px; font-weight: 700; }
.muted { color: #94a3b8; font-size: 12px; }
.demo-context { display: grid; grid-template-columns: 220px 1fr; gap: 16px; background: #f8fafc; border-radius: 12px; padding: 16px; margin-bottom: 16px; }
.demo-context span { display: block; color: #94a3b8; font-size: 11px; margin-bottom: 4px; }
.demo-context strong { font-size: 14px; }
.demo-context p { color: #64748b; font-size: 12px; margin: 0; }
.contents { display: grid; gap: 12px; }
.content-card { border: 1px solid #e5e7eb; border-radius: 12px; padding: 16px; }
.content-head { display: flex; align-items: center; gap: 10px; }
.content-head h3 { margin: 0; font-size: 15px; }
.content-type { background: #dcfce7; color: #15803d; border-radius: 999px; padding: 4px 8px; font-size: 10px; font-weight: 700; }
.content-type.exercise { background: #ffedd5; color: #c2410c; }
.content-summary { color: #64748b; font-size: 13px; }
.blocks { display: grid; gap: 8px; }
.block { border-left: 3px solid #86efac; background: #f8fafc; padding: 10px 12px; }
.block span { color: #16a34a; font-size: 10px; font-weight: 700; text-transform: uppercase; }
.block p { color: #475569; font-size: 12px; line-height: 1.55; margin: 3px 0 0; }
.exercise-section { margin-top: 20px; }
.exercise-section > h3 { font-size: 15px; }
.exercise-card { border: 1px solid #fed7aa; border-radius: 12px; padding: 16px; margin-top: 10px; }
.exercise-card h4 { display: inline; margin-left: 8px; font-size: 14px; }
.exercise-statement { color: #64748b; font-size: 12px; }
.question { font-weight: 600; font-size: 13px; }
.answers { display: grid; gap: 7px; }
.answer { display: flex; align-items: center; gap: 8px; border: 1px solid #e5e7eb; border-radius: 8px; padding: 8px 10px; font-size: 13px; cursor: pointer; }
.try-button { margin-top: 10px; border: 0; background: #16a34a; color: white; border-radius: 8px; padding: 8px 12px; font-size: 12px; }
.try-button:disabled { opacity: .45; cursor: not-allowed; }
.attempt-result { margin-top: 10px; border-radius: 8px; padding: 10px; font-size: 12px; font-weight: 700; }
.attempt-result.correct { background: #dcfce7; color: #166534; }
.attempt-result.incorrect { background: #fee2e2; color: #991b1b; }
.attempt-result p { margin: 4px 0 0; font-weight: 400; }
.placeholder, .state-card, .empty-card, .empty-inline { text-align: center; color: #64748b; }
.placeholder { padding: 90px 20px; }
.placeholder-icon { color: #16a34a; font-size: 44px; }
.placeholder h2 { color: #111827; }
.state-card { padding: 60px; }
.spinner { width: 26px; height: 26px; border: 3px solid #e5e7eb; border-top-color: #16a34a; border-radius: 50%; animation: spin .7s linear infinite; margin: 0 auto 10px; }
@keyframes spin { to { transform: rotate(360deg); } }
.error-card { background: #fee2e2; color: #991b1b; padding: 14px; border-radius: 10px; margin-bottom: 16px; }
.empty-card { background: white; border-radius: 14px; padding: 60px; }
.empty-inline { padding: 18px; background: #f8fafc; border-radius: 10px; }
@media (max-width: 900px) {
  .layout { grid-template-columns: 1fr; }
  .language-panel { position: static; }
  .themes { grid-template-columns: 1fr; padding-left: 0; }
  .demo-context { grid-template-columns: 1fr; }
}
</style>

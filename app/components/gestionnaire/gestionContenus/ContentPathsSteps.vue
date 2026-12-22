<script setup lang="ts">
import type { LearningPath, Step } from '~/types/learning'

defineProps<{
  parcours: LearningPath[]
  steps: Record<string, Step[]>
  loading: boolean
}>()

const { t } = useI18n()
</script>

<template>
  <section class="space-y-6 mb-8">
    <h3 class="text-lg font-bold text-gray-900 flex items-center gap-2">
      <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5 text-[#000099]" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
      </svg>
      {{ t('manager.content.pathsAndSteps') }}
    </h3>

    <div v-if="!loading && parcours.length === 0" class="text-center py-8 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">
      <p class="text-gray-400 text-sm font-medium">{{ t('manager.content.noPaths') }}</p>
    </div>

    <div v-else-if="parcours.length > 0" class="space-y-4">
      <article v-for="path in parcours" :key="path.id" class="border border-gray-100 rounded-2xl overflow-hidden bg-white shadow-sm">
        <header class="p-4 bg-gray-50 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h4 class="font-bold text-gray-900 text-sm">{{ path.title }}</h4>
            <p class="text-[10px] text-gray-500 line-clamp-1">{{ path.description }}</p>
          </div>
          <span class="px-2 py-0.5 bg-blue-100 text-blue-700 text-[10px] font-bold rounded-full uppercase">{{ t('manager.content.path') }}</span>
        </header>

        <div class="p-4">
          <h5 class="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-3">{{ t('manager.content.pathSteps') }}</h5>
          <div v-if="!steps[String(path.id).trim()]?.length" class="text-xs text-gray-400 italic">
            {{ t('manager.content.noSteps') }}
          </div>
          <div v-else class="space-y-2">
            <div v-for="step in steps[String(path.id).trim()] ?? []" :key="step.id" class="flex items-center gap-3 p-2 rounded-xl hover:bg-gray-50 transition-colors border border-transparent hover:border-gray-100">
              <div class="w-8 h-8 rounded-lg bg-[#00ced1]/10 flex items-center justify-center text-[#000099] font-bold text-xs">
                {{ step.index || '•' }}
              </div>
              <div class="flex-1 min-w-0">
                <p class="text-xs font-semibold text-gray-900 truncate">{{ step.title }}</p>
                <div class="flex items-center gap-2 mt-0.5">
                  <span class="text-[9px] px-1.5 py-0.5 rounded bg-gray-100 text-gray-500 font-medium uppercase tracking-wider">{{ step.stepType }}</span>
                  <span v-if="step.estimatedMinutes" class="text-[9px] text-gray-400 flex items-center gap-1">
                    <svg xmlns="http://www.w3.org/2000/svg" class="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    {{ step.estimatedMinutes }} min
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </article>
    </div>
  </section>
</template>

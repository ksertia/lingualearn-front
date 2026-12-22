<template>
  <div class="page-root">

    <!-- Hero -->
    <div class="page-hero">
      <button class="btn-back" @click="goBack" :title="t('trainerModule.common.back')" :aria-label="t('trainerModule.common.back')">
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" class="back-ico">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
        </svg>
      </button>
      <div>
        <h1 class="page-heading">{{ t('trainerModule.contents.title') }}</h1>
        <p class="page-sub">{{ t('trainerModule.contents.subtitle') }}</p>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="contentStore.isLoading && !contentStore.contents.length" class="state-center">
      <div class="spinner"></div>
      <p class="state-text">{{ t('trainerModule.contents.loading') }}</p>
    </div>

    <!-- Error -->
    <div v-else-if="contentStore.error && !contentStore.contents.length" class="error-card">
      <svg class="error-ico" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <p class="error-title">{{ t(contentStore.error || 'trainerModule.contents.loadError') }}</p>
      <p class="error-sub">{{ t('trainerModule.common.retry') }}</p>
    </div>

    <template v-else>

      <!-- Toast -->
      <div v-if="toast.message" class="toast" :class="toast.type === 'success' ? 'toast--ok' : 'toast--err'">
        {{ toast.message }}
      </div>

      <!-- Create form -->
      <div class="card">
        <h3 class="card-title">{{ t('trainerModule.contents.createTitle') }}</h3>

        <div class="form-grid">
          <div class="field">
            <label class="field-label">{{ t('trainerModule.common.title') }}</label>
            <input v-model="form.title" type="text" class="field-input" :placeholder="t('trainerModule.contents.titlePlaceholder')" />
          </div>
          <div class="field">
            <label class="field-label">{{ t('trainerModule.contents.typeLabel') }}</label>
            <select v-model="form.contentType" class="field-input">
              <option value="course">{{ t('trainerModule.contents.type.course') }}</option>
              <option value="video">{{ t('trainerModule.contents.type.video') }}</option>
              <option value="exercise">{{ t('trainerModule.contents.type.exercise') }}</option>
              <option value="resource">{{ t('trainerModule.contents.type.resource') }}</option>
            </select>
          </div>
        </div>

        <ContentTypeFields :form="form" :uploading="isUploading" @upload="onUpload" />

        <p v-if="formError" class="form-error">{{ formError }}</p>
        <div class="form-actions">
          <button class="btn-primary" @click="addContent">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" class="btn-ico">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            {{ t('trainerModule.contents.create') }}
          </button>
        </div>
      </div>

      <!-- List -->
      <div class="card card--flush">
        <div class="card-header">
          <h3 class="card-title">{{ t('trainerModule.contents.existing') }}</h3>
          <span class="badge">{{ contentStore.pagination.total ?? contentStore.contents.length }}</span>
        </div>

        <div v-if="contentStore.contents.length" class="table-wrap">
          <table class="tbl">
            <thead>
              <tr>
                <th>#</th>
                <th>{{ t('trainerModule.common.title') }}</th>
                <th>{{ t('trainerModule.contents.typeColumn') }}</th>
                <th>{{ t('trainerModule.common.status') }}</th>
                <th>{{ t('trainerModule.common.actions') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(c, index) in contentStore.contents" :key="c.id">
                <td class="td-num">{{ (contentStore.pagination.page - 1) * contentStore.pagination.limit + index + 1 }}</td>
                <td><span class="td-title">{{ c.title }}</span></td>
                <td><span class="type-badge" :class="`type-badge--${c.contentType}`">{{ typeLabel[c.contentType] }}</span></td>
                <td>
                  <span class="status-badge" :class="c.isActive ? 'status-badge--on' : 'status-badge--off'">
                    {{ c.isActive ? t('trainerModule.common.active') : t('trainerModule.common.inactive') }}
                  </span>
                </td>
                <td>
                  <div class="row-actions">
                    <button v-if="c.contentType === 'course'" class="btn-action btn-action--go" @click="openBlocks(c)">
                      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" class="btn-action-ico">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h7" />
                      </svg>
                      {{ t('trainerModule.contents.blocks', { count: c.blocks?.length ?? 0 }) }}
                    </button>
                    <button class="btn-action btn-action--edit" @click="openEdit(c)">
                      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" class="btn-action-ico">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                      {{ t('trainerModule.common.edit') }}
                    </button>
                    <button class="btn-action btn-action--del" @click="removeContent(c)">
                      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" class="btn-action-ico">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                      {{ t('trainerModule.common.delete') }}
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-else class="empty-state">
          <div class="empty-icon">🧩</div>
          <p class="empty-title">{{ t('trainerModule.contents.emptyTitle') }}</p>
          <p class="empty-sub">{{ t('trainerModule.contents.emptyDescription') }}</p>
        </div>
      </div>

      <TrainerPagination
        :page="contentStore.pagination.page"
        :total-pages="contentStore.pagination.totalPages"
        :has-more="contentStore.pagination.hasMore"
        :loading="contentStore.isLoading"
        @page-change="loadPage"
      />

    </template>

    <!-- Edit modal -->
    <div v-if="contentToEdit" class="modal-overlay" @click.self="contentToEdit = null">
      <div class="modal-box modal-box--wide">
        <div class="edit-header">
        <p class="edit-title">{{ t('trainerModule.contents.editTitle') }}</p>
          <button class="modal-close" :title="t('trainerModule.common.close')" :aria-label="t('trainerModule.common.close')" @click="contentToEdit = null">✕</button>
        </div>

        <div class="form-grid form-grid--modal">
          <div class="field">
            <label class="field-label">{{ t('trainerModule.common.title') }}</label>
            <input v-model="editForm.title" type="text" class="field-input" />
          </div>
          <label class="field-checkbox">
            <input type="checkbox" v-model="editForm.isActive" />
            {{ t('trainerModule.contents.activeToggle') }}
          </label>
        </div>

        <ContentTypeFields :form="editForm" :locked-type="true" :uploading="isUploading" @upload="onEditUpload" />

        <p v-if="errorEdit" class="form-error">{{ errorEdit }}</p>
        <div class="del-actions">
          <button class="btn-cancel" @click="contentToEdit = null">{{ t('trainerModule.common.cancel') }}</button>
          <button class="btn-primary" @click="confirmEditContent">{{ t('trainerModule.common.save') }}</button>
        </div>
      </div>
    </div>

    <!-- Delete modal -->
    <div v-if="contentToDelete" class="modal-overlay">
      <div class="modal-box">
        <div class="del-header">
          <div class="del-icon">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" class="del-icon-svg">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </div>
          <div>
            <p class="del-title">{{ t('trainerModule.contents.deleteTitle') }}</p>
            <p class="del-sub">{{ t('trainerModule.common.deleteIrreversible') }}</p>
          </div>
        </div>
        <p class="del-msg">{{ t('trainerModule.contents.deletePrompt', { title: contentToDelete.title }) }}</p>
        <div class="del-actions">
          <button class="btn-cancel" @click="contentToDelete = null">{{ t('trainerModule.common.cancel') }}</button>
          <button class="btn-danger" @click="confirmRemoveContent">{{ t('trainerModule.common.delete') }}</button>
        </div>
      </div>
    </div>

    <!-- Blocks modal -->
    <div v-if="contentForBlocks" class="modal-overlay" @click.self="contentForBlocks = null">
      <div class="modal-box modal-box--wide">
        <div class="edit-header">
        <p class="edit-title">{{ t('trainerModule.contents.blocksTitle', { title: contentForBlocks.title }) }}</p>
          <button class="modal-close" :title="t('trainerModule.common.close')" :aria-label="t('trainerModule.common.close')" @click="contentForBlocks = null">✕</button>
        </div>

        <div v-if="!contentForBlocks.blocks?.length" class="empty-state empty-state--tight">
          <p class="empty-sub">{{ t('trainerModule.contents.noBlocks') }}</p>
        </div>

        <div v-else class="block-list">
          <div v-for="(b, idx) in sortedBlocks" :key="b.id" class="block-row">
            <div class="block-order">
              <button class="block-move" :title="t('trainerModule.common.moveUp')" :aria-label="t('trainerModule.common.moveUp')" :disabled="idx === 0" @click="moveBlock(idx, -1)">▲</button>
              <button class="block-move" :title="t('trainerModule.common.moveDown')" :aria-label="t('trainerModule.common.moveDown')" :disabled="idx === sortedBlocks.length - 1" @click="moveBlock(idx, 1)">▼</button>
            </div>
            <div class="block-info">
              <div class="block-tags">
                <span class="tag">{{ sectionLabel[b.sectionType] }}</span>
                <span class="tag tag--alt">{{ blockTypeLabel[b.blockType] }}</span>
              </div>
              <p class="block-content">{{ b.content }}</p>
              <p v-if="b.caption" class="block-caption">{{ b.caption }}</p>
            </div>
            <div class="block-actions">
              <button class="btn-action btn-action--edit" @click="openEditBlock(b)">{{ t('trainerModule.common.edit') }}</button>
              <button class="btn-action btn-action--del" @click="removeBlock(b)">{{ t('trainerModule.common.delete') }}</button>
            </div>
          </div>
        </div>

        <div class="block-form">
          <h4 class="block-form-title">{{ blockToEdit ? t('trainerModule.contents.editBlock') : t('trainerModule.contents.addBlock') }}</h4>
          <div class="form-grid form-grid--modal">
            <div class="field">
              <label class="field-label">{{ t('trainerModule.contents.section') }}</label>
              <select v-model="blockForm.sectionType" class="field-input">
                <option value="introduction">{{ t('trainerModule.contents.sectionType.introduction') }}</option>
                <option value="lesson">{{ t('trainerModule.contents.sectionType.lesson') }}</option>
                <option value="example">{{ t('trainerModule.contents.sectionType.example') }}</option>
                <option value="key_point">{{ t('trainerModule.contents.sectionType.key_point') }}</option>
                <option value="summary">{{ t('trainerModule.contents.sectionType.summary') }}</option>
              </select>
            </div>
            <div class="field">
              <label class="field-label">{{ t('trainerModule.contents.blockType') }}</label>
              <select v-model="blockForm.blockType" class="field-input">
                <option value="text">{{ t('trainerModule.contents.blockTypeLabel.text') }}</option>
                <option value="image">{{ t('trainerModule.contents.blockTypeLabel.image') }}</option>
                <option value="video">{{ t('trainerModule.contents.blockTypeLabel.video') }}</option>
                <option value="audio">{{ t('trainerModule.contents.blockTypeLabel.audio') }}</option>
                <option value="pdf">{{ t('trainerModule.contents.blockTypeLabel.pdf') }}</option>
              </select>
            </div>
            <div class="field">
              <label class="field-label">{{ blockForm.blockType === 'text' ? t('trainerModule.contents.blockTypeLabel.text') : t('trainerModule.contents.mediaUrl') }}</label>
              <textarea v-if="blockForm.blockType === 'text'" v-model="blockForm.content" class="field-input" rows="3"></textarea>
              <div v-else class="upload-row">
                <input v-model="blockForm.content" type="text" class="field-input" :placeholder="t('trainerModule.contents.fileUrlPlaceholder')" />
                <label class="btn-upload">
                  {{ isUploading ? t('trainerModule.contents.uploading') : t('trainerModule.contents.upload') }}
                  <input type="file" hidden :accept="acceptFor(blockForm.blockType)" @change="onBlockFileChange" />
                </label>
              </div>
            </div>
            <div class="field">
              <label class="field-label">{{ t('trainerModule.contents.captionOptional') }}</label>
              <input v-model="blockForm.caption" type="text" class="field-input" />
            </div>
          </div>
          <p v-if="errorBlock" class="form-error">{{ errorBlock }}</p>
          <div class="form-actions">
            <button v-if="blockToEdit" class="btn-cancel" @click="cancelEditBlock">{{ t('trainerModule.common.cancel') }}</button>
            <button class="btn-primary" @click="saveBlock">{{ blockToEdit ? t('trainerModule.common.save') : t('trainerModule.contents.addBlockButton') }}</button>
          </div>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, h, defineComponent, type PropType } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useContentStore } from '~/stores/contentStore'
import { useApiService } from '~/services/api'
import TrainerPagination from '~/components/Module-formateur/TrainerPagination.vue'
import type { Content, ContentType, ContentBlock, BlockType } from '~/types/content'
const { t } = useI18n()

definePageMeta({
  layout: 'formateur'
})

const route = useRoute()
const router = useRouter()
const subThemeId = route.params.id as string

const contentStore = useContentStore()
const apiService = useApiService()

onMounted(async () => {
  await contentStore.fetchBySubTheme(subThemeId, contentStore.getPageForSubTheme(subThemeId))
})

const loadPage = (page: number) => contentStore.fetchBySubTheme(subThemeId, page)

const goBack = () => router.back()

const typeLabel = computed<Record<ContentType, string>>(() => ({
  course: t('trainerModule.contents.type.course'),
  video: t('trainerModule.contents.type.video'),
  exercise: t('trainerModule.contents.type.exercise'),
  resource: t('trainerModule.contents.type.resource'),
}))

const sectionLabel = computed<Record<string, string>>(() => ({
  introduction: t('trainerModule.contents.sectionType.introduction'),
  lesson: t('trainerModule.contents.sectionType.lesson'),
  example: t('trainerModule.contents.sectionType.example'),
  key_point: t('trainerModule.contents.sectionType.key_point'),
  summary: t('trainerModule.contents.sectionType.summary'),
}))

const blockTypeLabel = computed<Record<string, string>>(() => ({
  text: t('trainerModule.contents.blockTypeLabel.text'),
  image: t('trainerModule.contents.blockTypeLabel.image'),
  video: t('trainerModule.contents.blockTypeLabel.video'),
  audio: t('trainerModule.contents.blockTypeLabel.audio'),
  pdf: t('trainerModule.contents.blockTypeLabel.pdf'),
}))

const toast = ref({ message: '', type: 'success' as 'success' | 'error' })
const showToast = (message: string, type: 'success' | 'error' = 'success') => {
  toast.value = { message, type }
  setTimeout(() => (toast.value.message = ''), 3000)
}

/* ================= CRÉATION ================= */
const emptyForm = () => ({
  title: '',
  contentType: 'course' as ContentType,
  summary: '',
  videoUrl: '',
  description: '',
  keyPoints: [] as string[],
  statement: '',
  question: '',
  possibleAnswers: [] as string[],
  correctAnswer: '',
  explanation: '',
  resourceType: '',
  resourceUrl: '',
  isActive: true,
})

const form = ref(emptyForm())
const formError = ref('')
const isUploading = ref(false)

const buildPayload = (f: ReturnType<typeof emptyForm>) => {
  const base: Record<string, any> = { title: f.title.trim() }
  switch (f.contentType) {
    case 'course':
      base.summary = f.summary?.trim() || null
      break
    case 'video':
      base.videoUrl = f.videoUrl?.trim() || ''
      base.description = f.description?.trim() || ''
      base.keyPoints = (f.keyPoints || []).filter(k => k.trim())
      break
    case 'exercise':
      base.statement = f.statement?.trim() || ''
      base.question = f.question?.trim() || ''
      base.possibleAnswers = (f.possibleAnswers || []).filter(a => a.trim())
      base.correctAnswer = f.correctAnswer?.trim() || ''
      base.explanation = f.explanation?.trim() || ''
      break
    case 'resource':
      base.resourceType = f.resourceType?.trim() || ''
      base.resourceUrl = f.resourceUrl?.trim() || ''
      break
  }
  return base
}

const addContent = async () => {
  formError.value = ''
  if (!form.value.title.trim()) {
    formError.value = t('trainerModule.contents.titleRequired')
    return
  }
  try {
    const payload = buildPayload(form.value)
    await contentStore.createContent({
      subThemeId,
      contentType: form.value.contentType,
      title: payload.title,
      ...payload,
    })
    showToast(t('trainerModule.contents.createSuccess', { title: payload.title }))
    form.value = emptyForm()
  } catch {
    formError.value = t('trainerModule.contents.createError')
    showToast(formError.value, 'error')
  }
}

const onUpload = ({ field, url }: { field: string, url: string }) => {
  (form.value as any)[field] = url
}

/* ================= ÉDITION ================= */
const contentToEdit = ref<Content | null>(null)
const editForm = ref(emptyForm())
const errorEdit = ref('')

const openEdit = (c: Content) => {
  contentToEdit.value = c
  editForm.value = {
    title: c.title,
    contentType: c.contentType,
    summary: c.summary || '',
    videoUrl: c.videoUrl || '',
    description: c.description || '',
    keyPoints: c.keyPoints ? [...c.keyPoints] : [],
    statement: c.statement || '',
    question: c.question || '',
    possibleAnswers: c.possibleAnswers ? [...c.possibleAnswers] : [],
    correctAnswer: c.correctAnswer || '',
    explanation: c.explanation || '',
    resourceType: c.resourceType || '',
    resourceUrl: c.resourceUrl || '',
    isActive: c.isActive,
  } as any
  errorEdit.value = ''
}

const onEditUpload = ({ field, url }: { field: string, url: string }) => {
  (editForm.value as any)[field] = url
}

const confirmEditContent = async () => {
  if (!contentToEdit.value) return
  if (!editForm.value.title.trim()) {
    errorEdit.value = t('trainerModule.contents.titleRequired')
    return
  }
  try {
    const payload = buildPayload(editForm.value)
    await contentStore.updateContent(contentToEdit.value.id, {
      title: payload.title,
      isActive: (editForm.value as any).isActive,
      ...payload,
    })
    showToast(t('trainerModule.contents.updateSuccess'))
    contentToEdit.value = null
  } catch {
    errorEdit.value = t('trainerModule.contents.updateError')
  }
}

/* ================= SUPPRESSION ================= */
const contentToDelete = ref<Content | null>(null)
const removeContent = (c: Content) => { contentToDelete.value = c }
const confirmRemoveContent = async () => {
  if (!contentToDelete.value) return
  const title = contentToDelete.value.title
  const deleted = await contentStore.deleteContent(contentToDelete.value.id)
  contentToDelete.value = null
  showToast(
    deleted ? t('trainerModule.contents.deleteSuccess', { title }) : t('trainerModule.contents.deleteError'),
    deleted ? 'success' : 'error',
  )
}

/* ================= BLOCS ================= */
const contentForBlocks = ref<Content | null>(null)
const blockToEdit = ref<ContentBlock | null>(null)
const emptyBlockForm = () => ({
  sectionType: 'lesson' as const,
  blockType: 'text' as BlockType,
  content: '',
  caption: '',
})
const blockForm = ref(emptyBlockForm())
const errorBlock = ref('')

const sortedBlocks = computed(() => {
  return [...(contentForBlocks.value?.blocks ?? [])].sort((a, b) => a.index - b.index)
})

const openBlocks = (c: Content) => {
  contentForBlocks.value = c
  blockToEdit.value = null
  blockForm.value = emptyBlockForm()
  errorBlock.value = ''
}

const openEditBlock = (b: ContentBlock) => {
  blockToEdit.value = b
  blockForm.value = {
    sectionType: b.sectionType as any,
    blockType: b.blockType,
    content: b.content,
    caption: b.caption || '',
  }
}

const cancelEditBlock = () => {
  blockToEdit.value = null
  blockForm.value = emptyBlockForm()
  errorBlock.value = ''
}

const saveBlock = async () => {
  if (!contentForBlocks.value) return
  errorBlock.value = ''
  if (!blockForm.value.content.trim()) {
    errorBlock.value = blockForm.value.blockType === 'text'
      ? t('trainerModule.contents.textRequired')
      : t('trainerModule.contents.mediaUrlRequired')
    return
  }
  try {
    if (blockToEdit.value) {
      await contentStore.updateBlock(contentForBlocks.value.id, blockToEdit.value.id, {
        sectionType: blockForm.value.sectionType,
        blockType: blockForm.value.blockType,
        content: blockForm.value.content.trim(),
        caption: blockForm.value.caption?.trim() || null,
      })
      showToast(t('trainerModule.contents.blockUpdateSuccess'))
    } else {
      await contentStore.createBlock(contentForBlocks.value.id, {
        sectionType: blockForm.value.sectionType,
        blockType: blockForm.value.blockType,
        content: blockForm.value.content.trim(),
        caption: blockForm.value.caption?.trim() || null,
        index: contentForBlocks.value.blocks?.length ?? 0,
      })
      showToast(t('trainerModule.contents.blockCreateSuccess'))
    }
    cancelEditBlock()
  } catch {
    errorBlock.value = t('trainerModule.contents.blockSaveError')
  }
}

const removeBlock = async (b: ContentBlock) => {
  if (!contentForBlocks.value) return
  await contentStore.deleteBlock(contentForBlocks.value.id, b.id)
  showToast(t('trainerModule.contents.blockDeleteSuccess'))
}

const moveBlock = async (idx: number, direction: -1 | 1) => {
  if (!contentForBlocks.value) return
  const list = [...sortedBlocks.value]
  const targetIdx = idx + direction
  if (targetIdx < 0 || targetIdx >= list.length) return
  const current = list[idx]
  const target = list[targetIdx]
  if (!current || !target) return
  list[idx] = target
  list[targetIdx] = current
  const orderedIds = list.map(b => b.id)
  await contentStore.reorderBlocks(contentForBlocks.value.id, orderedIds)
}

const acceptFor = (blockType: BlockType) => {
  switch (blockType) {
    case 'image': return 'image/*'
    case 'video': return 'video/*'
    case 'audio': return 'audio/*'
    case 'pdf': return 'application/pdf'
    default: return '*/*'
  }
}

const uploadFile = async (file: File, mediaType: 'image' | 'video' | 'audio' | 'pdf') => {
  isUploading.value = true
  try {
    const response: any = await apiService.uploadMedia(mediaType, file)
    const data = response?.data ?? response
    return data?.url || data?.mediaUrl || ''
  } catch {
    showToast(t('trainerModule.contents.uploadError'), 'error')
    return ''
  } finally {
    isUploading.value = false
  }
}

const onBlockFileChange = async (e: Event) => {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const mediaType = blockForm.value.blockType as 'image' | 'video' | 'audio' | 'pdf'
  const url = await uploadFile(file, mediaType)
  if (url) blockForm.value.content = url
  input.value = ''
}

/* ================= COMPOSANT CHAMPS DYNAMIQUES ================= */
const ContentTypeFields = defineComponent({
  props: {
    form: { type: Object as PropType<any>, required: true },
    lockedType: { type: Boolean, default: false },
    uploading: { type: Boolean, default: false },
  },
  emits: ['upload'],
  setup(props, { emit }) {
    const addListItem = (field: string) => {
      if (!Array.isArray(props.form[field])) props.form[field] = []
      props.form[field].push('')
    }
    const removeListItem = (field: string, i: number) => {
      props.form[field].splice(i, 1)
    }
    const handleUpload = async (field: string, mediaType: 'image' | 'video' | 'audio' | 'pdf', e: Event) => {
      const input = e.target as HTMLInputElement
      const file = input.files?.[0]
      if (!file) return
      const url = await uploadFile(file, mediaType)
      if (url) emit('upload', { field, url })
      input.value = ''
    }

    return () => {
      const f = props.form
      const listField = (label: string, field: string, placeholder: string) => h('div', { class: 'field' }, [
        h('label', { class: 'field-label' }, label),
        ...(f[field] || []).map((val: string, i: number) => h('div', { class: 'list-row', key: i }, [
          h('input', {
            class: 'field-input',
            type: 'text',
            placeholder,
            value: val,
            onInput: (ev: Event) => { f[field][i] = (ev.target as HTMLInputElement).value },
          }),
          h('button', { type: 'button', class: 'btn-remove', title: t('trainerModule.common.removeItem'), 'aria-label': t('trainerModule.common.removeItem'), onClick: () => removeListItem(field, i) }, '✕'),
        ])),
        h('button', { type: 'button', class: 'btn-add-item', onClick: () => addListItem(field) }, t('trainerModule.contents.addItem')),
      ])

      const uploadField = (label: string, field: string, mediaType: 'image' | 'video' | 'audio' | 'pdf', accept: string) => h('div', { class: 'field' }, [
        h('label', { class: 'field-label' }, label),
        h('div', { class: 'upload-row' }, [
          h('input', {
            class: 'field-input',
            type: 'text',
            placeholder: t('trainerModule.contents.url'),
            value: f[field],
            onInput: (ev: Event) => { f[field] = (ev.target as HTMLInputElement).value },
          }),
          h('label', { class: 'btn-upload' }, [
            props.uploading ? t('trainerModule.contents.uploading') : t('trainerModule.contents.upload'),
            h('input', { type: 'file', hidden: true, accept, onChange: (ev: Event) => handleUpload(field, mediaType, ev) }),
          ]),
        ]),
      ])

      if (f.contentType === 'course') {
        return h('div', { class: 'form-grid form-grid--modal' }, [
          h('div', { class: 'field' }, [
            h('label', { class: 'field-label' }, t('trainerModule.contents.fields.summary')),
            h('textarea', {
              class: 'field-input',
              rows: 2,
              value: f.summary,
              onInput: (ev: Event) => { f.summary = (ev.target as HTMLTextAreaElement).value },
            }),
          ]),
        ])
      }

      if (f.contentType === 'video') {
        return h('div', { class: 'form-grid form-grid--modal' }, [
          uploadField(t('trainerModule.contents.fields.video'), 'videoUrl', 'video', 'video/*'),
          h('div', { class: 'field' }, [
            h('label', { class: 'field-label' }, t('trainerModule.contents.fields.description')),
            h('textarea', {
              class: 'field-input',
              rows: 2,
              value: f.description,
              onInput: (ev: Event) => { f.description = (ev.target as HTMLTextAreaElement).value },
            }),
          ]),
          listField(t('trainerModule.contents.fields.keyPoints'), 'keyPoints', t('trainerModule.contents.fields.keyPointPlaceholder')),
        ])
      }

      if (f.contentType === 'exercise') {
        return h('div', { class: 'form-grid form-grid--modal' }, [
          h('div', { class: 'field' }, [
            h('label', { class: 'field-label' }, t('trainerModule.contents.fields.statement')),
            h('textarea', {
              class: 'field-input',
              rows: 2,
              value: f.statement,
              onInput: (ev: Event) => { f.statement = (ev.target as HTMLTextAreaElement).value },
            }),
          ]),
          h('div', { class: 'field' }, [
            h('label', { class: 'field-label' }, t('trainerModule.contents.fields.question')),
            h('input', {
              class: 'field-input',
              type: 'text',
              value: f.question,
              onInput: (ev: Event) => { f.question = (ev.target as HTMLInputElement).value },
            }),
          ]),
          listField(t('trainerModule.contents.fields.possibleAnswers'), 'possibleAnswers', t('trainerModule.contents.fields.answerPlaceholder')),
          h('div', { class: 'field' }, [
            h('label', { class: 'field-label' }, t('trainerModule.contents.fields.correctAnswer')),
            h('input', {
              class: 'field-input',
              type: 'text',
              value: f.correctAnswer,
              onInput: (ev: Event) => { f.correctAnswer = (ev.target as HTMLInputElement).value },
            }),
          ]),
          h('div', { class: 'field' }, [
            h('label', { class: 'field-label' }, t('trainerModule.contents.fields.explanation')),
            h('textarea', {
              class: 'field-input',
              rows: 2,
              value: f.explanation,
              onInput: (ev: Event) => { f.explanation = (ev.target as HTMLTextAreaElement).value },
            }),
          ]),
        ])
      }

      // resource
      return h('div', { class: 'form-grid form-grid--modal' }, [
        h('div', { class: 'field' }, [
          h('label', { class: 'field-label' }, t('trainerModule.contents.fields.resourceType')),
          h('input', {
            class: 'field-input',
            type: 'text',
            placeholder: t('trainerModule.contents.fields.resourceTypePlaceholder'),
            value: f.resourceType,
            onInput: (ev: Event) => { f.resourceType = (ev.target as HTMLInputElement).value },
          }),
        ]),
        uploadField(t('trainerModule.contents.fields.resource'), 'resourceUrl', 'pdf', 'application/pdf,image/*'),
      ])
    }
  },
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
  gap: 14px;
}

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
  margin-top: 3px;
}

.btn-back {
  width: 34px; height: 34px;
  border: 1px solid #E5E7EB;
  background: #fff;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #374151;
  flex-shrink: 0;
  transition: background 0.12s, border-color 0.12s;
}
.btn-back:hover { background: #F3F4F6; border-color: #D1D5DB; }
.back-ico { width: 16px; height: 16px; }

/* Toast */
.toast {
  padding: 10px 16px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
}
.toast--ok { background: #DCFCE7; color: #166534; border: 1px solid #BBF7D0; }
.toast--err { background: #FEE2E2; color: #991B1B; border: 1px solid #FECACA; }

/* Loading */
.state-center {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80px 0;
  gap: 12px;
}
.spinner {
  width: 28px; height: 28px;
  border: 2.5px solid #E5E7EB;
  border-top-color: #16A34A;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }
.state-text { font-size: 13px; color: #9CA3AF; }

/* Error */
.error-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 48px 32px;
  gap: 8px;
  background: #FEF2F2;
  border-radius: 12px;
  border: 1px solid #FECACA;
  text-align: center;
}
.error-ico { width: 28px; height: 28px; color: #EF4444; }
.error-title { font-size: 14px; font-weight: 600; color: #111827; margin: 0; }
.error-sub { font-size: 13px; color: #9CA3AF; margin: 0; }

/* Cards */
.card {
  background: #FFFFFF;
  border-radius: 12px;
  padding: 20px 22px;
  box-shadow: 0 1px 2px rgba(0,0,0,0.04), 0 0 0 1px rgba(0,0,0,0.06);
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.card--flush { padding: 0; gap: 0; overflow: hidden; }
.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 22px;
  border-bottom: 1px solid #F3F4F6;
}
.card-title { font-size: 14px; font-weight: 600; color: #111827; margin: 0; }
.badge {
  padding: 2px 9px;
  background: rgba(22,163,74,0.1);
  color: #16A34A;
  font-size: 11px;
  font-weight: 600;
  border-radius: 20px;
  border: 1px solid rgba(22,163,74,0.2);
}

/* Form */
.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}
.form-grid--modal { grid-template-columns: 1fr; }
.field { display: flex; flex-direction: column; gap: 6px; }
.field-label { font-size: 12px; font-weight: 500; color: #374151; }
.field-input {
  width: 100%;
  padding: 9px 12px;
  border: 1px solid #E5E7EB;
  border-radius: 8px;
  font-size: 13px;
  color: #111827;
  background: #FAFAFA;
  outline: none;
  transition: border-color 0.15s, background 0.15s;
  font-family: inherit;
  box-sizing: border-box;
  resize: vertical;
}
.field-input:focus { border-color: #16A34A; background: #fff; }
.field-checkbox {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #374151;
  cursor: pointer;
}
.form-error {
  font-size: 12px;
  color: #DC2626;
  background: #FEF2F2;
  padding: 8px 12px;
  border-radius: 6px;
  border: 1px solid #FECACA;
  margin: 0;
}
.form-actions { display: flex; justify-content: flex-end; }

.list-row { display: flex; gap: 8px; align-items: center; margin-bottom: 6px; }
.list-row .field-input { flex: 1; }
.btn-remove {
  width: 26px; height: 26px;
  border: 1px solid #E5E7EB;
  background: #fff;
  border-radius: 6px;
  color: #DC2626;
  cursor: pointer;
  flex-shrink: 0;
}
.btn-remove:hover { background: #FEF2F2; }
.btn-add-item {
  border: 1px dashed #D1D5DB;
  background: transparent;
  color: #16A34A;
  font-size: 12px;
  font-weight: 500;
  border-radius: 6px;
  padding: 6px 10px;
  cursor: pointer;
  font-family: inherit;
}
.btn-add-item:hover { background: #F0FDF4; }

.upload-row { display: flex; gap: 8px; }
.upload-row .field-input { flex: 1; }
.btn-upload {
  display: inline-flex;
  align-items: center;
  padding: 9px 14px;
  border: 1px solid #E5E7EB;
  background: #fff;
  border-radius: 8px;
  font-size: 12.5px;
  font-weight: 500;
  color: #374151;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.12s;
}
.btn-upload:hover { background: #F3F4F6; }

.btn-primary {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background: #16A34A;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  box-shadow: 0 1px 3px rgba(22,163,74,.3);
  transition: background 0.15s;
  font-family: inherit;
}
.btn-primary:hover { background: #15803D; }
.btn-ico { width: 14px; height: 14px; }

/* Table */
.table-wrap { overflow-x: auto; }
.tbl { width: 100%; border-collapse: collapse; }
.tbl th {
  padding: 10px 16px;
  text-align: left;
  font-size: 11px;
  font-weight: 600;
  color: #6B7280;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  background: #F9FAFB;
  border-bottom: 1px solid #F3F4F6;
}
.tbl td {
  padding: 14px 16px;
  border-bottom: 1px solid #F9FAFB;
  vertical-align: middle;
}
.tbl tbody tr:last-child td { border-bottom: none; }
.tbl tbody tr:hover td { background: #FAFAFA; }
.td-num { font-size: 13px; font-weight: 600; color: #374151; width: 48px; }
.td-title { font-size: 13px; font-weight: 600; color: #111827; }
.row-actions { display: flex; gap: 8px; flex-wrap: wrap; }

.type-badge {
  font-size: 11px;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 20px;
  display: inline-block;
}
.type-badge--course { background: rgba(22,163,74,0.1); color: #16A34A; }
.type-badge--video { background: rgba(37,99,235,0.1); color: #2563EB; }
.type-badge--exercise { background: rgba(217,119,6,0.1); color: #D97706; }
.type-badge--resource { background: rgba(124,58,237,0.1); color: #7C3AED; }

.status-badge {
  font-size: 11px;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 20px;
  display: inline-block;
}
.status-badge--on { background: rgba(22,163,74,0.1); color: #16A34A; }
.status-badge--off { background: #F3F4F6; color: #6B7280; }

.btn-action {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 12px;
  border: none;
  border-radius: 7px;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.13s;
  font-family: inherit;
}
.btn-action-ico { width: 13px; height: 13px; }
.btn-action--go { background: rgba(22,163,74,0.1); color: #15803D; }
.btn-action--go:hover { background: rgba(22,163,74,0.18); }
.btn-action--edit { background: rgba(37,99,235,0.08); color: #2563EB; }
.btn-action--edit:hover { background: rgba(37,99,235,0.15); }
.btn-action--del { background: rgba(220,38,38,0.08); color: #DC2626; }
.btn-action--del:hover { background: rgba(220,38,38,0.14); }

/* Empty */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 56px 32px;
  gap: 8px;
  text-align: center;
}
.empty-state--tight { padding: 24px 12px; }
.empty-icon { font-size: 36px; }
.empty-title { font-size: 14px; font-weight: 600; color: #111827; margin: 0; }
.empty-sub { font-size: 13px; color: #9CA3AF; margin: 0; max-width: 340px; }

/* Modal */
.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
  background: rgba(0,0,0,0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  overflow-y: auto;
}
.modal-box {
  background: #fff;
  border-radius: 14px;
  padding: 24px;
  width: 100%;
  max-width: 420px;
  box-shadow: 0 20px 40px rgba(0,0,0,0.12);
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-height: 90vh;
  overflow-y: auto;
}
.modal-box--wide { max-width: 560px; }
.edit-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.edit-title { font-size: 14px; font-weight: 600; color: #111827; margin: 0; }
.modal-close {
  background: none;
  border: none;
  font-size: 16px;
  color: #9CA3AF;
  cursor: pointer;
  line-height: 1;
}
.modal-close:hover { color: #374151; }
.del-header { display: flex; align-items: center; gap: 12px; }
.del-icon {
  width: 40px; height: 40px;
  border-radius: 10px;
  background: rgba(220,38,38,0.08);
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
  color: #DC2626;
}
.del-icon-svg { width: 18px; height: 18px; }
.del-title { font-size: 14px; font-weight: 600; color: #111827; margin: 0; }
.del-sub { font-size: 12px; color: #9CA3AF; margin: 2px 0 0; }
.del-msg { font-size: 13px; color: #6B7280; margin: 0; line-height: 1.5; }
.del-name { font-weight: 600; color: #111827; }
.del-actions { display: flex; justify-content: flex-end; gap: 10px; }
.btn-cancel {
  padding: 8px 16px;
  border: 1px solid #E5E7EB;
  background: #fff;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
  color: #374151;
  cursor: pointer;
  transition: background 0.12s;
  font-family: inherit;
}
.btn-cancel:hover { background: #F9FAFB; }
.btn-danger {
  padding: 8px 16px;
  border: none;
  background: #DC2626;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
  color: white;
  cursor: pointer;
  transition: background 0.12s;
  font-family: inherit;
}
.btn-danger:hover { background: #B91C1C; }

/* Blocks */
.block-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-height: 280px;
  overflow-y: auto;
}
.block-row {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  padding: 12px;
  border: 1px solid #F3F4F6;
  border-radius: 10px;
  background: #FAFAFA;
}
.block-order { display: flex; flex-direction: column; gap: 4px; }
.block-move {
  width: 22px; height: 22px;
  border: 1px solid #E5E7EB;
  background: #fff;
  border-radius: 5px;
  font-size: 10px;
  cursor: pointer;
  color: #374151;
}
.block-move:disabled { opacity: 0.35; cursor: not-allowed; }
.block-info { flex: 1; min-width: 0; }
.block-tags { display: flex; gap: 6px; margin-bottom: 6px; }
.tag {
  font-size: 10.5px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 20px;
  background: rgba(22,163,74,0.1);
  color: #16A34A;
}
.tag--alt { background: rgba(37,99,235,0.1); color: #2563EB; }
.block-content {
  font-size: 12.5px;
  color: #374151;
  margin: 0;
  word-break: break-word;
  white-space: pre-wrap;
}
.block-caption { font-size: 11.5px; color: #9CA3AF; margin: 4px 0 0; }
.block-actions { display: flex; flex-direction: column; gap: 6px; flex-shrink: 0; }

.block-form {
  border-top: 1px solid #F3F4F6;
  padding-top: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.block-form-title { font-size: 13px; font-weight: 600; color: #111827; margin: 0; }
</style>

<script setup lang="ts">
const props = withDefaults(defineProps<{
  open: boolean
  title: string
  message: string
  confirmLabel: string
  cancelLabel: string
  variant?: 'danger' | 'primary'
  busy?: boolean
}>(), {
  variant: 'danger',
  busy: false,
})

const emit = defineEmits<{
  (event: 'confirm'): void
  (event: 'cancel'): void
}>()

const onKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && props.open && !props.busy) emit('cancel')
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="ui-dialog-backdrop" @click.self="!busy && emit('cancel')">
      <section
        class="ui-dialog"
        role="dialog"
        aria-modal="true"
        :aria-label="title"
      >
        <h2 class="ui-dialog__title">{{ title }}</h2>
        <p class="ui-dialog__message">{{ message }}</p>
        <div class="ui-dialog__actions">
          <button class="ui-dialog__button ui-dialog__button--cancel" :disabled="busy" @click="emit('cancel')">
            {{ cancelLabel }}
          </button>
          <button
            class="ui-dialog__button"
            :class="`ui-dialog__button--${variant}`"
            :disabled="busy"
            @click="emit('confirm')"
          >
            {{ confirmLabel }}
          </button>
        </div>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
.ui-dialog-backdrop { position: fixed; inset: 0; z-index: 1100; display: grid; place-items: center; padding: 20px; background: rgb(15 23 42 / 48%); }
.ui-dialog { width: min(100%, 440px); padding: 24px; border-radius: 16px; background: #fff; box-shadow: 0 24px 60px rgb(15 23 42 / 25%); }
.ui-dialog__title { margin: 0; color: #111827; font-size: 18px; font-weight: 700; }
.ui-dialog__message { margin: 10px 0 22px; color: #4b5563; font-size: 14px; line-height: 1.5; }
.ui-dialog__actions { display: flex; justify-content: flex-end; gap: 10px; }
.ui-dialog__button { min-height: 38px; padding: 0 15px; border: 0; border-radius: 9px; color: #fff; font-size: 13px; font-weight: 600; cursor: pointer; }
.ui-dialog__button:disabled { cursor: wait; opacity: .6; }
.ui-dialog__button--cancel { border: 1px solid #d1d5db; color: #374151; background: #fff; }
.ui-dialog__button--danger { background: #b91c1c; }
.ui-dialog__button--primary { background: #1d4ed8; }
</style>

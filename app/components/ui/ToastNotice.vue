<script setup lang="ts">
const props = withDefaults(defineProps<{
  visible: boolean
  message: string
  type?: 'success' | 'error' | 'info'
}>(), {
  type: 'success',
})

const emit = defineEmits<{
  (event: 'update:visible', visible: boolean): void
}>()

let timer: ReturnType<typeof setTimeout> | undefined

watch(() => [props.visible, props.message] as const, ([visible]) => {
  if (timer) clearTimeout(timer)
  if (visible) timer = setTimeout(() => emit('update:visible', false), 3000)
})

onBeforeUnmount(() => {
  if (timer) clearTimeout(timer)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="ui-toast">
      <div
        v-if="visible"
        class="ui-toast"
        :class="`ui-toast--${type}`"
        :role="type === 'error' ? 'alert' : 'status'"
        aria-live="polite"
      >
        <span class="ui-toast__icon" aria-hidden="true">
          <svg v-if="type === 'success'" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path d="m5 12 4 4L19 6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <svg v-else-if="type === 'error'" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path d="m6 6 12 12M18 6 6 18" stroke-width="2" stroke-linecap="round" />
          </svg>
          <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path d="M12 8v4m0 4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" stroke-width="2" stroke-linecap="round" />
          </svg>
        </span>
        <span>{{ message }}</span>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.ui-toast {
  position: fixed;
  z-index: 1200;
  right: 24px;
  bottom: 24px;
  display: flex;
  align-items: center;
  gap: 10px;
  max-width: min(420px, calc(100vw - 32px));
  padding: 13px 16px;
  border: 1px solid transparent;
  border-radius: 12px;
  box-shadow: 0 12px 32px rgb(15 23 42 / 18%);
  color: #fff;
  font-size: 14px;
  font-weight: 600;
}
.ui-toast--success { background: #15803d; }
.ui-toast--error { background: #b91c1c; }
.ui-toast--info { background: #1d4ed8; }
.ui-toast__icon { display: inline-flex; width: 18px; height: 18px; flex: 0 0 auto; }
.ui-toast__icon svg { width: 100%; height: 100%; }
.ui-toast-enter-active, .ui-toast-leave-active { transition: opacity 160ms ease, transform 160ms ease; }
.ui-toast-enter-from, .ui-toast-leave-to { opacity: 0; transform: translateY(8px); }
</style>

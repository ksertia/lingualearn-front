<template>
  <button
    type="button"
    class="language-switcher"
    :aria-label="locale === 'fr' ? 'Passer en anglais' : 'Switch to French'"
    :title="locale === 'fr' ? 'English' : 'Francais'"
    @click="switchLanguage"
  >
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke-width="1.8" />
      <path stroke-width="1.8" d="M3 12h18M12 3c2.3 2.5 3.5 5.5 3.5 9S14.3 18.5 12 21c-2.3-2.5-3.5-5.5-3.5-9S9.7 5.5 12 3z" />
    </svg>
    <span>{{ locale === 'fr' ? 'FR' : 'EN' }}</span>
  </button>
</template>

<script setup lang="ts">
const { locale } = useI18n()
const switchLocalePath = useSwitchLocalePath()

const switchLanguage = () => {
  const targetLocale = locale.value === 'fr' ? 'en' : 'fr'
  return navigateTo(switchLocalePath(targetLocale))
}
</script>

<style scoped>
.language-switcher {
  position: fixed;
  right: 1.25rem;
  bottom: 1.25rem;
  z-index: 100;
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  height: 2.5rem;
  padding: 0 0.75rem;
  border: 1px solid rgba(15, 23, 42, 0.12);
  border-radius: 9999px;
  background: #fff;
  color: #000099;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.16);
  font-size: 0.75rem;
  font-weight: 800;
  cursor: pointer;
}

.language-switcher svg {
  width: 1.1rem;
  height: 1.1rem;
}

.language-switcher:hover {
  background: #f8fafc;
}

.language-switcher:focus-visible {
  outline: 2px solid #00ced1;
  outline-offset: 2px;
}
</style>

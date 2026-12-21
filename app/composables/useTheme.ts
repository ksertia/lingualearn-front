export type ThemeMode = 'light' | 'dark' | 'system'

export const useTheme = () => {
  const mode = useState<ThemeMode>('theme-mode', () => 'system')
  const systemDark = useState('theme-system-dark', () => false)
  const themeCookie = useCookie<ThemeMode>('theme-mode', {
    sameSite: 'lax',
  })

  const isDark = computed(() => {
    if (mode.value === 'system') {
      return systemDark.value
    }
    return mode.value === 'dark'
  })

  const applyTheme = () => {
    if (!import.meta.client) return
    document.documentElement.classList.toggle('dark', isDark.value)
    document.documentElement.style.colorScheme = isDark.value ? 'dark' : 'light'
  }

  const setMode = (value: ThemeMode) => {
    mode.value = value
    themeCookie.value = value
    if (import.meta.client) localStorage.setItem('theme-mode', value)
    applyTheme()
  }

  const toggleDark = () => setMode(isDark.value ? 'light' : 'dark')

  onMounted(() => {
    const saved = localStorage.getItem('theme-mode') as ThemeMode | null
    mode.value = saved || themeCookie.value || 'system'
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    systemDark.value = media.matches
    applyTheme()

    const handleSystemChange = (event: MediaQueryListEvent) => {
      systemDark.value = event.matches
      applyTheme()
    }
    media.addEventListener('change', handleSystemChange)
  })

  return { mode, isDark, setMode, toggleDark, applyTheme }
}

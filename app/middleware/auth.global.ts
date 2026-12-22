export default defineNuxtRouteMiddleware(async (to) =>{
  const localePath = useLocalePath()
  const authStore = useAuthStore()

  if (authStore.token && !authStore.user) {
    await authStore.initAuth()
  }

  const publicPaths = ['/', '/connexion']
  const localizedPath = to.path.replace(/^\/(fr|en)(?=\/|$)/, '') || '/'

  if (!authStore.isAuthenticated && !publicPaths.includes(localizedPath)) {
    return navigateTo(localePath('/connexion'))
  }

  if (authStore.isAuthenticated && publicPaths.includes(localizedPath)) {
    const destination = authStore.dashboardRoute
    if (destination && !publicPaths.includes(destination)) {
      return navigateTo(localePath(destination))
    }
  }
})

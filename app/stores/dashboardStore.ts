import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useApiService } from '~/services/api'
import type { DashboardData, StatTotalResponse, UsersTotalParams } from '~/types/dashboard'

const toTotal = (response?: any) => {
    const data = response?.data ?? response
    if (typeof data === 'number') {
        return Number.isFinite(data) ? data : 0
    }
    if (data && typeof data === 'object') {
        const total = data.total ?? data.count ?? data.data?.total
        const parsed = Number(total)
        return Number.isFinite(parsed) ? parsed : 0
    }
    return 0
}

const safeTotal = async (promise: Promise<any>) => {
    try {
        return toTotal(await promise)
    } catch (err) {
        console.warn('Impossible de charger un compteur dashboard:', err)
        return 0
    }
}

export const useDashboardStore = defineStore('dashboard', () => {
    const apiService = useApiService()

    const stats = ref<DashboardData | null>(null)
    const isLoading = ref(false)
    const error = ref<string | null>(null)
    let loadedAt = 0
    let inFlight: Promise<void> | null = null
    const CACHE_TTL_MS = 5 * 60 * 1000

    async function fetchDashboardData(options?: { force?: boolean }) {
        if (inFlight) return inFlight
        if (!options?.force && stats.value && Date.now() - loadedAt < CACHE_TTL_MS) return

        isLoading.value = true
        error.value = null
        inFlight = (async () => {
          try {
            const getUsersTotal = (params?: UsersTotalParams) => {
                return safeTotal(apiService.getDashboardData(params))
            }

            const [
                usersTotal,
                usersActive,
                usersVerified,
                usersAdmin,
                usersSubAccounts,
                usersUser,
                usersWithSubscription,
                levels,
                themes,
                subThemes,
                contents,
                evaluations
            ] = await Promise.all([
                getUsersTotal(),
                getUsersTotal({ isActive: true }),
                getUsersTotal({ isVerified: true }),
                getUsersTotal({ userType: 'admin' }),
                getUsersTotal({ userType: 'sub_account' }),
                getUsersTotal({ userType: 'user' }),
                getUsersTotal({ withSubscription: true }),
                safeTotal(apiService.getAllLevelsDashboard()),
                safeTotal(apiService.getThemesTotalDashboard()),
                safeTotal(apiService.getSubThemesTotalDashboard()),
                safeTotal(apiService.getContentsTotalDashboard()),
                safeTotal(apiService.getEvaluationsTotalDashboard())
            ])

            stats.value = {
                users: {
                    total: usersTotal,
                    active: usersActive,
                    verified: usersVerified,
                    admin: usersAdmin,
                    subAccounts: usersSubAccounts,
                    user: usersUser,
                    withSubscription: usersWithSubscription
                },
                learningPaths: 0,
                levels,
                steps: 0,
                lessons: 0,
                exercises: 0,
                stepQuizzes: 0,
                themes,
                subThemes,
                contents,
                evaluations
            }
            loadedAt = Date.now()
          } catch (err: any) {
            error.value = err?.data?.message || err?.message || 'Impossible de charger les statistiques'
          } finally {
            isLoading.value = false
            inFlight = null
          }
        })()
        return inFlight
    }

    const engagementRate = computed(() => {
        if (!stats.value || stats.value.users.total === 0) return 0
        return Math.round((stats.value.users.active / stats.value.users.total) * 100)
    })

    const conversionRate = computed(() => {
        if (!stats.value || stats.value.users.total === 0) return 0
        return Math.round((stats.value.users.withSubscription / stats.value.users.total) * 100)
    })

    const verificationRate = computed(() => {
        if (!stats.value || stats.value.users.total === 0) return 0
        return Math.round((stats.value.users.verified / stats.value.users.total) * 100)
    })

    const contentDensity = computed(() => {
        if (!stats.value || stats.value.learningPaths === 0) return '0'
        return (stats.value.lessons / stats.value.learningPaths).toFixed(1)
    })

    function invalidate() {
        stats.value = null
        loadedAt = 0
    }

    return {
        stats,
        isLoading,
        error,
        fetchDashboardData,
        invalidate,
        engagementRate,
        conversionRate,
        verificationRate,
        contentDensity
    }
})

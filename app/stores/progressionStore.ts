import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { useApiService } from '~/services/api'
import { setBoundedCacheEntry } from '~/utils/cache'
import type { BaseProgression, CompleteProgression, ProgressionStats } from '~/types/progression'

interface UserStatsSnapshot {
    baseProgression: BaseProgression | null
    stats: ProgressionStats
    fetchedAt: number
}

const EMPTY_STATS: ProgressionStats = {
    totalLevels: 0,
    completedLevels: 0,
    totalModules: 0,
    completedModules: 0,
    totalPaths: 0,
    completedPaths: 0,
    totalSteps: 0,
    completedSteps: 0,
    overallProgressPercentage: 0,
    totalEstimatedHours: 0,
    completedEstimatedHours: 0
}

const ENABLE_BASE_PROGRESSION = true
const ENABLE_COMPLETE_PROGRESSION = true

const toNumber = (value: unknown) => {
    return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

const normalizeStats = (data?: Partial<ProgressionStats> | null): ProgressionStats => ({
    totalLevels: toNumber(data?.totalLevels),
    completedLevels: toNumber(data?.completedLevels),
    totalModules: toNumber(data?.totalModules),
    completedModules: toNumber(data?.completedModules),
    totalPaths: toNumber(data?.totalPaths),
    completedPaths: toNumber(data?.completedPaths),
    totalSteps: toNumber(data?.totalSteps),
    completedSteps: toNumber(data?.completedSteps),
    overallProgressPercentage: toNumber(data?.overallProgressPercentage),
    totalEstimatedHours: toNumber(data?.totalEstimatedHours),
    completedEstimatedHours: toNumber(data?.completedEstimatedHours)
})

export const useProgressionStore = defineStore('progression', () => {
    const api = useApiService()
    const stats = ref<ProgressionStats | null>(null)
    const completeProgression = ref<CompleteProgression | null>(null)
    const baseProgression = ref<BaseProgression | null>(null)
    const isLoading = ref(false)
    const USER_STATS_CACHE_TTL_MS = 30_000
    const userStatsCache = new Map<string, UserStatsSnapshot>()
    const userStatsRequests = new Map<string, Promise<UserStatsSnapshot>>()
    let activeUserStatsKey: string | null = null
    const totalXp = computed(() =>
        completeProgression.value?.overallProgress?.totalXp ??
        baseProgression.value?.overallProgress?.totalXp ??
        0
    )

    const initBaseProgression = async (userId: string, languageId: string) => {
        if (!ENABLE_BASE_PROGRESSION) return null
        try {
            const baseRes = await api.getProgression(userId, languageId)
            return baseRes?.success ? (baseRes.data ?? null) : null
        } catch (e) {
            console.warn('Progression init failed.', e)
            return null
        }
    }

    const fetchUserStats = async (userId: string, languageId: string, force = false) => {
        const key = `${userId}:${languageId}`
        activeUserStatsKey = key

        const applySnapshot = (snapshot: UserStatsSnapshot) => {
            baseProgression.value = snapshot.baseProgression
            stats.value = snapshot.stats
            completeProgression.value = null
        }

        const pendingRequest = userStatsRequests.get(key)
        if (pendingRequest) {
            const snapshot = await pendingRequest
            if (activeUserStatsKey === key) applySnapshot(snapshot)
            return
        }

        const cached = userStatsCache.get(key)
        if (!force && cached && Date.now() - cached.fetchedAt < USER_STATS_CACHE_TTL_MS) {
            applySnapshot(cached)
            return
        }

        isLoading.value = true
        const request = (async (): Promise<UserStatsSnapshot> => {
            try {
                const base = await initBaseProgression(userId, languageId)
                if (!base) {
                    return { baseProgression: null, stats: EMPTY_STATS, fetchedAt: Date.now() }
                }

                const statsRes = await api.getProgressionStats(userId, languageId)
                return {
                    baseProgression: base,
                    stats: statsRes?.success ? normalizeStats(statsRes.data) : EMPTY_STATS,
                    fetchedAt: Date.now(),
                }
            } catch (e) {
                console.warn('Erreur lors du chargement des stats (peut être normal pour un nouveau profil):', e)
                return { baseProgression: null, stats: EMPTY_STATS, fetchedAt: Date.now() }
            }
        })()
        userStatsRequests.set(key, request)

        try {
            const snapshot = await request
            setBoundedCacheEntry(userStatsCache, key, snapshot, 50)
            if (activeUserStatsKey === key) applySnapshot(snapshot)
        } finally {
            userStatsRequests.delete(key)
            isLoading.value = userStatsRequests.size > 0
        }
    }

    const fetchCompleteProgression = async (userId: string, languageId: string) => {
        if (!ENABLE_COMPLETE_PROGRESSION) {
            completeProgression.value = null
            return
        }
        isLoading.value = true
        try {
            const res = await api.getCompleteProgression(userId, languageId)
            completeProgression.value = res.success ? (res.data ?? null) : null
        } catch (e) {
            console.error('Error fetching complete progression:', e)
        } finally {
            isLoading.value = false
        }
    }

    return { stats, baseProgression, completeProgression, totalXp, isLoading, fetchUserStats, fetchCompleteProgression }
})

import { PlatformApi } from './api/platform-api'

class ApiService extends PlatformApi {}

// Keep mutable auth headers scoped to the current Nuxt app/request. A module
// singleton can carry one SSR request's access token into another request.
export const useApiService = (): ApiService => new ApiService()

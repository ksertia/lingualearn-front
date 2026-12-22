import { PlatformApi } from './api/platform-api'

class ApiService extends PlatformApi {}

let instance: ApiService | undefined

export const useApiService = (): ApiService => {
  if (!instance) instance = new ApiService()
  return instance
}

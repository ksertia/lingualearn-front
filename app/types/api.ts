/** JSON values accepted by HTTP payloads and returned by the platform API. */
export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue }

export interface ApiError {
  code?: string
  message: string
  details?: Record<string, unknown>
}

/** Common envelope used by endpoints that return `{ success, data }`. */
export interface ApiResponse<T> {
  success?: boolean
  data?: T
  message?: string
  error?: ApiError | string
  meta?: Record<string, unknown>
}

export interface ApiPagination {
  page: number
  limit: number
  total: number
  totalPages?: number
  pages?: number
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  limit: number
  totalPages?: number
  pages?: number
}

export interface UserListResponse<T> {
  users: T[]
  pagination: ApiPagination
}

export interface UploadMediaData {
  url?: string
  mediaUrl?: string
  path?: string
}

export type UploadMediaResponse =
  | string
  | (ApiResponse<string | UploadMediaData> & UploadMediaData)

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export interface PaginatedListResult<T> {
  items: T[]
  page: number
  limit: number
  total: number | null
  totalPages: number | null
  hasMore: boolean
}

type UnknownRecord = Record<string, unknown>

const asRecord = (value: unknown): UnknownRecord =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as UnknownRecord
    : {}

const asNumber = (value: unknown): number | null => {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

const firstNumber = (records: UnknownRecord[], keys: string[]): number | null => {
  for (const record of records) {
    for (const key of keys) {
      const value = asNumber(record[key])
      if (value !== null) return value
    }
  }
  return null
}

export function normalizePaginatedListResponse<T>(
  response: unknown,
  collectionKeys: string[],
  requestedPage: number,
  requestedLimit: number,
): PaginatedListResult<T> {
  const root = asRecord(response)
  const data = asRecord(root.data)
  const nestedData = asRecord(data.data)
  const records = [root, data, nestedData]
  const arrayCandidates: unknown[] = [root.data, data.data, root.items, data.items, nestedData.items]
  let items = arrayCandidates.find(Array.isArray) as T[] | undefined

  if (!items) {
    for (const record of records) {
      for (const key of collectionKeys) {
        if (Array.isArray(record[key])) {
          items = record[key] as T[]
          break
        }
      }
      if (items) break
    }
  }
  items ??= []

  const metadata = records.flatMap(record => [
    record,
    asRecord(record.pagination),
    asRecord(record.meta),
    asRecord(asRecord(record.meta).pagination),
  ])
  const page = Math.max(1, firstNumber(metadata, ['page', 'currentPage', 'current_page']) ?? requestedPage)
  const limit = Math.max(1, firstNumber(metadata, ['limit', 'perPage', 'per_page', 'pageSize', 'page_size']) ?? requestedLimit)
  const total = firstNumber(metadata, ['total', 'totalItems', 'total_items', 'totalCount', 'total_count', 'count'])
  const reportedTotalPages = firstNumber(metadata, ['totalPages', 'total_pages', 'pages', 'pageCount', 'page_count', 'lastPage', 'last_page'])
  const totalPages = reportedTotalPages ?? (total === null ? null : Math.ceil(total / limit))

  let hasMore: boolean | null = null
  for (const record of metadata) {
    const value = record.hasMore ?? record.has_more ?? record.hasNextPage ?? record.has_next_page ?? record.hasNext ?? record.has_next
    if (typeof value === 'boolean') {
      hasMore = value
      break
    }
  }

  if (hasMore === null) {
    hasMore = totalPages !== null ? page < totalPages : items.length === limit
  }

  return { items, page, limit, total, totalPages, hasMore }
}

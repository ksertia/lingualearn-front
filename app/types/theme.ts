export interface Theme {
  id: string
  moduleId: string
  title: string
  description?: string | null
  iconUrl?: string | null
  index: number
  isActive: boolean
}

export interface ThemeResponse {
  success: boolean
  data: Theme
  message: string
}

export interface ThemeCreateRequest {
  moduleId: string
  title: string
  description?: string | null
  iconUrl?: string | null
}

export interface ThemeUpdateRequest {
  title?: string
  description?: string | null
  iconUrl?: string | null
  index?: number
  isActive?: boolean
}

export interface SubTheme {
  id: string
  themeId: string
  title: string
  description?: string | null
  index: number
  isActive: boolean
  isDemo?: boolean
}

export interface SubThemeResponse {
  success: boolean
  data: SubTheme
  message: string
}

export interface SubThemeCreateRequest {
  themeId: string
  title: string
  description?: string | null
}

export interface SubThemeUpdateRequest {
  title?: string
  description?: string | null
  index?: number
  isActive?: boolean
  isDemo?: boolean
}

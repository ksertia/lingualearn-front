import type { User as BaseUser } from '../../shared/models/user'
export interface UserReportSummary {
  id: string
  status: string
  createdAt?: string
  reason?: string
  reportedBy?: string
}

export interface UserModuleSummary {
  id: string
  title?: string
  description?: string
  isActive: boolean
  isPublished?: boolean
  stepsCount?: number
  coursesCount?: number
  exercisesCount?: number
  quizzesCount?: number
}

export type User = BaseUser & {
  isActive: boolean
  password?: string
  language?: {
    id: string
    code: string
    name: string
  }
  stats: BaseUser['stats'] & {
    totalModules?: number
    activeModules?: number
    totalSteps?: number
    totalCourses?: number
    totalExercises?: number
    totalQuizzes?: number
    lastPublicationDate?: string
  }
  reports?: UserReportSummary[]
  modules?: UserModuleSummary[]
}

export interface CreateUserPayload {
  firstName: string
  lastName: string
  email: string
  password: string
  accountType?: AccountType
  phone?: string
  username?: string | null
  parentId?: string | null
}

export type AccountType =
  | 'admin'
  | 'learner'
  | 'sub_account_learner'
  | 'plateform_manager'
  | 'teacher'

export interface UpdateUserPayload {
  firstName?: string
  lastName?: string
  phone?: string
  username?: string
  email?: string
  password?: string
  accountType?: AccountType
  isActive?: boolean
  isVerified?: boolean
  profile?: Partial<BaseUser['profile']>
}

export interface UserFilter {
  country?: string
  language?: string
  level?: string
  accountType?: string
  minAge?: number
  maxAge?: number
  search?: string
  page?: number
  limit?: number
}

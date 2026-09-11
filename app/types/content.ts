export type ContentType = 'course' | 'video' | 'exercise' | 'resource'

export type SectionType = 'introduction' | 'lesson' | 'example' | 'key_point' | 'summary'

export type BlockType = 'text' | 'video' | 'audio' | 'pdf' | 'image'

export interface ContentBlock {
  id: string
  contentId?: string
  sectionType: SectionType
  blockType: BlockType
  content: string
  caption?: string | null
  index: number
}

export interface Content {
  id: string
  subThemeId: string
  contentType: ContentType
  title: string
  index: number
  isActive: boolean
  blocks?: ContentBlock[]

  // contentType: 'course'
  summary?: string | null

  // contentType: 'video'
  videoUrl?: string
  description?: string
  keyPoints?: string[]

  // contentType: 'exercise'
  statement?: string
  question?: string
  possibleAnswers?: string[]
  correctAnswer?: string
  explanation?: string

  // contentType: 'resource'
  resourceType?: string
  resourceUrl?: string
}

export interface ContentCreateRequest {
  subThemeId: string
  contentType: ContentType
  title: string

  summary?: string | null
  videoUrl?: string
  description?: string
  keyPoints?: string[]
  statement?: string
  question?: string
  possibleAnswers?: string[]
  correctAnswer?: string
  explanation?: string
  resourceType?: string
  resourceUrl?: string
}

export interface ContentUpdateRequest {
  title?: string
  isActive?: boolean
  index?: number

  summary?: string | null
  videoUrl?: string
  description?: string
  keyPoints?: string[]
  statement?: string
  question?: string
  possibleAnswers?: string[]
  correctAnswer?: string
  explanation?: string
  resourceType?: string
  resourceUrl?: string
}

export interface BlockCreateRequest {
  sectionType: SectionType
  blockType: BlockType
  content: string
  caption?: string | null
  index?: number
}

export interface BlockUpdateRequest extends Partial<BlockCreateRequest> {}

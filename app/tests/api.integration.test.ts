import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { useApiService } from '../services/api'

const apiRoot = 'http://localhost:3000/api/v1'

const server = setupServer(
  http.get(`${apiRoot}/step-quizzes`, ({ request }) => {
    const stepId = new URL(request.url).searchParams.get('stepId')

    if (stepId === 'invalid-step') {
      return HttpResponse.json({ message: 'Not Found' }, { status: 404 })
    }
    if (stepId === 'error-step') {
      return HttpResponse.json({ message: 'Internal Server Error' }, { status: 500 })
    }

    return HttpResponse.json({
      success: true,
      data: [{ id: '1', stepId: 'step-123', title: 'Quiz 1', questions: [] }],
    })
  }),
  http.get(`${apiRoot}/step-quizzes/:stepId`, () =>
    HttpResponse.json({ message: 'Not Found' }, { status: 404 }),
  ),
)

describe('API service integration', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
  afterEach(() => server.resetHandlers())
  afterAll(() => server.close())

  it('does not share a mutable API client singleton', () => {
    expect(useApiService()).not.toBe(useApiService())
  })

  it('fetches quizzes using the configured API base and query', async () => {
    const result = await useApiService().getStepQuizzes('step-123')
    const data = Array.isArray(result) ? result : 'data' in result ? result.data : result

    expect(data).toEqual([
      { id: '1', stepId: 'step-123', title: 'Quiz 1', questions: [] },
    ])
  })

  it('falls back to the step-specific endpoint and keeps its 404 visible', async () => {
    await expect(useApiService().getStepQuizzes('invalid-step')).rejects.toThrow()
  })

  it('surfaces server errors without changing their meaning', async () => {
    await expect(useApiService().getStepQuizzes('error-step')).rejects.toThrow()
  })

  it('surfaces network errors', async () => {
    server.use(
      http.get(`${apiRoot}/step-quizzes`, () => HttpResponse.error()),
    )

    await expect(useApiService().getStepQuizzes('step-123')).rejects.toThrow()
  })
})

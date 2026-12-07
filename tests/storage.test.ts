import { describe, expect, test, vi } from 'vitest'
import { createInitialState } from '../src/composables/useRoiSimulator'
import { isSavedSimulation, loadSimulation, removeSimulation, saveSimulation, STORAGE_KEY } from '../src/utils/storage'

function memoryStorage(raw: string | null = null) {
  return {
    getItem: vi.fn(() => raw),
    setItem: vi.fn((_key: string, value: string) => { raw = value }),
    removeItem: vi.fn(() => { raw = null }),
  }
}

function savedInput() {
  return { schemaVersion: 1, savedAt: '2026-12-04T00:00:00.000Z', ...createInitialState() }
}

describe('simulation storage', () => {
  test('round-trips only the version, timestamp and input data', () => {
    const input = createInitialState()
    const storage = memoryStorage()
    expect(saveSimulation({ ...input, result: 123 } as typeof input, storage)).toBe('saved')
    const data: unknown = JSON.parse(storage.setItem.mock.calls[0]![1])
    expect(storage.setItem.mock.calls[0]![0]).toBe(STORAGE_KEY)
    expect(data).toEqual({ ...input, schemaVersion: 1, savedAt: expect.any(String) })
    expect(loadSimulation(storage)).toEqual({ status: 'loaded', data })
  })

  test('deletes saved input and reports a missing entry', () => {
    const storage = memoryStorage(JSON.stringify(savedInput()))
    expect(removeSimulation(storage)).toBe('removed')
    expect(storage.removeItem).toHaveBeenCalledWith(STORAGE_KEY)
    expect(loadSimulation(storage)).toEqual({ status: 'missing' })
  })

  test.each([
    ['invalid JSON', '{'],
    ['missing project info', JSON.stringify({ ...savedInput(), projectInfo: undefined })],
    ['missing version', JSON.stringify({ ...savedInput(), schemaVersion: undefined })],
    ['invalid timestamp', JSON.stringify({ ...savedInput(), savedAt: 'not a time' })],
    ['invalid mode', JSON.stringify({ ...savedInput(), mode: 'unknown' })],
    ['negative cost', JSON.stringify({ ...savedInput(), investmentCost: { ...savedInput().investmentCost, monthlyLicenseCost: -1 } })],
    ['missing cost', JSON.stringify({ ...savedInput(), investmentCost: { ...savedInput().investmentCost, otherMonthlyCost: undefined } })],
  ])('rejects and protects %s', (_, raw) => {
    const storage = memoryStorage(raw)
    expect(loadSimulation(storage)).toEqual({ status: 'invalid' })
    expect(saveSimulation(createInitialState(), storage)).toBe('invalid')
    expect(storage.setItem).not.toHaveBeenCalled()
  })

  test('rejects duplicate IDs, invalid rates and nonnumeric task fields', () => {
    const data = savedInput()
    const [task] = data.tasks
    expect(task).toBeDefined()
    expect(isSavedSimulation({ ...data, tasks: [task, task] })).toBe(false)
    expect(isSavedSimulation({ ...data, tasks: [{ ...task, reductionRate: 80 }] })).toBe(false)
    expect(isSavedSimulation({ ...data, tasks: [{ ...task, monthlyFrequency: '20' }] })).toBe(false)
  })

  test('protects an unsupported schema version even on a direct write attempt', () => {
    const raw = '{"schemaVersion":2}'
    const storage = memoryStorage(raw)
    expect(loadSimulation(storage)).toEqual({ status: 'unsupported' })
    expect(saveSimulation(createInitialState(), storage)).toBe('unsupported')
    expect(storage.setItem).not.toHaveBeenCalled()
    expect(storage.getItem()).toBe(raw)
  })

  test('reports unavailable storage when access is restricted', () => {
    const blocked = () => { throw new DOMException('Blocked', 'SecurityError') }
    const storage = { getItem: blocked, setItem: blocked, removeItem: blocked }
    expect(loadSimulation(storage)).toEqual({ status: 'unavailable' })
    expect(saveSimulation(createInitialState(), storage)).toBe('unavailable')
    expect(removeSimulation(storage)).toBe('unavailable')
  })

  test('reports quota errors separately from access errors', () => {
    const storage = { ...memoryStorage(), setItem: () => { throw new DOMException('Full', 'QuotaExceededError') } }
    expect(saveSimulation(createInitialState(), storage)).toBe('quota')
  })
})

import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { effectScope } from 'vue'
import { createInitialState, useRoiSimulator } from '../src/composables/useRoiSimulator'
import { ROI_PRESETS } from '../src/constants/presets'
import { loadSimulation, saveSimulation, STORAGE_KEY } from '../src/utils/storage'

function memoryStorage() {
  const entries = new Map<string, string>()
  return {
    entries,
    getItem: vi.fn((key: string) => entries.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => { entries.set(key, value) }),
    removeItem: vi.fn((key: string) => { entries.delete(key) }),
  }
}

describe('useRoiSimulator', () => {
  let scope = effectScope()

  beforeEach(() => {
    scope = effectScope()
    vi.useFakeTimers()
  })

  afterEach(() => {
    scope.stop()
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  function setup(storage = memoryStorage()) {
    return { storage, roi: scope.run(() => useRoiSimulator(storage))! }
  }

  test('creates independent defaults and preserves initial KPIs', () => {
    const first = createInitialState()
    first.tasks[0]!.name = 'Changed'
    expect(createInitialState().tasks[0]!.name).toBe('データ入力・転記')
    const { roi, storage } = setup()
    expect(roi.state.value).toMatchObject({ mode: 'cost_reduction', projectInfo: { name: '業務改善プロジェクト' } })
    expect(roi.simulation.value.result).toMatchObject({ annualSavedHours: 192, annualSavedAmount: 288_000, firstYearTotalCost: 540_000 })
    vi.runAllTimers()
    expect(storage.setItem).not.toHaveBeenCalled()
  })

  test('adds, edits, duplicates and removes tasks while recalculating', () => {
    const { roi } = setup()
    roi.addTask()
    const added = roi.state.value.tasks[1]!
    expect(roi.simulation.value.result?.monthlySavedHours).toBe(26)
    roi.editTask(added.id, { name: 'Review', monthlyFrequency: 40, reductionRate: 0.25, notes: 'note', category: '営業' })
    expect(roi.state.value.tasks[1]).toMatchObject({ name: 'Review', notes: 'note', category: '営業' })
    roi.duplicateTask(added.id)
    const duplicate = roi.state.value.tasks[2]!
    expect(duplicate).toEqual({ ...roi.state.value.tasks[1], id: duplicate.id })
    expect(duplicate.id).not.toBe(added.id)
    expect(roi.simulation.value.result?.monthlySavedHours).toBe(36)
    roi.removeTask(added.id)
    expect(roi.state.value.tasks.map(task => task.id)).not.toContain(added.id)
    expect(roi.simulation.value.result?.monthlySavedHours).toBe(26)
  })

  test.each([undefined, { randomUUID: () => 'repeated' }])('produces unique IDs with an unavailable or colliding UUID generator', (crypto) => {
    vi.stubGlobal('crypto', crypto)
    const { roi } = setup()
    roi.addTask()
    roi.addTask()
    roi.duplicateTask(roi.state.value.tasks[0]!.id)
    expect(new Set(roi.state.value.tasks.map(task => task.id)).size).toBe(4)
  })

  test('updates project, mode and itemized costs', () => {
    const { roi } = setup()
    roi.updateProjectInfo({ name: 'DX', description: 'Test', department: 'Ops', improvementType: 'AI活用' })
    roi.setMode('value_reallocation')
    roi.updateInvestmentCost('systemImplementationCost', 100_000)
    roi.updateInvestmentCost('monthlyMaintenanceCost', 5000)
    expect(roi.state.value).toMatchObject({
      mode: 'value_reallocation', projectInfo: { name: 'DX', description: 'Test', department: 'Ops', improvementType: 'AI活用' },
    })
    expect(roi.simulation.value.result).toMatchObject({ initialCost: 400_000, monthlyRunningCost: 25_000, firstYearTotalCost: 700_000 })
  })

  test('normalizes invalid numeric updates before saving', () => {
    const { roi, storage } = setup()
    const id = roi.state.value.tasks[0]!.id
    roi.editTask(id, { reductionRate: 2, monthlyFrequency: NaN, hourlyWage: -1 })
    roi.updateInvestmentCost('monthlyLicenseCost', Infinity)
    expect(roi.state.value.tasks[0]).toMatchObject({ reductionRate: 1, monthlyFrequency: 0, hourlyWage: 0 })
    vi.advanceTimersByTime(400)
    expect(loadSimulation(storage)).toMatchObject({ status: 'loaded', data: { investmentCost: { monthlyLicenseCost: 0 } } })
  })

  test.each(ROI_PRESETS)('requires confirmation and clones preset %j', (preset) => {
    const { roi } = setup()
    const original = structuredClone(preset)
    expect(roi.loadPreset(preset, () => false)).toBe(false)
    expect(roi.state.value.tasks).toHaveLength(1)
    expect(roi.loadPreset(preset, () => true)).toBe(true)
    expect(roi.state.value).toMatchObject({ projectInfo: preset.project, mode: preset.mode, tasks: preset.tasks, investmentCost: preset.costs })
    roi.updateProjectInfo({ name: 'Edited' })
    roi.editTask(roi.state.value.tasks[0]!.id, { monthlyFrequency: 3 })
    roi.updateInvestmentCost('initialDevelopmentCost', 1)
    expect(preset).toEqual(original)
  })

  test('debounces writes and recalculates on automatic and explicit restoration', () => {
    const { roi, storage } = setup()
    roi.updateProjectInfo({ name: 'Before debounce' })
    vi.advanceTimersByTime(250)
    roi.editTask(roi.state.value.tasks[0]!.id, { monthlyFrequency: 40 })
    vi.advanceTimersByTime(399)
    expect(storage.setItem).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(storage.setItem).toHaveBeenCalledTimes(1)
    const reopened = setup(storage).roi
    expect(reopened.storageStatus.value).toBe('loaded')
    expect(reopened.state.value.projectInfo.name).toBe('Before debounce')
    expect(reopened.simulation.value.result?.annualSavedHours).toBe(384)
    reopened.updateProjectInfo({ name: 'Pending change' })
    expect(reopened.restore()).toBe('loaded')
    expect(reopened.state.value.projectInfo.name).toBe('Before debounce')
    vi.runAllTimers()
    expect(storage.setItem).toHaveBeenCalledTimes(1)
  })

  test('resets to defaults, removes saved input and cancels pending writes', () => {
    const { roi, storage } = setup()
    roi.updateProjectInfo({ name: 'Saved' })
    vi.advanceTimersByTime(400)
    roi.addTask()
    roi.reset()
    vi.runAllTimers()
    expect(roi.storageStatus.value).toBe('reset')
    expect(roi.state.value.tasks).toHaveLength(1)
    expect(roi.state.value.projectInfo.name).toBe('業務改善プロジェクト')
    expect(storage.entries.has(STORAGE_KEY)).toBe(false)
  })

  test.each(['{', '{"schemaVersion":99}'])('keeps unreadable saved data after editing: %s', (raw) => {
    const storage = memoryStorage()
    storage.entries.set(STORAGE_KEY, raw)
    const { roi } = setup(storage)
    roi.editTask(roi.state.value.tasks[0]!.id, { monthlyFrequency: 40 })
    vi.runAllTimers()
    expect(roi.simulation.value.result?.annualSavedHours).toBe(384)
    expect(storage.setItem).not.toHaveBeenCalled()
    expect(storage.entries.get(STORAGE_KEY)).toBe(raw)
  })

  test('protects unsupported data introduced while a save is pending', () => {
    const { roi, storage } = setup()
    roi.updateProjectInfo({ name: 'Pending' })
    storage.entries.set(STORAGE_KEY, '{"schemaVersion":2}')
    vi.runAllTimers()
    expect(roi.storageStatus.value).toBe('unsupported')
    expect(storage.setItem).not.toHaveBeenCalled()
  })

  test('does not recalculate or schedule storage when edits leave input unchanged', () => {
    const { roi, storage } = setup()
    const first = roi.state.value.tasks[0]!
    const calculated = roi.simulation.value
    roi.editTask(first.id, { name: first.name, monthlyFrequency: first.monthlyFrequency })
    roi.updateProjectInfo({ name: roi.state.value.projectInfo.name })
    roi.setMode(roi.state.value.mode)
    roi.updateInvestmentCost('initialDevelopmentCost', roi.state.value.investmentCost.initialDevelopmentCost)
    vi.runAllTimers()
    expect(roi.simulation.value).toBe(calculated)
    expect(storage.setItem).not.toHaveBeenCalled()
  })

  test('flushes an edit immediately when the page is hidden for navigation', () => {
    const page = new EventTarget()
    vi.stubGlobal('window', page)
    const { roi, storage } = setup()
    roi.updateProjectInfo({ name: 'Leaving immediately' })
    page.dispatchEvent(new Event('pagehide'))
    expect(loadSimulation(storage)).toMatchObject({ status: 'loaded', data: { projectInfo: { name: 'Leaving immediately' } } })
    vi.runAllTimers()
    expect(storage.setItem).toHaveBeenCalledTimes(1)
  })

  test('keeps calculation usable when storage writes fail', () => {
    const storage = memoryStorage()
    storage.setItem.mockImplementation(() => { throw new DOMException('Full', 'QuotaExceededError') })
    const { roi } = setup(storage)
    roi.editTask(roi.state.value.tasks[0]!.id, { monthlyFrequency: 40 })
    vi.runAllTimers()
    expect(roi.storageStatus.value).toBe('quota')
    expect(roi.simulation.value.result?.annualSavedHours).toBe(384)
  })

  test('recalculates after explicitly restoring an updated storage entry', () => {
    const { roi, storage } = setup()
    const saved = createInitialState()
    saved.tasks[0]!.monthlyFrequency = 10
    saveSimulation(saved, storage)
    expect(roi.restore()).toBe('loaded')
    expect(roi.simulation.value.result?.annualSavedHours).toBe(96)
  })
})

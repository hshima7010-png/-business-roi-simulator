import { computed, getCurrentScope, onScopeDispose, readonly, ref, watch } from 'vue'
import type { SimulatorPreset } from '../constants/presets'
import type { ItemizedInvestmentCost, ProcessTask, ProjectInfo, RoiSimulatorState, TimeValueMode } from '../types/roi'
import { calculateRoi, RoiCalculationRangeError } from '../utils/roiCalculator'
import { loadSimulation, removeSimulation, saveSimulation } from '../utils/storage'
import type { LoadResult, SaveStatus, SimulationStorage } from '../utils/storage'

const AUTOSAVE_DELAY = 400
let fallbackTaskId = 0

function createTaskId(tasks: readonly ProcessTask[]): string {
  const uuid = globalThis.crypto?.randomUUID?.()
  if (uuid && !tasks.some(task => task.id === uuid)) return uuid

  let id: string
  do {
    id = `task-${Date.now().toString(36)}-${++fallbackTaskId}`
  } while (tasks.some(task => task.id === id))
  return id
}

function createTask(tasks: readonly ProcessTask[]): ProcessTask {
  return {
    id: createTaskId(tasks), name: '新しい業務', category: 'その他', notes: '',
    monthlyFrequency: 20, hoursPerExecution: 1, reductionRate: 0.5, hourlyWage: 1500,
  }
}

export function createInitialState(): RoiSimulatorState {
  return {
    projectInfo: { name: '業務改善プロジェクト', description: '', department: '', improvementType: '業務自動化' },
    mode: 'cost_reduction',
    tasks: [{ ...createTask([]), name: 'データ入力・転記', category: 'データ入力', reductionRate: 0.8 }],
    investmentCost: {
      initialDevelopmentCost: 300_000, systemImplementationCost: 0, otherInitialCost: 0,
      monthlyLicenseCost: 20_000, monthlyMaintenanceCost: 0, otherMonthlyCost: 0,
    },
  }
}

function nonNegative(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0
}

export type StorageStatus = LoadResult['status'] | SaveStatus | 'pending' | 'reset'

export function useRoiSimulator(storage?: SimulationStorage) {
  const initial = loadSimulation(storage)
  const state = ref<RoiSimulatorState>(initial.status === 'loaded' ? inputFromSave(initial.data) : createInitialState())
  const storageStatus = ref<StorageStatus>(initial.status)
  let timer: ReturnType<typeof setTimeout> | undefined
  let restoring = false

  function inputFromSave({ projectInfo, mode, tasks, investmentCost }: RoiSimulatorState): RoiSimulatorState {
    return { projectInfo, mode, tasks, investmentCost }
  }

  function cancelSave() {
    if (timer !== undefined) clearTimeout(timer)
    timer = undefined
  }

  function flushSave() {
    if (timer === undefined) return
    cancelSave()
    storageStatus.value = saveSimulation(state.value, storage)
  }

  const stop = watch(state, () => {
    if (restoring || storageStatus.value === 'invalid' || storageStatus.value === 'unsupported') return
    cancelSave()
    storageStatus.value = 'pending'
    timer = setTimeout(flushSave, AUTOSAVE_DELAY)
  }, { deep: true, flush: 'sync' })

  if (typeof window !== 'undefined') window.addEventListener('pagehide', flushSave)
  if (getCurrentScope()) onScopeDispose(() => {
    stop()
    flushSave()
    if (typeof window !== 'undefined') window.removeEventListener('pagehide', flushSave)
  })

  const simulation = computed(() => {
    const { projectInfo, mode, tasks, investmentCost } = state.value
    try {
      return { result: calculateRoi({ project: projectInfo, mode, tasks, costs: investmentCost }), error: '' }
    } catch (error) {
      if (!(error instanceof RoiCalculationRangeError)) throw error
      return { result: null, error: error.message }
    }
  })

  function addTask() {
    state.value.tasks.push(createTask(state.value.tasks))
  }

  function editTask(id: string, changes: Partial<Omit<ProcessTask, 'id'>>) {
    const index = state.value.tasks.findIndex(task => task.id === id)
    const task = state.value.tasks[index]
    if (!task) return

    const updated = { ...task, ...changes, id }
    updated.monthlyFrequency = nonNegative(updated.monthlyFrequency)
    updated.hoursPerExecution = nonNegative(updated.hoursPerExecution)
    updated.hourlyWage = nonNegative(updated.hourlyWage)
    updated.reductionRate = Math.min(1, nonNegative(updated.reductionRate))
    if ((Object.keys(updated) as (keyof ProcessTask)[]).some(key => updated[key] !== task[key])) {
      state.value.tasks[index] = updated
    }
  }

  function removeTask(id: string) {
    const index = state.value.tasks.findIndex(task => task.id === id)
    if (index >= 0) state.value.tasks.splice(index, 1)
  }

  function duplicateTask(id: string) {
    const index = state.value.tasks.findIndex(task => task.id === id)
    const task = state.value.tasks[index]
    if (task) state.value.tasks.splice(index + 1, 0, { ...task, id: createTaskId(state.value.tasks) })
  }

  function updateProjectInfo(changes: Partial<ProjectInfo>) {
    const current = state.value.projectInfo
    if ((Object.keys(changes) as (keyof ProjectInfo)[]).some(key => changes[key] !== current[key])) {
      state.value.projectInfo = { ...current, ...changes }
    }
  }

  function setMode(mode: TimeValueMode) {
    state.value.mode = mode
  }

  function updateInvestmentCost(field: keyof ItemizedInvestmentCost, value: number) {
    state.value.investmentCost[field] = nonNegative(value)
  }

  function loadPreset(preset: SimulatorPreset, confirmOverwrite: () => boolean): boolean {
    if (!confirmOverwrite()) return false
    state.value = {
      projectInfo: { ...preset.project }, mode: preset.mode,
      tasks: preset.tasks.map(task => ({ ...task })), investmentCost: { ...preset.costs },
    }
    return true
  }

  function replaceWithoutSaving(next: RoiSimulatorState) {
    cancelSave()
    restoring = true
    state.value = next
    restoring = false
  }

  function restore(): LoadResult['status'] {
    const loaded = loadSimulation(storage)
    if (loaded.status === 'loaded') replaceWithoutSaving(inputFromSave(loaded.data))
    if (loaded.status === 'invalid' || loaded.status === 'unsupported') cancelSave()
    storageStatus.value = loaded.status
    return loaded.status
  }

  function reset() {
    replaceWithoutSaving(createInitialState())
    storageStatus.value = removeSimulation(storage) === 'removed' ? 'reset' : 'unavailable'
  }

  return {
    state: readonly(state), simulation, storageStatus: readonly(storageStatus),
    addTask, editTask, removeTask, duplicateTask, updateProjectInfo, setMode, updateInvestmentCost,
    loadPreset, reset, restore,
  }
}

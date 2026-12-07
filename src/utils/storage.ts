import { IMPROVEMENT_TYPES, PROCESS_CATEGORIES, TIME_VALUE_MODES } from '../types/roi'
import type { ItemizedInvestmentCost, ProcessTask, ProjectInfo, RoiSimulatorState } from '../types/roi'

export const STORAGE_KEY = 'business-roi-simulator:v1'
export const SCHEMA_VERSION = 1

export interface SavedSimulation extends RoiSimulatorState {
  schemaVersion: typeof SCHEMA_VERSION
  savedAt: string
}

export type SimulationStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
type ReadError = 'invalid' | 'unsupported' | 'unavailable'
export type LoadResult = { status: 'loaded'; data: SavedSimulation } | { status: ReadError | 'missing' }
export type SaveStatus = 'saved' | ReadError | 'quota'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonNegative(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

function isProjectInfo(value: unknown): value is ProjectInfo {
  return isRecord(value) && typeof value.name === 'string' && typeof value.description === 'string'
    && typeof value.department === 'string' && IMPROVEMENT_TYPES.some(type => type === value.improvementType)
}

function isTask(value: unknown): value is ProcessTask {
  return isRecord(value) && typeof value.id === 'string' && value.id.trim() !== '' && typeof value.name === 'string'
    && (value.category === undefined || PROCESS_CATEGORIES.some(category => category === value.category))
    && (value.notes === undefined || typeof value.notes === 'string')
    && isNonNegative(value.monthlyFrequency) && isNonNegative(value.hoursPerExecution)
    && isNonNegative(value.reductionRate) && value.reductionRate <= 1 && isNonNegative(value.hourlyWage)
}

const costFields = [
  'initialDevelopmentCost', 'systemImplementationCost', 'otherInitialCost',
  'monthlyLicenseCost', 'monthlyMaintenanceCost', 'otherMonthlyCost',
] as const satisfies readonly (keyof ItemizedInvestmentCost)[]

export function isSavedSimulation(value: unknown): value is SavedSimulation {
  if (!isRecord(value) || value.schemaVersion !== SCHEMA_VERSION || typeof value.savedAt !== 'string'
    || !Number.isFinite(Date.parse(value.savedAt)) || !isProjectInfo(value.projectInfo)
    || !TIME_VALUE_MODES.some(mode => mode === value.mode) || !Array.isArray(value.tasks)
    || !value.tasks.every(isTask)) return false

  const { investmentCost, tasks } = value
  return isRecord(investmentCost) && costFields.every(field => isNonNegative(investmentCost[field]))
    && new Set(tasks.map(task => task.id)).size === tasks.length
}

export function loadSimulation(storage?: SimulationStorage): LoadResult {
  let raw: string | null
  try {
    raw = (storage ?? window.localStorage).getItem(STORAGE_KEY)
  } catch {
    return { status: 'unavailable' }
  }
  if (raw === null) return { status: 'missing' }

  try {
    const data: unknown = JSON.parse(raw)
    if (isRecord(data) && 'schemaVersion' in data && data.schemaVersion !== SCHEMA_VERSION) {
      return { status: 'unsupported' }
    }
    return isSavedSimulation(data) ? { status: 'loaded', data } : { status: 'invalid' }
  } catch {
    return { status: 'invalid' }
  }
}

export function saveSimulation(state: RoiSimulatorState, storage?: SimulationStorage): SaveStatus {
  try {
    const target = storage ?? window.localStorage
    // 他のタブや新しいアプリが書いた未対応データも保護する。
    const existing = loadSimulation(target)
    if (existing.status !== 'missing' && existing.status !== 'loaded') return existing.status

    const { projectInfo, mode, tasks, investmentCost } = state
    const data: SavedSimulation = { schemaVersion: SCHEMA_VERSION, savedAt: new Date().toISOString(), projectInfo, mode, tasks, investmentCost }
    if (!isSavedSimulation(data)) return 'invalid'
    target.setItem(STORAGE_KEY, JSON.stringify(data))
    return 'saved'
  } catch (error) {
    return isRecord(error) && error.name === 'QuotaExceededError' ? 'quota' : 'unavailable'
  }
}

export function removeSimulation(storage?: SimulationStorage): 'removed' | 'unavailable' {
  try {
    (storage ?? window.localStorage).removeItem(STORAGE_KEY)
    return 'removed'
  } catch {
    return 'unavailable'
  }
}

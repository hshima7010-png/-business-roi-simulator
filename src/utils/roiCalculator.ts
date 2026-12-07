import type {
  InvestmentCost,
  MonthlyProjection,
  ProcessTask,
  RoiSimulationInput,
  RoiSimulationResult,
  TaskBreakdown,
} from '../types/roi'
import { generateDiagnostic } from './diagnostic'

const MONTHS_PER_YEAR = 12
const PROJECTION_MONTHS = 24

export class RoiCalculationRangeError extends RangeError {}

function nonNegative(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0
}

function calculateCostTotals(costs: InvestmentCost) {
  if ('initialCost' in costs) {
    return {
      initialCost: nonNegative(costs.initialCost),
      monthlyRunningCost: nonNegative(costs.monthlyRunningCost),
    }
  }

  return {
    initialCost: nonNegative(costs.initialDevelopmentCost)
      + nonNegative(costs.systemImplementationCost)
      + nonNegative(costs.otherInitialCost),
    monthlyRunningCost: nonNegative(costs.monthlyLicenseCost)
      + nonNegative(costs.monthlyMaintenanceCost)
      + nonNegative(costs.otherMonthlyCost),
  }
}

function calculateTask(task: ProcessTask): Omit<TaskBreakdown, 'timeShareRate' | 'amountShareRate'> {
  const rate = Number.isFinite(task.reductionRate)
    ? Math.min(1, Math.max(0, task.reductionRate))
    : 0
  const frequency = nonNegative(task.monthlyFrequency)
  const hours = nonNegative(task.hoursPerExecution)
  const wage = nonNegative(task.hourlyWage)
  const monthlyHours = frequency * hours
  // 削減前の工数だけが範囲を超える場合は、先に削減率を掛ける。
  const monthlySavedHours = Number.isFinite(monthlyHours) ? monthlyHours * rate : frequency * rate * hours
  const monthlySavedAmount = wage === 0 ? 0 : monthlySavedHours * wage

  return {
    id: task.id,
    name: task.name,
    category: task.category,
    monthlySavedHours,
    annualSavedHours: monthlySavedHours * MONTHS_PER_YEAR,
    monthlySavedAmount,
    annualSavedAmount: monthlySavedAmount * MONTHS_PER_YEAR,
  }
}

function finiteOrNull(value: number): number | null {
  return Number.isFinite(value) ? value : null
}

export function calculateRoi(input: RoiSimulationInput): RoiSimulationResult {
  const tasks = input.tasks.map(calculateTask)
  const monthlySavedHours = tasks.reduce((total, task) => total + task.monthlySavedHours, 0)
  const monthlySavedAmount = tasks.reduce((total, task) => total + task.monthlySavedAmount, 0)
  const annualSavedHours = monthlySavedHours * MONTHS_PER_YEAR
  const annualSavedAmount = monthlySavedAmount * MONTHS_PER_YEAR

  const { initialCost, monthlyRunningCost } = calculateCostTotals(input.costs)
  const firstYearTotalCost = initialCost + monthlyRunningCost * MONTHS_PER_YEAR
  if (![annualSavedHours, monthlySavedAmount * PROJECTION_MONTHS,
    initialCost + monthlyRunningCost * PROJECTION_MONTHS].every(Number.isFinite)) {
    throw new RoiCalculationRangeError('試算値が数値の計算範囲を超えています。')
  }
  const firstYearNetBenefit = annualSavedAmount - firstYearTotalCost
  const firstYearRoi = firstYearTotalCost > 0
    ? finiteOrNull((firstYearNetBenefit / firstYearTotalCost) * 100)
    : null
  const monthlyNetBenefit = monthlySavedAmount - monthlyRunningCost
  const paybackPeriodMonths = monthlySavedHours > 0 && monthlyNetBenefit > 0
    ? finiteOrNull(initialCost / monthlyNetBenefit)
    : null

  const taskBreakdowns = tasks.map((task) => ({
    ...task,
    timeShareRate: annualSavedHours > 0 ? (task.annualSavedHours / annualSavedHours) * 100 : 0,
    amountShareRate: annualSavedAmount > 0 ? (task.annualSavedAmount / annualSavedAmount) * 100 : 0,
  }))
  const monthlyProjections = Array.from({ length: PROJECTION_MONTHS + 1 }, (_, month): MonthlyProjection => {
    const cumulativeCost = initialCost + monthlyRunningCost * month
    const cumulativeBenefit = monthlySavedAmount * month
    return { month, cumulativeCost, cumulativeBenefit, cumulativeNetBenefit: cumulativeBenefit - cumulativeCost }
  })

  const result: Omit<RoiSimulationResult, 'diagnostic'> = {
    initialCost,
    monthlyRunningCost,
    monthlyNetBenefit,
    monthlySavedHours,
    annualSavedHours,
    monthlySavedAmount,
    annualSavedAmount,
    firstYearTotalCost,
    firstYearNetBenefit,
    firstYearRoi,
    paybackPeriodMonths,
    taskBreakdowns,
    monthlyProjections,
  }
  return { ...result, diagnostic: generateDiagnostic(input, result) }
}

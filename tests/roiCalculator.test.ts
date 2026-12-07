import { describe, expect, test } from 'vitest'
import type { InvestmentCost, ProcessTask, RoiSimulationInput } from '../src/types/roi'
import { calculateRoi, RoiCalculationRangeError } from '../src/utils/roiCalculator'
import { ROI_PRESETS, calculateRoi as legacyCalculateRoi } from '../src/utils/roiSimulator'
import { formatHours, formatNumber, formatPaybackPeriod, formatPercent, formatYen, NOT_AVAILABLE } from '../src/utils/formatters'

const task: ProcessTask = {
  id: 'baseline',
  name: 'Baseline',
  monthlyFrequency: 100,
  hoursPerExecution: 0.5,
  reductionRate: 0.8,
  hourlyWage: 2000,
}

const costs = { initialCost: 300_000, monthlyRunningCost: 10_000 }

function simulate(tasks: readonly ProcessTask[] = [task], investment: InvestmentCost = costs) {
  return calculateRoi({ mode: 'cost_reduction', tasks, costs: investment })
}

describe('calculateRoi', () => {
  test('matches the specified baseline for hours, value, ROI and payback', () => {
    const result = simulate()
    expect(result).toMatchObject({
      monthlySavedHours: 40,
      annualSavedHours: 480,
      monthlySavedAmount: 80_000,
      annualSavedAmount: 960_000,
      initialCost: 300_000,
      monthlyRunningCost: 10_000,
      firstYearTotalCost: 420_000,
      firstYearNetBenefit: 540_000,
      monthlyNetBenefit: 70_000,
    })
    expect(result.firstYearRoi).toBeCloseTo(128.5714285714, 9)
    expect(result.paybackPeriodMonths).toBeCloseTo(4.2857142857, 9)
    expect(result.taskBreakdowns).toMatchObject([{
      id: 'baseline',
      monthlySavedHours: 40,
      annualSavedHours: 480,
      monthlySavedAmount: 80_000,
      annualSavedAmount: 960_000,
      timeShareRate: 100,
    }])
  })

  test.each([
    [0, 0, 300_000, -300_000],
    [12, 960_000, 420_000, 540_000],
    [24, 1_920_000, 540_000, 1_380_000],
  ])('calculates cumulative benefit, cost and net benefit at month %i', (month, benefit, cost, net) => {
    const { monthlyProjections } = simulate()
    expect(monthlyProjections.map(point => point.month)).toEqual(Array.from({ length: 25 }, (_, index) => index))
    expect(monthlyProjections[month]).toEqual({
      month,
      cumulativeBenefit: benefit,
      cumulativeCost: cost,
      cumulativeNetBenefit: net,
    })
  })

  test('aggregates multiple tasks and calculates their shares by time', () => {
    const second = { ...task, id: 'second', monthlyFrequency: 20, hoursPerExecution: 2, reductionRate: 0.25, hourlyWage: 1000 }
    const result = simulate([task, second])
    expect(result).toMatchObject({
      monthlySavedHours: 50,
      annualSavedHours: 600,
      monthlySavedAmount: 90_000,
      annualSavedAmount: 1_080_000,
    })
    expect(result.taskBreakdowns.map(({ timeShareRate }) => timeShareRate)).toEqual([80, 20])
    expect(result.taskBreakdowns[1]).toMatchObject({
      monthlySavedHours: 10, annualSavedHours: 120, monthlySavedAmount: 10_000, annualSavedAmount: 120_000,
    })
  })

  test('adds the three initial and three recurring expenses', () => {
    const result = simulate([task], {
      initialDevelopmentCost: 200_000,
      systemImplementationCost: 80_000,
      otherInitialCost: 20_000,
      monthlyLicenseCost: 6000,
      monthlyMaintenanceCost: 3000,
      otherMonthlyCost: 1000,
    })
    expect(result).toMatchObject({ initialCost: 300_000, monthlyRunningCost: 10_000, firstYearTotalCost: 420_000 })
  })

  test('retains a negative ROI when first-year costs exceed benefit', () => {
    expect(simulate([task], { initialCost: 1_200_000, monthlyRunningCost: 0 })).toMatchObject({
      firstYearNetBenefit: -240_000, firstYearRoi: -20, paybackPeriodMonths: 15,
    })
  })

  test('returns null for ROI at zero total cost and zero months for payback', () => {
    expect(simulate([task], { initialCost: 0, monthlyRunningCost: 0 })).toMatchObject({
      firstYearTotalCost: 0, firstYearRoi: null, paybackPeriodMonths: 0,
    })
  })

  test('returns immediate payback with recurring costs and no initial investment', () => {
    expect(simulate([task], { ...costs, initialCost: 0 })).toMatchObject({
      firstYearTotalCost: 120_000, monthlyNetBenefit: 70_000, paybackPeriodMonths: 0,
    })
  })

  test('calculates first-year costs and payback with no recurring costs', () => {
    expect(simulate([task], { ...costs, monthlyRunningCost: 0 })).toMatchObject({
      firstYearTotalCost: 300_000, monthlyNetBenefit: 80_000, paybackPeriodMonths: 3.75,
    })
  })

  test.each([80_000, 90_000])('returns null for payback with monthly cost %i', (monthlyRunningCost) => {
    expect(simulate([task], { ...costs, monthlyRunningCost }).paybackPeriodMonths).toBeNull()
  })

  test.each([[0, 0], [1, 50], [-0.1, 0], [1.5, 50]])('limits reduction rate %s and saves %s hours', (reductionRate, expectedHours) => {
    const result = simulate([{ ...task, reductionRate }])
    expect(result.monthlySavedHours).toBe(expectedHours)
    expect(result.taskBreakdowns[0]?.timeShareRate).toBe(expectedHours === 0 ? 0 : 100)
    if (expectedHours === 0) expect(result.paybackPeriodMonths).toBeNull()
  })

  test('handles an empty task list', () => {
    expect(simulate([])).toMatchObject({
      taskBreakdowns: [],
      monthlySavedHours: 0,
      monthlySavedAmount: 0,
      monthlyNetBenefit: -10_000,
      firstYearRoi: -100,
      paybackPeriodMonths: null,
    })
  })

  test.each([
    ['negative', -12],
    ['NaN', NaN],
    ['Infinity', Infinity],
    ['numeric text', '100'],
    ['empty text', ''],
    ['null', null],
  ])('treats %s as zero for quantities, rates and expenses', (_, invalid) => {
    // Simulate unvalidated runtime input crossing the typed boundary.
    const value = invalid as number
    expect(simulate([{ ...task, monthlyFrequency: value }]).monthlySavedHours).toBe(0)
    expect(simulate([{ ...task, hoursPerExecution: value }]).monthlySavedHours).toBe(0)
    expect(simulate([{ ...task, reductionRate: value }]).monthlySavedHours).toBe(0)
    expect(simulate([{ ...task, hourlyWage: value }]).monthlySavedAmount).toBe(0)
    expect(simulate([task], { initialCost: value, monthlyRunningCost: value }).firstYearTotalCost).toBe(0)
  })

  test('sanitizes itemized expenses independently before summing', () => {
    expect(simulate([task], {
      initialDevelopmentCost: -100,
      systemImplementationCost: 500,
      otherInitialCost: NaN,
      monthlyLicenseCost: Infinity,
      monthlyMaintenanceCost: 20,
      otherMonthlyCost: 30,
    })).toMatchObject({ initialCost: 500, monthlyRunningCost: 50, firstYearTotalCost: 1100 })
  })

  test('retains fractional hours, yen and contribution rates through aggregation', () => {
    const first = { ...task, monthlyFrequency: 1, hoursPerExecution: 0.03, reductionRate: 0.5, hourlyWage: 20 }
    const second = { ...first, id: 'second', hoursPerExecution: 0.06 }
    const result = simulate([first, second], { initialCost: 3.25, monthlyRunningCost: 0.125 })
    expect(result.taskBreakdowns[0]?.monthlySavedHours).toBeCloseTo(0.015, 12)
    expect(result.taskBreakdowns[0]?.monthlySavedAmount).toBeCloseTo(0.3, 12)
    expect(result.taskBreakdowns[0]?.timeShareRate).toBeCloseTo(33.333333333333, 10)
    expect(result.monthlySavedHours).toBeCloseTo(0.045, 12)
    expect(result.annualSavedHours).toBeCloseTo(0.54, 12)
    expect(result.monthlySavedAmount).toBeCloseTo(0.9, 12)
    expect(result.annualSavedAmount).toBeCloseTo(10.8, 12)
    expect(result.monthlyProjections[24]?.cumulativeNetBenefit).toBeCloseTo(15.35, 10)
  })

  test('handles finite inputs whose results exceed the numeric range', () => {
    expect(() => simulate([{ ...task, monthlyFrequency: Number.MAX_VALUE }])).toThrow(RoiCalculationRangeError)
    expect(simulate([task], { initialCost: Number.MIN_VALUE, monthlyRunningCost: 0 }).firstYearRoi).toBeNull()
    const huge = { ...task, monthlyFrequency: 1e200, hoursPerExecution: 1e110, reductionRate: 1e-100, hourlyWage: 1 }
    expect(simulate([huge]).monthlySavedHours / 1e210).toBeCloseTo(1)
    expect(simulate([{ ...huge, reductionRate: 0 }]).monthlySavedHours).toBe(0)
  })

  test('leaves the input and nested data intact', () => {
    const input: RoiSimulationInput = Object.freeze({
      mode: 'cost_reduction',
      tasks: Object.freeze([Object.freeze({ ...task, reductionRate: 1.5 })]),
      costs: Object.freeze({ ...costs, initialCost: -1 }),
    })
    const original = structuredClone(input)
    const result = calculateRoi(input)
    expect(result.monthlySavedHours).toBe(50)
    expect(result.initialCost).toBe(0)
    expect(input).toEqual(original)
  })

  test('keeps the existing preset and calculation exports usable', () => {
    expect(legacyCalculateRoi).toBe(calculateRoi)
    expect(ROI_PRESETS).toHaveLength(2)
    expect(ROI_PRESETS.map(preset => calculateRoi(preset).monthlySavedAmount)).toEqual([
      expect.closeTo(84_750, 8),
      expect.closeTo(106_620, 8),
    ])
  })
})

describe('formatters', () => {
  test('formats Japanese units and rounds display values', () => {
    expect(formatNumber(12_345.678)).toBe('12,345.68')
    expect(formatYen(12_345.67)).toBe('¥12,346')
    expect(formatHours(0.125)).toBe('0.13 時間')
    expect(formatPercent(128.5714)).toBe('128.57%')
    expect(formatPaybackPeriod(4.2857)).toBe('4.29 ヶ月')
    expect(formatPaybackPeriod(0)).toBe('0 ヶ月')
  })

  test('displays unavailable values consistently', () => {
    for (const formatter of [formatNumber, formatYen, formatHours, formatPercent, formatPaybackPeriod]) {
      expect(formatter(null)).toBe(NOT_AVAILABLE)
      expect(formatter(NaN)).toBe(NOT_AVAILABLE)
      expect(formatter(Infinity)).toBe(NOT_AVAILABLE)
    }
  })
})

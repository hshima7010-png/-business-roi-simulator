import { renderToString } from 'vue/server-renderer'
import { createSSRApp } from 'vue'
import { describe, expect, test } from 'vitest'
import KpiSummaryGrid from '../src/components/KpiSummaryGrid.vue'
import ResultDashboard from '../src/components/ResultDashboard.vue'
import TaskBreakdownCard from '../src/components/TaskBreakdownCard.vue'
import { FIELD_DIGITALIZATION_PRESET as preset } from '../src/constants/presets'
import { createPaybackChartData, formatChartYen } from '../src/utils/chartFormatters'
import { describePayback, rankTaskBreakdowns, resultLabels } from '../src/utils/dashboardResults'
import { calculateRoi } from '../src/utils/roiCalculator'

const fieldResult = calculateRoi(preset)

describe('field digitalization reference case', () => {
  test('matches all requested amounts, hours, ROI, and payback', () => {
    expect(fieldResult.monthlySavedHours).toBeCloseTo(54.1, 8)
    expect(fieldResult.annualSavedHours).toBeCloseTo(649.2, 8)
    expect(fieldResult.monthlySavedAmount).toBeCloseTo(101_580, 8)
    expect(fieldResult.annualSavedAmount).toBeCloseTo(1_218_960, 8)
    expect(fieldResult.initialCost).toBe(250_000)
    expect(fieldResult.monthlyRunningCost).toBe(10_000)
    expect(fieldResult.firstYearTotalCost).toBe(370_000)
    expect(fieldResult.firstYearNetBenefit).toBeCloseTo(848_960, 8)
    expect(fieldResult.firstYearRoi).toBeCloseTo(229.4486, 4)
    expect(fieldResult.monthlyNetBenefit).toBeCloseTo(91_580, 8)
    expect(fieldResult.paybackPeriodMonths).toBeCloseTo(2.7299, 4)
    expect(fieldResult.monthlyProjections[24]?.cumulativeNetBenefit).toBeCloseTo(1_947_920, 8)
  })

  test('maps each month and all three projection series without rounding the crossing point', () => {
    const { datasets } = createPaybackChartData(fieldResult, preset.mode)
    const months = Array.from({ length: 25 }, (_, month) => month)
    for (const dataset of datasets.slice(0, 3)) {
      expect(dataset.data.map(point => typeof point === 'object' && point && 'x' in point ? point.x : null)).toEqual(months)
    }
    expect(datasets[0]?.label).toBe('累積創出価値')
    expect(datasets[0]?.data[24]).toMatchObject({ x: 24, y: expect.closeTo(2_437_920, 7) })
    expect(datasets[1]?.data[0]).toEqual({ x: 0, y: 250_000 })
    expect(datasets[1]?.data[24]).toEqual({ x: 24, y: 490_000 })
    expect(datasets[2]?.data[0]).toEqual({ x: 0, y: -250_000 })
    expect(datasets[2]?.data[12]).toMatchObject({ x: 12, y: expect.closeTo(848_960, 7) })
    expect(datasets[3]?.data).toEqual([{ x: 250_000 / 91_580, y: 0 }])
  })
})

describe('payback states', () => {
  test('shows 0 months with an immediate marker', () => {
    const result = calculateRoi({ ...preset, costs: { initialCost: 0, monthlyRunningCost: 10_000 } })
    expect(describePayback(result)).toMatchObject({ state: 'immediate', months: 0 })
    expect(createPaybackChartData(result, preset.mode).datasets[3]?.data).toEqual([{ x: 0, y: 0 }])
  })

  test('marks the exact 24-month boundary and omits points beyond it', () => {
    const tasks = [{ id: 'x', name: 'test', monthlyFrequency: 1, hoursPerExecution: 1, reductionRate: 1, hourlyWage: 1000 }]
    const at = calculateRoi({ ...preset, tasks, costs: { initialCost: 24_000, monthlyRunningCost: 0 } })
    const beyond = calculateRoi({ ...preset, tasks, costs: { initialCost: 25_000, monthlyRunningCost: 0 } })
    expect(createPaybackChartData(at, preset.mode).datasets[3]?.data).toEqual([{ x: 24, y: 0 }])
    expect(describePayback(beyond)).toMatchObject({ state: 'beyond', months: 25 })
    expect(createPaybackChartData(beyond, preset.mode).datasets).toHaveLength(3)
  })

  test('distinguishes absent work and operating costs that prevent recovery', () => {
    const noWork = calculateRoi({ ...preset, tasks: [] })
    const tooCostly = calculateRoi({ ...preset, costs: { initialCost: 0, monthlyRunningCost: 200_000 } })
    expect(describePayback(noWork)).toMatchObject({ months: null, reason: '削減対象の工数がありません。' })
    expect(describePayback(tooCostly)).toMatchObject({ months: null, reason: '月間純効果が0以下のため、回収できません。' })
    expect(createPaybackChartData(tooCostly, preset.mode).datasets).toHaveLength(3)
  })
})

describe('contribution ranking', () => {
  test('uses independent time and amount shares and leaves the original order intact', () => {
    const result = calculateRoi({
      ...preset,
      tasks: [
        { id: 'time', name: 'Time', monthlyFrequency: 2, hoursPerExecution: 2, reductionRate: 1, hourlyWage: 100 },
        { id: 'amount', name: 'Amount', monthlyFrequency: 1, hoursPerExecution: 1, reductionRate: 1, hourlyWage: 1600 },
      ],
    })
    const source = Object.freeze(result.taskBreakdowns)
    expect(rankTaskBreakdowns(source, 'time').map(task => [task.id, task.timeShareRate])).toEqual([['time', 80], ['amount', 20]])
    expect(rankTaskBreakdowns(source, 'amount').map(task => [task.id, task.amountShareRate])).toEqual([['amount', 80], ['time', 20]])
    expect(source.map(task => task.id)).toEqual(['time', 'amount'])
  })

  test('keeps zero denominators and unpaid hours separate', () => {
    const zero = calculateRoi({ ...preset, tasks: preset.tasks.map(task => ({ ...task, reductionRate: 0 })) })
    expect(zero.taskBreakdowns.every(task => task.timeShareRate === 0 && task.amountShareRate === 0)).toBe(true)
    const unpaid = calculateRoi({ ...preset, tasks: preset.tasks.map(task => ({ ...task, hourlyWage: 0 })) })
    expect(unpaid.taskBreakdowns.every(task => task.timeShareRate > 0 && task.amountShareRate === 0)).toBe(true)
  })
})

test('formats compact axis values without losing the sign', () => {
  expect(formatChartYen(0)).toBe('¥0')
  expect(formatChartYen(-250_000)).toBe('-¥25万')
  expect(formatChartYen(1e30)).toBe('¥1.0e+30')
})

test('KPI rendering distinguishes positive, negative, and unavailable values', async () => {
  const markup = async (result: typeof fieldResult) => renderToString(createSSRApp(KpiSummaryGrid, { mode: preset.mode, result }))
  expect(await markup(fieldResult)).toContain('229.4%')
  const zeroCost = calculateRoi({ ...preset, costs: { initialCost: 0, monthlyRunningCost: 0 } })
  const zeroMarkup = await markup(zeroCost)
  expect(zeroMarkup).toContain('初年度総コストが0円')
  expect(zeroMarkup).toContain('0ヶ月')
  const negative = await markup(calculateRoi({ ...preset, tasks: [] }))
  expect(negative).toContain('-100.0%')
  expect(negative).toContain('算出不可')
  expect(negative).toContain('削減対象の工数がありません')
})

test.each(['value_reallocation', 'cost_reduction'] as const)('renders %s labels and provisional notice', async mode => {
  const labels = resultLabels(mode)
  const html = await renderToString(createSSRApp(ResultDashboard, {
    result: fieldResult, mode, project: preset.project, tasks: preset.tasks, error: '', provisional: true,
  }))
  for (const label of [labels.annual, labels.monthly, labels.cumulative, '暫定結果', '1,947,920', '2.7ヶ月']) {
    expect(html).toContain(label)
  }
})

test('shows the six highest-ranked rows initially and offers access to the rest', async () => {
  const entries = Array.from({ length: 50 }, (_, index) => ({
    ...preset.tasks[0]!, id: String(index), name: 'Task ' + index, monthlyFrequency: index + 1,
  }))
  const result = calculateRoi({ ...preset, tasks: entries })
  const html = await renderToString(createSSRApp(TaskBreakdownCard, { mode: preset.mode, tasks: result.taskBreakdowns }))
  expect(html.match(/class="breakdown-heading"/g)).toHaveLength(6)
  expect(html).toContain('Task 49')
  expect(html).toContain('全50件を表示')
  expect(entries.map(task => task.id)).toEqual(Array.from({ length: 50 }, (_, index) => String(index)))
})

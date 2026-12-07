import { expect, test, vi } from 'vitest'
import type { RoiSimulationInput } from '../src/types/roi'
import { FIELD_DIGITALIZATION_PRESET as field } from '../src/constants/presets'
import { createPaybackChartData } from '../src/utils/chartFormatters'
import { buildTaskCsv, downloadTaskCsv } from '../src/utils/csvExport'
import { buildResultReport } from '../src/utils/reportFormatter'
import { calculateRoi } from '../src/utils/roiCalculator'

const task = {
  id: 'reference', name: '照合, "確認"', notes: '一行目\n二行目',
  monthlyFrequency: 100, hoursPerExecution: 0.5, hourlyWage: 2000, reductionRate: 0.8,
}

const cases = [
  {
    name: 'A', rate: 0.8, initial: 300_000, monthly: 10_000, hours: 40, annualHours: 480,
    benefit: 80_000, annualBenefit: 960_000, total: 420_000, net: 540_000, roi: 128.5714285714,
    monthlyNet: 70_000, payback: 4.2857142857, final: 1_380_000, rank: 'S',
    amountText: '¥960,000', roiText: '128.6%', finalText: '¥1,380,000',
  },
  {
    name: 'B', rate: 0.4, initial: 600_000, monthly: 10_000, hours: 20, annualHours: 240,
    benefit: 40_000, annualBenefit: 480_000, total: 720_000, net: -240_000, roi: -33.3333333333,
    monthlyNet: 30_000, payback: 20, final: 120_000, rank: 'C',
    amountText: '¥480,000', roiText: '-33.3%', finalText: '¥120,000',
  },
  {
    name: 'C', rate: 0.2, initial: 300_000, monthly: 30_000, hours: 10, annualHours: 120,
    benefit: 20_000, annualBenefit: 240_000, total: 660_000, net: -420_000, roi: -63.6363636364,
    monthlyNet: -10_000, payback: null, final: -540_000, rank: 'D',
    amountText: '¥240,000', roiText: '-63.6%', finalText: '-¥540,000',
  },
] as const

test.each(cases)('reference $name agrees across calculation, diagnostics, chart data, report and CSV', expected => {
  const input = {
    mode: 'cost_reduction', tasks: [{ ...task, reductionRate: expected.rate }],
    costs: { initialCost: expected.initial, monthlyRunningCost: expected.monthly },
  } as const satisfies RoiSimulationInput
  const result = calculateRoi(input)
  expect(result).toMatchObject({
    monthlySavedHours: expected.hours, annualSavedHours: expected.annualHours,
    monthlySavedAmount: expected.benefit, annualSavedAmount: expected.annualBenefit,
    initialCost: expected.initial, monthlyRunningCost: expected.monthly, firstYearTotalCost: expected.total,
    firstYearNetBenefit: expected.net, monthlyNetBenefit: expected.monthlyNet, diagnostic: { rank: expected.rank },
  })
  expect(result.firstYearRoi).toBeCloseTo(expected.roi, 8)
  if (expected.payback === null) expect(result.paybackPeriodMonths).toBeNull()
  else expect(result.paybackPeriodMonths).toBeCloseTo(expected.payback, 8)
  expect(result.monthlyProjections).toHaveLength(25)
  expect(result.monthlyProjections[24]?.cumulativeNetBenefit).toBe(expected.final)
  expect(result.taskBreakdowns[0]).toMatchObject({ timeShareRate: 100, amountShareRate: 100 })
  const chart = createPaybackChartData(result, input.mode)
  expect(chart.datasets[2]?.data[24]).toEqual({ x: 24, y: expected.final })
  if (expected.payback === null) expect(chart.datasets).toHaveLength(3)
  else expect(chart.datasets[3]?.data).toEqual([{ x: expect.closeTo(expected.payback, 8), y: 0 }])

  const report = buildResultReport(field.project, input.mode, result)
  for (const display of [expected.amountText, expected.roiText, expected.finalText, expected.rank + '：']) {
    expect(report).toContain(display)
  }
  const csv = buildTaskCsv(input.tasks, result, input.mode)
  expect(csv).toContain(`2000,${expected.hours},${expected.annualHours},${expected.benefit},${expected.annualBenefit},100,100`)
})

test.each([0, 6, 12, 24, 25])('preserves the exact recovery boundary at %i months', months => {
  const result = calculateRoi({
    mode: 'cost_reduction', tasks: [{ ...task, reductionRate: 1 }],
    costs: { initialCost: months * 80_000, monthlyRunningCost: 20_000 },
  })
  expect(result.paybackPeriodMonths).toBe(months)
  expect(result.firstYearRoi).toEqual(months === 12 ? 0 : expect.any(Number))
  expect(createPaybackChartData(result, 'cost_reduction').datasets).toHaveLength(months <= 24 ? 4 : 3)
})

test('switching only the mode preserves all numerical results and both contributions', () => {
  const { diagnostic: valueDiagnosis, ...value } = calculateRoi(field)
  const { diagnostic: costDiagnosis, ...cost } = calculateRoi({ ...field, mode: 'cost_reduction' })
  expect(value).toEqual(cost)
  expect(valueDiagnosis.rank).toBe(costDiagnosis.rank)
  expect(value.taskBreakdowns[0]?.timeShareRate).toBeCloseTo(48.0591497, 6)
  expect(value.taskBreakdowns[0]?.amountShareRate).toBeCloseTo(46.0720614, 6)
})

test('CSV object URLs are revoked after the browser initiates the download', () => {
  vi.useFakeTimers()
  const url = 'blob:csv-test'
  const create = vi.spyOn(URL, 'createObjectURL').mockReturnValue(url)
  const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
  const link = { click: vi.fn(), remove: vi.fn(), href: '', download: '' }
  const appendChild = vi.fn()
  vi.stubGlobal('document', { createElement: () => link, body: { appendChild } })
  try {
    downloadTaskCsv('data', 'report.csv')
    expect(create).toHaveBeenCalledWith(expect.any(Blob))
    expect(appendChild).toHaveBeenCalledWith(link)
    expect(link).toMatchObject({ href: url, download: 'report.csv' })
    expect(link.click).toHaveBeenCalledOnce()
    expect(link.remove).toHaveBeenCalledOnce()
    expect(revoke).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1000)
    expect(revoke).toHaveBeenCalledExactlyOnceWith(url)
  } finally {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    vi.useRealTimers()
  }
})

test.each(['monthlyFrequency', 'hoursPerExecution'] as const)('handles a valid zero %s without division or recovery', fieldName => {
  const result = calculateRoi({
    mode: 'cost_reduction', tasks: [{ ...task, [fieldName]: 0 }],
    costs: { initialCost: 30_000, monthlyRunningCost: 500 },
  })
  expect(result).toMatchObject({
    monthlySavedHours: 0, annualSavedAmount: 0, firstYearTotalCost: 36_000,
    firstYearRoi: -100, paybackPeriodMonths: null, diagnostic: { rank: 'D' },
  })
  expect(result.taskBreakdowns[0]).toMatchObject({ timeShareRate: 0, amountShareRate: 0 })
})

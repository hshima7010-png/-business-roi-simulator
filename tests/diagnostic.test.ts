import { expect, test } from 'vitest'
import { FIELD_DIGITALIZATION_PRESET as preset } from '../src/constants/presets'
import { calculateImprovementTargets, generateDiagnostic, unavailableDiagnostic } from '../src/utils/diagnostic'
import { calculateRoi } from '../src/utils/roiCalculator'

const base = calculateRoi(preset)

test.each([
  [100, 6, 'S'],
  [100, 6.01, 'A'],
  [99.99, 5, 'A'],
  [50, 12, 'A'],
  [50, 12.01, 'B'],
  [49.99, 6, 'B'],
  [0, 24, 'B'],
  [0, 24.01, 'C'],
  [-0.01, 2, 'C'],
  [-0.01, 30, 'C'],
])('classifies ROI %s and payback %s as %s at grade boundaries', (firstYearRoi, paybackPeriodMonths, rank) => {
  expect(generateDiagnostic(preset, { ...base, firstYearRoi, paybackPeriodMonths }).rank).toBe(rank)
})

test('prefers D over negative ROI and zero-cost ambiguity when recovery is impossible', () => {
  const negative = calculateRoi({ ...preset, costs: { initialCost: 250_000, monthlyRunningCost: 110_000 } })
  expect(negative.diagnostic.rank).toBe('D')
  expect(negative.diagnostic.suggestions.join(' ')).toContain('月額運用費用¥110,000')
  expect(negative.diagnostic.targets?.maximumInitialCost).toBe(0)
  expect(negative.diagnostic.message).toContain('月間純効果がプラスになりません')
  const noTasks = calculateRoi({ ...preset, tasks: [], costs: { initialCost: 0, monthlyRunningCost: 0 } })
  expect(noTasks.diagnostic.rank).toBe('D')
  expect(noTasks.diagnostic.topTask).toBeNull()
})

test('keeps the zero-cost case separate from D and explains the positive value', () => {
  const result = calculateRoi({ ...preset, costs: { initialCost: 0, monthlyRunningCost: 0 } })
  expect(result.diagnostic.rank).toBe('unassessed')
  expect(result.diagnostic.message).toContain('費用の計上なしで月間¥101,580')
  expect(result.diagnostic.risks.join(' ')).toContain('初期費用（開発、導入、教育）')
  expect(result.diagnostic.risks.join(' ')).toContain('月額費用（ライセンス、保守、運用管理）')
  expect(result.paybackPeriodMonths).toBe(0)
})

test('marks range errors and invalid-input diagnostics as unassessed', () => {
  expect(generateDiagnostic(preset, { ...base, firstYearRoi: null }).message).toContain('数値の計算範囲')
  expect(generateDiagnostic(preset, { ...base, paybackPeriodMonths: null }).rank).toBe('unassessed')
  expect(unavailableDiagnostic('入力不正')).toMatchObject({ rank: 'unassessed', message: '入力不正', targets: null })
})

test('generates long-recovery and negative-ROI proposals from the actual inputs', () => {
  const result = calculateRoi({ ...preset, costs: { initialCost: 3_000_000, monthlyRunningCost: 30_000 } })
  expect(result.diagnostic.rank).toBe('C')
  expect(result.diagnostic.suggestions.join(' ')).toContain('初期費用¥3,000,000')
  expect(result.diagnostic.suggestions.join(' ')).toContain('「現場情報の確認」から小規模')
  expect(result.diagnostic.topTask?.name).toBe('現場情報の確認')
})

test('flags a 90% reduction and a 50% contribution at their inclusive boundaries', () => {
  const task = { id: 'one', name: '入力作業', monthlyFrequency: 10, hoursPerExecution: 1, reductionRate: 0.9, hourlyWage: 1000 }
  const result = calculateRoi({ ...preset, tasks: [task, { ...task, id: 'two', name: '照合作業' }] })
  expect(result.diagnostic.risks.join(' ')).toContain('「入力作業」90%')
  expect(result.diagnostic.suggestions.join(' ')).toContain('「入力作業」に効果が集中しています（時間 50%、金額 50%）')
  expect(calculateRoi({ ...preset, tasks: [{ ...task, reductionRate: 0.899 }] }).diagnostic.risks.join(' ')).not.toContain('高い削減率')
})

test('makes time-value and cost-reduction diagnostics distinguishable', () => {
  expect(base.diagnostic.rank).toBe('S')
  expect(base.diagnostic.message).toContain('時間価値換算')
  expect(base.diagnostic.suggestions.join(' ')).toContain('月間54.1 時間を顧客対応')
  const cost = calculateRoi({ ...preset, mode: 'cost_reduction' })
  expect(cost.diagnostic.risks.join(' ')).toContain('人件費相当')
  expect(cost.diagnostic.suggestions.join(' ')).not.toContain('再配分')
})

test.each([
  [300_000, 10_000, 8400, -1600, 10_000, 35_000, 26_600, 1600, 0],
  [300_000, 10_000, 10_000, 0, 10_000, 35_000, 25_000, 0, 0],
  [250_000, 10_000, 101_580, 91_580, 10_000, 30_833.3333333333, 0, 0, 1_098_960],
])('computes improvement targets for costs %s and %s and monthly effect %s', (
  initialCost, monthlyRunningCost, monthlySavedAmount, monthlyNetBenefit,
  monthlyBreakEven, requiredMonthlyEffect, additionalMonthlyEffect, monthlyBreakEvenGap, maximumInitialCost,
) => {
  const targets = calculateImprovementTargets({ initialCost, monthlyRunningCost, monthlySavedAmount, monthlyNetBenefit })
  expect(targets).toMatchObject({ monthlyBreakEven, additionalMonthlyEffect, monthlyBreakEvenGap, maximumInitialCost })
  expect(targets.requiredMonthlyEffect).toBeCloseTo(requiredMonthlyEffect, 8)
})

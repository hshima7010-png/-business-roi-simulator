import type { RoiSimulationResult, TaskBreakdown, TimeValueMode } from '../types/roi'

export function resultLabels(mode: TimeValueMode) {
  return mode === 'value_reallocation'
    ? {
        annual: '年間創出価値', monthly: '月間創出価値', cumulative: '累積創出価値',
        note: '創出価値は削減時間を金額に換算したものです。実際の売上、利益、現金収入を保証するものではありません。',
      }
    : {
        annual: '年間削減効果額', monthly: '月間削減効果額', cumulative: '累積削減効果額',
        note: '削減効果額は人件費相当の推計値です。実際の支出削減は導入後の運用によって異なります。',
      }
}

export function describePayback(result: RoiSimulationResult | null) {
  const months = result?.paybackPeriodMonths ?? null
  if (!result) return { months, state: 'unavailable', reason: '試算結果がありません。' } as const
  if (months === null) {
    const reason = result.monthlySavedHours <= 0
      ? '削減対象の工数がありません。'
      : result.monthlyNetBenefit <= 0
        ? '月間純効果が0以下のため、回収できません。'
        : '回収期間が計算可能な範囲を超えています。'
    return { months, state: 'unavailable', reason } as const
  }
  if (months === 0 && result.initialCost === 0) {
    return { months, state: 'immediate', reason: '初期費用なし・月間純効果はプラス' } as const
  }
  if (months > 24) return { months, state: 'beyond', reason: '回収は24ヶ月を超えます。' } as const
  return { months, state: 'within', reason: '24ヶ月以内に回収' } as const
}

export type AnalysisAxis = 'time' | 'amount'

export function rankTaskBreakdowns(tasks: readonly TaskBreakdown[], axis: AnalysisAxis) {
  return [...tasks].sort((left, right) => axis === 'time'
    ? right.annualSavedHours - left.annualSavedHours
    : right.annualSavedAmount - left.annualSavedAmount)
}

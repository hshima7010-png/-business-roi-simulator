import type { DiagnosticRank, DiagnosticSummary, ProcessTask, RoiSimulationInput, RoiSimulationResult, TaskBreakdown } from '../types/roi'
import { resultLabels } from './dashboardResults'
import { formatHours, formatPaybackPeriod, formatPercent, formatYen } from './formatters'

export const DIAGNOSTIC_THRESHOLDS = [
  { rank: 'S', minimumRoi: 100, maximumPayback: 6 },
  { rank: 'A', minimumRoi: 50, maximumPayback: 12 },
  { rank: 'B', minimumRoi: 0, maximumPayback: 24 },
] as const

export const DIAGNOSTIC_NOTICE = '入力値に基づくルールベースの独自の簡易評価です。一般的な投資評価基準や投資成功の保証ではありません。'
const CONCENTRATION_RATE = 50
const HIGH_REDUCTION_RATE = 0.9
const TARGET_MONTHS = 12

type Metrics = Omit<RoiSimulationResult, 'diagnostic'>
const grades: Record<DiagnosticRank, { title: string; status: DiagnosticSummary['status'] }> = {
  S: { title: '高い投資効果', status: 'excellent' },
  A: { title: '良好な投資効果', status: 'good' },
  B: { title: '一定の投資効果', status: 'good' },
  C: { title: '投資条件の見直しを推奨', status: 'caution' },
  D: { title: '投資回収が困難', status: 'negative' },
  unassessed: { title: '評価対象外', status: 'unavailable' },
}

const taskName = (task: { name: string }) => task.name.trim() || '名称未入力の業務'

export function unavailableDiagnostic(message: string): DiagnosticSummary {
  return {
    rank: 'unassessed', ...grades.unassessed, message,
    positives: [], risks: [], suggestions: [], topTask: null, targets: null,
  }
}

export function calculateImprovementTargets(result: Pick<Metrics, 'initialCost' | 'monthlyRunningCost' | 'monthlySavedAmount' | 'monthlyNetBenefit'>) {
  const monthlyBreakEven = result.monthlyRunningCost
  const requiredMonthlyEffect = result.initialCost / TARGET_MONTHS + monthlyBreakEven
  return {
    monthlyBreakEven,
    requiredMonthlyEffect,
    additionalMonthlyEffect: Math.max(0, requiredMonthlyEffect - result.monthlySavedAmount),
    monthlyBreakEvenGap: Math.max(0, monthlyBreakEven - result.monthlySavedAmount),
    maximumInitialCost: Math.max(0, result.monthlyNetBenefit * TARGET_MONTHS),
  }
}

function assess(result: Metrics): { rank: DiagnosticRank; message: string } {
  const { firstYearRoi: roi, paybackPeriodMonths: payback } = result
  const figures = `初年度ROIは${formatPercent(roi, 1)}、投資回収期間は${formatPaybackPeriod(payback)}です。`
  // 数値範囲 → 削減工数・月次収支 → ゼロ費用 → S / A / B / C
  if ((roi === null && result.firstYearTotalCost > 0)
    || (payback === null && result.monthlySavedHours > 0 && result.monthlyNetBenefit > 0)) {
    return { rank: 'unassessed', message: 'ROIまたは回収期間が数値の計算範囲を超えています。' }
  }
  if (result.monthlySavedHours <= 0) return { rank: 'D', message: '有効な削減工数がありません。業務の実施回数、作業時間、削減率を確認してください。' }
  if (result.monthlyNetBenefit <= 0) {
    return { rank: 'D', message: `月間効果額${formatYen(result.monthlySavedAmount)}が月額運用費用${formatYen(result.monthlyRunningCost)}以下で、月間純効果がプラスになりません。` }
  }
  if (roi === null) {
    return { rank: 'unassessed', message: `初年度総コストが0円のため、ROIは定義できません。費用の計上なしで月間${formatYen(result.monthlySavedAmount)}の効果が試算されています。` }
  }
  const matched = DIAGNOSTIC_THRESHOLDS.find(rule => roi >= rule.minimumRoi && payback !== null && payback <= rule.maximumPayback)
  if (matched) {
    return { rank: matched.rank, message: `${figures} ROIが${matched.minimumRoi}%以上で、${matched.maximumPayback}ヶ月以内の回収条件を満たします。` }
  }
  const condition = roi < 0 && payback !== null && payback > 24
    ? '初年度ROIがマイナスで、回収期間も24ヶ月を超えます。'
    : roi < 0 ? '初年度ROIがマイナスです。' : '回収期間が24ヶ月を超えます。'
  return { rank: 'C', message: `${figures} ${condition}` }
}

function topTaskByEffect(tasks: readonly TaskBreakdown[]) {
  const top = tasks.reduce<TaskBreakdown | null>((best, task) => {
    if (!best || task.annualSavedAmount > best.annualSavedAmount
      || (task.annualSavedAmount === best.annualSavedAmount && task.annualSavedHours > best.annualSavedHours)) return task
    return best
  }, null)
  return top && top.annualSavedHours > 0 ? top : null
}

function describeHighReduction(tasks: readonly ProcessTask[]) {
  const high = tasks.filter(task => Number.isFinite(task.reductionRate) && task.reductionRate >= HIGH_REDUCTION_RATE)
    .sort((a, b) => b.reductionRate - a.reductionRate)
  if (!high.length) return null
  const examples = high.slice(0, 3).map(task => `「${taskName(task)}」${formatPercent(Math.min(1, task.reductionRate) * 100, 1)}`)
  return examples.join('、') + (high.length > examples.length ? `ほか${high.length - examples.length}件` : '')
}

export function generateDiagnostic(input: RoiSimulationInput, result: Metrics): DiagnosticSummary {
  const labels = resultLabels(input.mode)
  const { rank, message } = assess(result)
  const positives: string[] = []
  const risks: string[] = []
  const suggestions: string[] = []
  const topTask = topTaskByEffect(result.taskBreakdowns)
  const targets = calculateImprovementTargets(result)

  if (result.monthlySavedHours > 0) positives.push(`年間で${formatHours(result.annualSavedHours, 1)}の削減を試算しています。`)
  if (result.firstYearNetBenefit > 0) positives.push(`初年度純効果は${formatYen(result.firstYearNetBenefit)}のプラスです。`)

  if (result.monthlySavedHours <= 0) suggestions.push('実施回数と所要時間を実測し、削減可能な業務を追加または再選定してください。')
  if (result.monthlyNetBenefit <= 0) {
    risks.push('現状の月間効果額では運用費用を上回れません。')
    suggestions.push(`月額運用費用${formatYen(result.monthlyRunningCost)}の内訳を見直し、対象業務や削減率の根拠を再確認してください。`)
  }
  if (result.firstYearRoi !== null && result.firstYearRoi < 0) {
    suggestions.push(`初期費用${formatYen(result.initialCost)}の開発・導入範囲を見直し、段階導入や対象業務の追加を比較してください。`)
  }
  if (result.paybackPeriodMonths !== null && result.paybackPeriodMonths > TARGET_MONTHS) {
    suggestions.push(`回収まで${formatPaybackPeriod(result.paybackPeriodMonths)}です。${topTask ? `「${taskName(topTask)}」から` : ''}小規模に始め、既存サービスやノーコードで初期費用を抑えられるか確認してください。`)
  }
  for (const task of result.taskBreakdowns) {
    const shares = [
      task.timeShareRate >= CONCENTRATION_RATE ? `時間 ${formatPercent(task.timeShareRate, 1)}` : '',
      task.amountShareRate >= CONCENTRATION_RATE ? `金額 ${formatPercent(task.amountShareRate, 1)}` : '',
    ].filter(Boolean)
    if (shares.length) suggestions.push(`「${taskName(task)}」に効果が集中しています（${shares.join('、')}）。優先候補として先行検証し、実績が想定を下回った場合も確認してください。`)
  }
  const highReduction = describeHighReduction(input.tasks)
  if (highReduction) {
    risks.push(`高い削減率を設定しています（${highReduction}）。例外対応や確認作業を含む工数で実現可能性を検証してください。`)
    suggestions.push(`削減率の高い業務（${highReduction}）を試験運用し、例外を含めた削減率を実測してください。`)
  }
  const omittedFees = [
    result.initialCost === 0 ? '初期費用（開発、導入、教育）' : '',
    result.monthlyRunningCost === 0 ? '月額費用（ライセンス、保守、運用管理）' : '',
  ].filter(Boolean)
  if (omittedFees.length) {
    const fees = omittedFees.join('・')
    risks.push(`${fees}が0円の条件です。費用が発生する場合は計上漏れがないか確認してください。`)
    suggestions.push(`${fees}の発生有無を確認し、必要なものを見積もりに含めてください。`)
  }
  if (input.mode === 'value_reallocation' && result.monthlySavedHours > 0) {
    suggestions.push(`月間${formatHours(result.monthlySavedHours, 1)}を顧客対応、営業、データ分析、企画・品質改善のどこへ再配分するか決め、担当者と測定指標を設定してください。`)
  }
  if (!suggestions.length) suggestions.push('導入前後の工数を同じ条件で計測し、想定と実績の差を定期的に確認してください。')

  risks.push(labels.note)
  risks.push('毎月の効果と運用費用が一定の前提です。現場の運用定着や例外対応を含め、導入後に前提を見直してください。')

  return {
    rank, ...grades[rank], message: input.mode === 'value_reallocation' ? `時間価値換算上の評価です。 ${message}` : message,
    positives, risks, suggestions: [...new Set(suggestions)], topTask, targets: rank === 'unassessed' && result.firstYearTotalCost > 0 ? null : targets,
  }
}

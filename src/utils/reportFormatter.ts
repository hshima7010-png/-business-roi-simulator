import type { ProjectInfo, RoiSimulationResult, TimeValueMode } from '../types/roi'
import { describePayback, resultLabels } from './dashboardResults'
import { DIAGNOSTIC_NOTICE } from './diagnostic'
import { formatFixed, formatHours, formatPaybackPeriod, formatPercent, formatYen } from './formatters'

export function evaluationModeLabel(mode: TimeValueMode): string {
  return mode === 'cost_reduction' ? 'コスト削減' : '付加価値創出（時間価値換算）'
}

export function exportBlockedReason(result: RoiSimulationResult | null, provisional: boolean): string {
  if (provisional) return '暫定結果は出力できません。入力エラーを解消してください。'
  return result ? '' : '出力できる試算結果がありません。'
}

export function buildResultReport(project: Readonly<ProjectInfo>, mode: TimeValueMode, result: RoiSimulationResult): string {
  const labels = resultLabels(mode)
  const payback = describePayback(result)
  const diagnosis = result.diagnostic
  const rows = [
    'Business ROI Simulator | 投資対効果レポート',
    '',
    `プロジェクト名：${project.name || '未設定'}`,
    `プロジェクト概要：${project.description || '未設定'}`,
    `対象部門：${project.department || '未設定'}`,
    `改善施策の種類：${project.improvementType}`,
    `評価モード：${evaluationModeLabel(mode)}`,
    '',
    '【主要指標】',
    `年間削減時間：${formatHours(result.annualSavedHours, 1)}`,
    `${labels.annual}：${formatYen(result.annualSavedAmount)}`,
    `初年度総コスト：${formatYen(result.firstYearTotalCost)}`,
    `初年度純効果：${formatYen(result.firstYearNetBenefit)}`,
    `初年度ROI：${result.firstYearRoi === null ? '算出不可' : formatFixed(result.firstYearRoi, 1) + '%'}`,
    `投資回収期間：${payback.months === null ? '算出不可' : formatPaybackPeriod(payback.months)}（${payback.reason}）`,
    `24ヶ月累積純効果：${formatYen(result.monthlyProjections[24]?.cumulativeNetBenefit ?? null)}`,
    '',
    '【業務別改善効果】',
    ...(result.taskBreakdowns.length ? result.taskBreakdowns.map(task =>
      `・${task.name || '名称未入力の業務'}｜月間 ${formatHours(task.monthlySavedHours)}｜年間 ${formatHours(task.annualSavedHours)}｜${labels.annual} ${formatYen(task.annualSavedAmount)}｜時間寄与率 ${formatPercent(task.timeShareRate)}｜金額寄与率 ${formatPercent(task.amountShareRate)}`
    ) : ['登録業務なし']),
    '',
    '【総合診断】',
    diagnosis.rank === 'unassessed' ? diagnosis.title : `${diagnosis.rank}：${diagnosis.title}`,
    diagnosis.message,
    ...(diagnosis.topTask ? [`効果が最大の業務：${diagnosis.topTask.name}`] : []),
    '',
    '【主な改善提案】',
    ...(diagnosis.suggestions.length ? diagnosis.suggestions.map(suggestion => '・' + suggestion) : ['該当なし']),
    '',
    '【試算上の注意事項】',
    ...diagnosis.risks.map(risk => '・' + risk),
    '・' + DIAGNOSTIC_NOTICE,
  ]
  return rows.join('\n')
}

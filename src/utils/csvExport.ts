import type { ProcessTask, RoiSimulationResult, TimeValueMode } from '../types/roi'
import { evaluationModeLabel } from './reportFormatter'

export const CSV_HEADERS = [
  '業務名', '業務カテゴリ', '月間実施回数（回/月）', '1回あたりの作業時間（時間/回）',
  '削減率（%）', '時間単価（円/時間）', '月間削減時間（時間）', '年間削減時間（時間）',
  '月間金額換算効果（円）', '年間金額換算効果（円）', '削減時間寄与率（%）', '金額換算効果寄与率（%）',
  '備考', '評価モード',
] as const

function textCell(value: string): string {
  const normalized = value.normalize('NFKC')
  const significant = normalized.replace(/^[\p{White_Space}\p{Cc}\p{Cf}]+/u, '')
  // 表計算ソフトで数式として評価されうる入力を文字列として扱わせる。
  const guarded = /^[=+\-@]/.test(significant) || /^[\t\r\n]/.test(normalized) ? "'" + value : value
  return '"' + guarded.replaceAll('"', '""') + '"'
}

function numberCell(value: number | undefined): string {
  return value !== undefined && Number.isFinite(value) ? String(value) : ''
}

export function buildTaskCsv(tasks: readonly Readonly<ProcessTask>[], result: RoiSimulationResult, mode: TimeValueMode): string {
  const breakdowns = new Map(result.taskBreakdowns.map(breakdown => [breakdown.id, breakdown]))
  const lines = tasks.map(task => {
    const breakdown = breakdowns.get(task.id)
    const reductionPercent = Number((task.reductionRate * 100).toPrecision(15))
    return [
      textCell(task.name), textCell(task.category ?? ''),
      numberCell(task.monthlyFrequency), numberCell(task.hoursPerExecution), numberCell(reductionPercent), numberCell(task.hourlyWage),
      numberCell(breakdown?.monthlySavedHours), numberCell(breakdown?.annualSavedHours),
      numberCell(breakdown?.monthlySavedAmount), numberCell(breakdown?.annualSavedAmount),
      numberCell(breakdown?.timeShareRate), numberCell(breakdown?.amountShareRate),
      textCell(task.notes ?? ''), textCell(evaluationModeLabel(mode)),
    ].join(',')
  })
  return '\uFEFF' + [CSV_HEADERS.join(','), ...lines].join('\r\n') + '\r\n'
}

export function taskCsvFilename(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `business-roi-simulator_${year}-${month}-${day}.csv`
}

export function downloadTaskCsv(csv: string, filename: string) {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  try {
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
  } finally {
    link.remove()
    // ダウンロード開始に必要な間だけURLを維持する。
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}

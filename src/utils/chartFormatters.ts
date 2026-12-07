import type { ChartData } from 'chart.js'
import type { RoiSimulationResult, TimeValueMode } from '../types/roi'
import { describePayback, resultLabels } from './dashboardResults'
import { formatNumber, formatYen } from './formatters'

const compactNumber = new Intl.NumberFormat('ja-JP', { notation: 'compact', maximumFractionDigits: 1 })

export function formatChartYen(amount: number): string {
  if (Math.abs(amount) >= 1e16) return '¥' + amount.toExponential(1)
  if (Math.abs(amount) < 10_000) return formatYen(amount)
  return (amount < 0 ? '-¥' : '¥') + compactNumber.format(Math.abs(amount))
}

export function createPaybackChartData(result: RoiSimulationResult, mode: TimeValueMode): ChartData<'line'> {
  const points = result.monthlyProjections
  const payback = describePayback(result)
  const data: ChartData<'line'> = {
    datasets: [
      {
        label: resultLabels(mode).cumulative,
        data: points.map(point => ({ x: point.month, y: point.cumulativeBenefit })),
        borderColor: '#2563eb', backgroundColor: '#2563eb', pointRadius: 0,
        order: 2,
      },
      {
        label: '累積投資コスト',
        data: points.map(point => ({ x: point.month, y: point.cumulativeCost })),
        borderColor: '#64748b', backgroundColor: '#64748b', borderDash: [6, 4], pointRadius: 0,
        order: 2,
      },
      {
        label: '累積純効果',
        data: points.map(point => ({ x: point.month, y: point.cumulativeNetBenefit })),
        borderColor: '#059669', backgroundColor: '#059669', borderDash: [2, 3], pointRadius: 0,
        order: 1,
      },
    ],
  }
  if (payback.state === 'immediate' || payback.state === 'within') {
    data.datasets.push({
      label: '投資回収', data: [{ x: payback.months, y: 0 }], showLine: false,
      pointRadius: 5, pointHoverRadius: 7, pointHitRadius: 10, clip: 8,
      borderColor: '#92400e', backgroundColor: '#f59e0b', order: 0,
    })
  }
  return data
}

export function formatChartMonth(month: number): string {
  return `${formatNumber(month, 1)}ヶ月`
}

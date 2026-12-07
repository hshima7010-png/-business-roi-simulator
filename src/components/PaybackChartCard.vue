<script setup lang="ts">
import { ChartSpline } from '@lucide/vue'
import { computed } from 'vue'
import { Line } from 'vue-chartjs'
import {
  Chart, LineController, LineElement, LinearScale, PointElement, Tooltip,
} from 'chart.js'
import type { ChartOptions, Plugin } from 'chart.js'
import type { RoiSimulationResult, TimeValueMode } from '../types/roi'
import { createPaybackChartData, formatChartMonth, formatChartYen } from '../utils/chartFormatters'
import { describePayback, resultLabels } from '../utils/dashboardResults'
import { formatYen } from '../utils/formatters'
import SectionHeading from './ui/SectionHeading.vue'

Chart.register(LineController, LineElement, LinearScale, PointElement, Tooltip)
const props = defineProps<{ result: RoiSimulationResult | null; mode: TimeValueMode }>()
const chartInput = computed((previous?: { result: RoiSimulationResult | null; mode: TimeValueMode }) => {
  const { result, mode } = props
  if (previous?.mode === mode && previous.result && result
    && previous.result.initialCost === result.initialCost
    && previous.result.monthlyRunningCost === result.monthlyRunningCost
    && previous.result.monthlySavedAmount === result.monthlySavedAmount
    && previous.result.paybackPeriodMonths === result.paybackPeriodMonths) return previous
  return { result, mode }
})
const data = computed(() => {
  const { result, mode } = chartInput.value
  return result ? createPaybackChartData(result, mode) : null
})
const negativeZone: Plugin<'line'> = {
  id: 'negative-zone',
  beforeDraw(chart) {
    const { left, right, top, bottom } = chart.chartArea
    if (chart.scales.y.min >= 0) return
    const start = Math.max(top, Math.min(bottom, chart.scales.y.getPixelForValue(0)))
    const context = chart.ctx
    context.save()
    context.fillStyle = '#fff5f5'
    context.fillRect(left, start, right - left, bottom - start)
    context.restore()
  },
}
const chartPlugins = [negativeZone]
const labels = computed(() => resultLabels(props.mode))
const payback = computed(() => describePayback(props.result))
const projections = computed(() => props.result?.monthlyProjections ?? [])
const chartOptions: ChartOptions<'line'> = {
  responsive: true,
  maintainAspectRatio: false,
  animation: false,
  locale: 'ja-JP',
  elements: { line: { borderWidth: 2, tension: 0 } },
  interaction: { mode: 'nearest', axis: 'x', intersect: false },
  scales: {
    x: {
      type: 'linear', min: 0, max: 24,
      ticks: { stepSize: 6, autoSkip: false, maxRotation: 0, font: { size: 12 }, color: '#334155', callback: value => formatChartMonth(Number(value)) },
      grid: { display: false },
    },
    y: {
      beginAtZero: true,
      ticks: { maxTicksLimit: 5, font: { size: 12 }, color: '#334155', callback: value => formatChartYen(Number(value)) },
      grid: {
        color: context => context.tick.value === 0 ? '#64748b' : '#e2e8f0',
        lineWidth: context => context.tick.value === 0 ? 2 : 1,
      },
    },
  },
  plugins: {
    tooltip: {
      backgroundColor: '#0f172a', padding: 10, titleFont: { size: 13 }, bodyFont: { size: 12 },
      callbacks: {
        title: items => formatChartMonth(items[0]?.parsed.x ?? 0),
        label: context => context.dataset.label === '投資回収'
          ? '投資回収：' + formatChartMonth(context.parsed.x ?? 0)
          : context.dataset.label + '：' + formatYen(context.parsed.y),
      },
    },
  },
}
</script>

<template>
  <section class="surface-card dashboard-card" aria-labelledby="payback-title">
    <SectionHeading level="h3" id="payback-title" title="24ヶ月累積投資効果">
      <template #icon><ChartSpline :size="17" /></template>
    </SectionHeading>
    <p v-if="mode === 'value_reallocation'" class="dashboard-note">時間価値を金額換算した推移です。現金収支とは区別してください。</p>
    <dl class="chart-metrics">
      <div><dt>12ヶ月累積純効果</dt><dd>{{ formatYen(projections[12]?.cumulativeNetBenefit ?? null) }}</dd></div>
      <div><dt>24ヶ月累積純効果</dt><dd>{{ formatYen(projections[24]?.cumulativeNetBenefit ?? null) }}</dd></div>
      <div><dt>投資回収期間</dt><dd>{{ payback.months === null ? '算出不可' : formatChartMonth(payback.months) }}</dd></div>
    </dl>
    <template v-if="data">
      <ul class="chart-legend" aria-label="グラフの凡例">
        <li><span class="legend-line benefit-line" aria-hidden="true"></span>{{ labels.cumulative }}</li>
        <li><span class="legend-line cost-line" aria-hidden="true"></span>累積投資コスト</li>
        <li><span class="legend-line net-line" aria-hidden="true"></span>累積純効果</li>
      </ul>
      <div class="payback-chart">
        <Line :data="data" :options="chartOptions" :plugins="chartPlugins" aria-label="0〜24ヶ月の累積投資効果。月別の値は下の表に掲載。" />
      </div>
      <p class="chart-payback-note" :data-state="payback.state">
        <span v-if="payback.state === 'within' || payback.state === 'immediate'" class="payback-dot" aria-hidden="true"></span>
        <template v-if="payback.state === 'within'">投資回収 {{ formatChartMonth(payback.months) }}</template>
        <template v-else>{{ payback.reason }}</template>
      </p>
      <details class="chart-data">
        <summary>月別データを表示</summary>
        <table>
          <caption class="sr-only">月別の累積投資効果（円）</caption>
          <thead><tr><th scope="col">月</th><th scope="col">{{ labels.cumulative }}</th><th scope="col">累積投資コスト</th><th scope="col">累積純効果</th></tr></thead>
          <tbody>
            <tr v-for="point in projections" :key="point.month">
              <th scope="row">{{ point.month }}</th>
              <td>{{ formatYen(point.cumulativeBenefit) }}</td>
              <td>{{ formatYen(point.cumulativeCost) }}</td>
              <td>{{ formatYen(point.cumulativeNetBenefit) }}</td>
            </tr>
          </tbody>
        </table>
      </details>
    </template>
    <p v-else class="dashboard-note">試算結果を取得できないため、グラフを表示できません。</p>
  </section>
</template>

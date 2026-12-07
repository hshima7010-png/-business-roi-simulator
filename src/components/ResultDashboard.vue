<script setup lang="ts">
import { ChartNoAxesCombined } from '@lucide/vue'
import { computed, onMounted, onUnmounted, ref, useTemplateRef } from 'vue'
import type { ProcessTask, ProjectInfo, RoiSimulationResult, TimeValueMode } from '../types/roi'
import { resultLabels } from '../utils/dashboardResults'
import { unavailableDiagnostic } from '../utils/diagnostic'
import DiagnosticSummaryCard from './DiagnosticSummaryCard.vue'
import ExportActions from './ExportActions.vue'
import ImprovementSuggestionsCard from './ImprovementSuggestionsCard.vue'
import RiskNoticeCard from './RiskNoticeCard.vue'
import CalculationSummaryCard from './CalculationSummaryCard.vue'
import KpiSummaryGrid from './KpiSummaryGrid.vue'
import PaybackChartCard from './PaybackChartCard.vue'
import TaskBreakdownCard from './TaskBreakdownCard.vue'

const props = defineProps<{
  result: RoiSimulationResult | null
  project: Readonly<ProjectInfo>
  tasks: readonly Readonly<ProcessTask>[]
  mode: TimeValueMode
  error: string
  provisional: boolean
}>()
const panel = useTemplateRef<HTMLElement>('panel')
const fits = ref(false)
const diagnostic = computed(() => {
  if (props.provisional) return unavailableDiagnostic('無効な入力があるため、診断を保留しています。')
  return props.result?.diagnostic ?? unavailableDiagnostic(props.error || '評価に必要な試算結果がありません。')
})
const risks = computed(() => diagnostic.value.risks.length ? diagnostic.value.risks : [
  resultLabels(props.mode).note,
  '毎月の効果と運用費用が一定と仮定しています。',
])
let observer: ResizeObserver | undefined

function measure() {
  fits.value = (panel.value?.offsetHeight ?? Infinity) + 48 <= window.innerHeight
}

onMounted(() => {
  measure()
  window.addEventListener('resize', measure)
  if (typeof ResizeObserver !== 'undefined' && panel.value) {
    observer = new ResizeObserver(measure)
    observer.observe(panel.value)
  }
})
onUnmounted(() => {
  window.removeEventListener('resize', measure)
  observer?.disconnect()
})
</script>

<template>
  <section id="result-area" ref="panel" tabindex="-1" class="result-panel" :class="{ 'result-fits': fits }" aria-labelledby="results-title">
    <div class="result-heading">
      <div class="section-heading-title">
        <span class="section-icon" aria-hidden="true"><ChartNoAxesCombined :size="18" /></span>
        <h2 id="results-title">投資対効果ダッシュボード</h2>
      </div>
      <span v-if="!provisional && !error" class="live-chip"><span aria-hidden="true"></span> リアルタイム</span>
    </div>
    <p v-if="error" class="notice" role="alert">{{ error }}</p>
    <p v-if="provisional" id="provisional-result" class="notice" role="status">
      入力を確認してください。最後に有効だった入力値を使用した暫定結果です。
    </p>
    <div :class="{ 'provisional-kpis': provisional }" :aria-describedby="provisional ? 'provisional-result' : undefined">
      <KpiSummaryGrid :result="result" :mode="mode" />
    </div>
    <DiagnosticSummaryCard :diagnostic="diagnostic" :result="provisional ? null : result" />
    <ExportActions :project="project" :mode="mode" :tasks="tasks" :result="result" :provisional="provisional" />
    <PaybackChartCard :result="result" :mode="mode" />
    <TaskBreakdownCard :tasks="result?.taskBreakdowns ?? []" :mode="mode" />
    <CalculationSummaryCard :result="result" :mode="mode" />
    <ImprovementSuggestionsCard :diagnostic="diagnostic" :mode="mode"
      :show-monthly-gap="result !== null && result.monthlyNetBenefit <= 0" />
    <RiskNoticeCard :project="project" :risks="risks" />
  </section>
</template>

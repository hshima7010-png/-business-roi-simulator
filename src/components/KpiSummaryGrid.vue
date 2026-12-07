<script setup lang="ts">
import { ChartNoAxesCombined, Clock3, Coins, Timer } from '@lucide/vue'
import { computed } from 'vue'
import type { RoiSimulationResult, TimeValueMode } from '../types/roi'
import { describePayback, resultLabels } from '../utils/dashboardResults'
import { formatFixed, formatYen } from '../utils/formatters'
import KpiCard from './KpiCard.vue'

const props = defineProps<{ result: RoiSimulationResult | null; mode: TimeValueMode }>()
const payback = computed(() => describePayback(props.result))
const roi = computed(() => props.result?.firstYearRoi ?? null)
const labels = computed(() => resultLabels(props.mode))
</script>

<template>
  <div class="kpi-grid" aria-label="主要指標">
    <KpiCard label="年間削減時間" :value="formatFixed(result?.annualSavedHours ?? null, 1)" detail="時間 / 年">
      <template #icon><Clock3 :size="17" /></template>
    </KpiCard>
    <KpiCard :label="labels.annual" :value="formatYen(result?.annualSavedAmount ?? null)" detail="円 / 年"
      :tone="result && result.annualSavedAmount > 0 ? 'positive' : undefined">
      <template #icon><Coins :size="17" /></template>
    </KpiCard>
    <KpiCard label="初年度ROI" :value="roi === null ? '算出不可' : formatFixed(roi, 1) + '%'"
      :tone="roi === null ? 'neutral' : roi > 0 ? 'positive' : roi < 0 ? 'negative' : 'neutral'"
      :status="roi === null ? undefined : roi > 0 ? 'プラス' : roi < 0 ? 'マイナス' : '収支均衡'"
      :detail="roi === null && result?.firstYearTotalCost === 0 ? '初年度総コストが0円です。' : '初年度総コストに対する純効果の割合'">
      <template #icon><ChartNoAxesCombined :size="17" /></template>
    </KpiCard>
    <KpiCard label="投資回収期間"
      :value="payback.months === null ? '算出不可' : (payback.months === 0 ? '0' : formatFixed(payback.months, 1)) + 'ヶ月'"
      :tone="payback.state === 'unavailable' ? 'neutral' : payback.state === 'beyond' ? 'warning' : 'positive'"
      :detail="(mode === 'value_reallocation' ? '時間価値換算上の試算。' : '') + payback.reason">
      <template #icon><Timer :size="17" /></template>
    </KpiCard>
  </div>
</template>

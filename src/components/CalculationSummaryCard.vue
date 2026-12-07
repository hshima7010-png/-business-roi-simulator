<script setup lang="ts">
import { ListEnd } from '@lucide/vue'
import { computed } from 'vue'
import type { RoiSimulationResult, TimeValueMode } from '../types/roi'
import { resultLabels } from '../utils/dashboardResults'
import { formatHours, formatYen } from '../utils/formatters'
import SectionHeading from './ui/SectionHeading.vue'

const props = defineProps<{ result: RoiSimulationResult | null; mode: TimeValueMode }>()
const rows = computed(() => {
  const result = props.result
  return [
    { label: '月間削減時間', value: formatHours(result?.monthlySavedHours ?? null, 1) },
    { label: resultLabels(props.mode).monthly, value: formatYen(result?.monthlySavedAmount ?? null) },
    { label: '初年度総コスト', value: formatYen(result?.firstYearTotalCost ?? null) },
    { label: '初年度純効果', value: formatYen(result?.firstYearNetBenefit ?? null) },
    { label: '月間純効果', value: formatYen(result?.monthlyNetBenefit ?? null) },
    { label: '24ヶ月累積純効果', value: formatYen(result?.monthlyProjections[24]?.cumulativeNetBenefit ?? null) },
  ]
})
</script>

<template>
  <section class="surface-card dashboard-card" aria-labelledby="summary-title">
    <SectionHeading level="h3" id="summary-title" title="詳細計算サマリー">
      <template #icon><ListEnd :size="17" /></template>
    </SectionHeading>
    <dl class="summary-list">
      <div v-for="row in rows" :key="row.label" class="summary-row"><dt>{{ row.label }}</dt><dd>{{ row.value }}</dd></div>
    </dl>
    <p v-if="mode === 'value_reallocation'" class="dashboard-note">純効果は時間価値の換算額から投資コストを差し引いた値です。</p>
  </section>
</template>

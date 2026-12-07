<script setup lang="ts">
import { ClipboardCheck } from '@lucide/vue'
import type { DiagnosticSummary, RoiSimulationResult } from '../types/roi'
import { formatChartMonth } from '../utils/chartFormatters'
import { DIAGNOSTIC_NOTICE, DIAGNOSTIC_THRESHOLDS } from '../utils/diagnostic'
import { formatFixed, formatYen } from '../utils/formatters'
import SectionHeading from './ui/SectionHeading.vue'

defineProps<{ diagnostic: DiagnosticSummary; result: RoiSimulationResult | null }>()
</script>

<template>
  <section class="surface-card dashboard-card" aria-labelledby="diagnostic-title">
    <SectionHeading level="h3" id="diagnostic-title" title="総合診断">
      <template #icon><ClipboardCheck :size="17" /></template>
    </SectionHeading>
    <div class="diagnostic-overview" :data-rank="diagnostic.rank">
      <span class="diagnostic-rank" :aria-label="diagnostic.rank === 'unassessed' ? undefined : '評価ランク ' + diagnostic.rank">
        {{ diagnostic.rank === 'unassessed' ? '—' : diagnostic.rank }}
      </span>
      <div>
        <h4>{{ diagnostic.title }}</h4>
        <p>{{ diagnostic.message }}</p>
      </div>
    </div>

    <template v-if="result">
      <dl class="chart-metrics diagnostic-metrics">
        <div><dt>初年度ROI</dt><dd>{{ result.firstYearRoi === null ? '算出不可' : formatFixed(result.firstYearRoi, 1) + '%' }}</dd></div>
        <div><dt>投資回収期間</dt><dd>{{ result.paybackPeriodMonths === null ? '算出不可' : formatChartMonth(result.paybackPeriodMonths) }}</dd></div>
        <div><dt>初年度純効果</dt><dd>{{ formatYen(result.firstYearNetBenefit) }}</dd></div>
      </dl>
      <p v-if="diagnostic.topTask" class="diagnostic-top">
        効果が最大の業務 <b>{{ diagnostic.topTask.name || '名称未入力の業務' }}</b>
      </p>
      <ul v-if="diagnostic.positives.length" class="diagnostic-positive">
        <li v-for="item in diagnostic.positives" :key="item">{{ item }}</li>
      </ul>
      <a v-if="diagnostic.risks.length" href="#risk-title" class="diagnostic-link">主なリスク・注意事項を確認</a>
      <a v-if="diagnostic.suggestions.length" href="#suggestions-title" class="diagnostic-link">改善提案と改善目標を確認</a>
    </template>

    <p class="dashboard-note diagnostic-note">{{ DIAGNOSTIC_NOTICE }}</p>
    <details class="chart-data">
      <summary>評価基準を表示</summary>
      <ul class="diagnostic-rules">
        <li v-for="rule in DIAGNOSTIC_THRESHOLDS" :key="rule.rank">
          {{ rule.rank }}：初年度ROI {{ rule.minimumRoi }}%以上、{{ rule.maximumPayback }}ヶ月以内に回収
        </li>
        <li>C：初年度ROIがマイナス、または回収が24ヶ月超</li>
        <li>D：月間純効果が0以下、または有効な削減工数がない</li>
        <li>評価対象外：入力不正、計算不能、情報不足、またはROIを定義できない費用条件</li>
      </ul>
      <p class="dashboard-note">入力不正・計算不能、D、総コスト0円、S、A、B、Cの順で判定します。</p>
    </details>
  </section>
</template>

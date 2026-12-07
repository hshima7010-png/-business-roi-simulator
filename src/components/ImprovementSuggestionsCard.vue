<script setup lang="ts">
import { Lightbulb } from '@lucide/vue'
import type { DiagnosticSummary, TimeValueMode } from '../types/roi'
import { formatYen } from '../utils/formatters'
import SectionHeading from './ui/SectionHeading.vue'

defineProps<{ diagnostic: DiagnosticSummary; mode: TimeValueMode; showMonthlyGap?: boolean }>()
</script>

<template>
  <section class="surface-card dashboard-card" aria-labelledby="suggestions-title">
    <SectionHeading level="h3" id="suggestions-title" title="改善提案">
      <template #icon><Lightbulb :size="17" /></template>
    </SectionHeading>
    <ol v-if="diagnostic.suggestions.length" class="suggestion-list">
      <li v-for="suggestion in diagnostic.suggestions" :key="suggestion">{{ suggestion }}</li>
    </ol>
    <p v-else class="dashboard-note">入力と試算結果を確認すると、改善提案を表示できます。</p>

    <div v-if="diagnostic.targets" class="improvement-targets">
      <h4>改善目標の目安</h4>
      <p v-if="mode === 'value_reallocation'" class="dashboard-note">効果額は時間価値の換算額です。</p>
      <dl class="summary-list">
        <div class="summary-row">
          <dt>月間損益分岐点</dt>
          <dd>{{ formatYen(diagnostic.targets.monthlyBreakEven) }}/月</dd>
        </div>
        <div v-if="showMonthlyGap" class="summary-row">
          <dt>月間損益分岐点までの差</dt>
          <dd>{{ formatYen(Math.ceil(diagnostic.targets.monthlyBreakEvenGap)) }}/月</dd>
        </div>
        <div class="summary-row">
          <dt>初年度損益分岐・12ヶ月回収に必要な効果額</dt>
          <dd>{{ formatYen(Math.ceil(diagnostic.targets.requiredMonthlyEffect)) }}/月</dd>
        </div>
        <div v-if="diagnostic.targets.additionalMonthlyEffect > 0" class="summary-row">
          <dt>現在から必要な追加効果額</dt>
          <dd>{{ formatYen(Math.ceil(diagnostic.targets.additionalMonthlyEffect)) }}/月</dd>
        </div>
        <div class="summary-row">
          <dt>12ヶ月以内に回収できる初期費用の上限</dt>
          <dd>{{ diagnostic.targets.maximumInitialCost > 0 ? formatYen(Math.floor(diagnostic.targets.maximumInitialCost)) : '正の許容額なし' }}</dd>
        </div>
      </dl>
      <p class="dashboard-note">月間純効果をプラスにするには、月間効果額が損益分岐点を上回る必要があります。</p>
    </div>
  </section>
</template>

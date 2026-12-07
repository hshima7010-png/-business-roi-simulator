<script setup lang="ts">
import { ChartBar } from '@lucide/vue'
import { computed, ref, useId } from 'vue'
import type { TaskBreakdown, TimeValueMode } from '../types/roi'
import { rankTaskBreakdowns, resultLabels } from '../utils/dashboardResults'
import type { AnalysisAxis } from '../utils/dashboardResults'
import { formatHours, formatPercent, formatYen } from '../utils/formatters'
import SectionHeading from './ui/SectionHeading.vue'

const props = defineProps<{ tasks: readonly TaskBreakdown[]; mode: TimeValueMode }>()
const axis = ref<AnalysisAxis>('time')
const id = useId()
const showAll = ref(false)
const previewSize = 6
const ranked = computed(() => rankTaskBreakdowns(props.tasks, axis.value))
const visibleTasks = computed(() => showAll.value ? ranked.value : ranked.value.slice(0, previewSize))
const labels = computed(() => resultLabels(props.mode))
</script>

<template>
  <section class="surface-card dashboard-card" aria-labelledby="breakdown-title">
    <SectionHeading level="h3" id="breakdown-title" title="業務別改善効果">
      <template #icon><ChartBar :size="17" /></template>
    </SectionHeading>
    <template v-if="ranked.length">
      <fieldset class="analysis-switch">
        <legend class="sr-only">分析軸</legend>
        <label v-for="option in ([['time', '削減時間'], ['amount', '金額換算効果']] as const)" :key="option[0]">
          <input v-model="axis" type="radio" :name="id" :value="option[0]" /><span>{{ option[1] }}</span>
        </label>
      </fieldset>
      <p class="dashboard-note">{{ axis === 'time' ? '年間削減時間' : labels.annual }}に占める業務ごとの割合</p>
      <ul :id="id + '-list'" class="breakdown-list">
        <li v-for="task in visibleTasks" :key="task.id">
          <div class="breakdown-heading">
            <h4>{{ task.name || '名称未入力の業務' }}</h4>
            <b>{{ formatPercent(axis === 'time' ? task.timeShareRate : task.amountShareRate, 1) }}</b>
          </div>
          <div class="contribution-track" aria-hidden="true">
            <span :style="{ width: (axis === 'time' ? task.timeShareRate : task.amountShareRate) + '%' }"></span>
          </div>
          <dl class="breakdown-metrics">
            <div><dt>月間削減時間</dt><dd>{{ formatHours(task.monthlySavedHours, 1) }}</dd></div>
            <div><dt>年間削減時間</dt><dd>{{ formatHours(task.annualSavedHours, 1) }}</dd></div>
            <div><dt>{{ labels.annual }}</dt><dd>{{ formatYen(task.annualSavedAmount) }}</dd></div>
            <div><dt>時間寄与率</dt><dd>{{ formatPercent(task.timeShareRate, 1) }}</dd></div>
          </dl>
        </li>
      </ul>
      <button v-if="ranked.length > previewSize" type="button" class="button button-secondary breakdown-more"
        :aria-expanded="showAll" :aria-controls="id + '-list'" @click="showAll = !showAll">
        {{ showAll ? '上位6件に戻す' : '全' + ranked.length + '件を表示' }}
      </button>
      <p class="dashboard-note">表示桁数への丸めにより、寄与率の合計が100%と一致しない場合があります。</p>
    </template>
    <p v-else class="dashboard-note">比較できる業務データがありません。</p>
  </section>
</template>

<script setup lang="ts">
import { CircleCheck, Circle, Coins, Scale, Sparkles } from '@lucide/vue'
import type { TimeValueMode } from '../types/roi'
import SectionHeading from './ui/SectionHeading.vue'

defineProps<{ mode: TimeValueMode }>()
defineEmits<{ select: [mode: TimeValueMode] }>()
const modes = [
  { id: 'cost_reduction', title: 'コスト削減', icon: Coins,
    description: '削減した業務時間を人件費相当額に換算します。実際の人件費や支出の減少を保証するものではありません。' },
  { id: 'value_reallocation', title: '付加価値創出', icon: Sparkles,
    description: '削減時間を営業、顧客対応、企画・分析などに再配分した場合の時間価値です。売上増加や現金収入を保証するものではありません。' },
] as const
</script>

<template>
  <section class="surface-card" aria-labelledby="mode-title">
    <SectionHeading id="mode-title" title="評価モード">
      <template #icon><Scale :size="17" /></template>
    </SectionHeading>
    <div class="mode-grid" role="radiogroup" aria-labelledby="mode-title">
      <label v-for="option in modes" :key="option.id" class="mode-option" :class="{ 'is-selected': mode === option.id }">
        <input type="radio" name="evaluation-mode" :value="option.id" :checked="mode === option.id" @change="$emit('select', option.id)" />
        <span class="mode-title">
          <component :is="option.icon" :size="17" aria-hidden="true" /> {{ option.title }}
          <CircleCheck v-if="mode === option.id" :size="18" class="mode-check" aria-hidden="true" />
          <Circle v-else :size="18" class="mode-check" aria-hidden="true" />
        </span>
        <span class="mode-description">{{ option.description }}</span>
      </label>
    </div>
  </section>
</template>

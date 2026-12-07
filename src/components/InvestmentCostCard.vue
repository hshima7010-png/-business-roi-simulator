<script setup lang="ts">
import { WalletCards } from '@lucide/vue'
import type { ItemizedInvestmentCost, RoiSimulationResult } from '../types/roi'
import { formatYen } from '../utils/formatters'
import NumberField from './ui/NumberField.vue'
import SectionHeading from './ui/SectionHeading.vue'

defineProps<{
  costs: Readonly<ItemizedInvestmentCost>
  totals: Pick<RoiSimulationResult, 'initialCost' | 'monthlyRunningCost' | 'firstYearTotalCost'> | null
}>()
const emit = defineEmits<{ update: [key: keyof ItemizedInvestmentCost, value: number]; validity: [id: string, invalid: boolean] }>()
const groups = [
  { title: '初期費用', total: 'initialCost', unit: '円', fields: [
    { key: 'initialDevelopmentCost', label: '初期開発費用' },
    { key: 'systemImplementationCost', label: 'システム導入費用' },
    { key: 'otherInitialCost', label: 'その他初期費用' },
  ] },
  { title: '月額運用費用', total: 'monthlyRunningCost', unit: '円/月', fields: [
    { key: 'monthlyLicenseCost', label: '月額ライセンス費用' },
    { key: 'monthlyMaintenanceCost', label: '月額保守費用' },
    { key: 'otherMonthlyCost', label: 'その他月額費用' },
  ] },
] as const
</script>

<template>
  <section class="surface-card" aria-labelledby="investment-title">
    <SectionHeading id="investment-title" title="投資費用">
      <template #icon><WalletCards :size="17" /></template>
    </SectionHeading>
    <div class="investment-groups">
      <fieldset v-for="group in groups" :key="group.title" class="cost-group">
        <legend>{{ group.title }}</legend>
        <div class="cost-fields">
          <NumberField v-for="field in group.fields" :key="field.key" :label="field.label"
            :value="costs[field.key]" :unit="group.unit" group-digits
            @commit="emit('update', field.key, $event)" @validity="(id, invalid) => emit('validity', id, invalid)" />
        </div>
        <div class="cost-subtotal">
          <span>{{ group.title }}合計</span>
          <b>{{ formatYen(totals?.[group.total] ?? null) }}</b>
        </div>
      </fieldset>
    </div>
    <div class="cost-total">
      <span>初年度総コスト</span>
      <b>{{ formatYen(totals?.firstYearTotalCost ?? null) }}</b>
    </div>
  </section>
</template>

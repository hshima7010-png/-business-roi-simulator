<script setup lang="ts">
import { ChevronDown, Clock3, Coins, Copy, Trash2 } from '@lucide/vue'
import { computed, reactive } from 'vue'
import { PROCESS_CATEGORIES } from '../types/roi'
import type { ProcessCategory, ProcessTask, TaskBreakdown, TimeValueMode } from '../types/roi'
import { formatHours, formatYen } from '../utils/formatters'
import NumberField from './ui/NumberField.vue'
import RequiredTextField from './ui/RequiredTextField.vue'

const props = defineProps<{
  task: Readonly<ProcessTask>; breakdown?: Readonly<TaskBreakdown>; initiallyOpen: boolean; mode: TimeValueMode
}>()
const emit = defineEmits<{
  edit: [id: string, changes: Partial<Omit<ProcessTask, 'id'>>]
  duplicate: [id: string]
  remove: [id: string]
  validity: [id: string, invalid: boolean]
}>()

const fields = [
  { key: 'monthlyFrequency', label: '月間実施回数', unit: '回/月' },
  { key: 'hoursPerExecution', label: '1回あたりの作業時間', unit: '時間/回' },
  { key: 'reductionRate', label: '削減率', unit: '%', maximum: 100 },
  { key: 'hourlyWage', label: '時間単価', unit: '円/時間', groupDigits: true },
] as const
type NumberKey = typeof fields[number]['key']

const errors = reactive(new Set<string>())
function setValidity(id: string, invalid: boolean) {
  if (invalid) errors.add(id)
  else errors.delete(id)
  emit('validity', id, invalid)
}

const category = computed({
  get: () => props.task.category ?? '',
  set: (value: ProcessCategory | '') => emit('edit', props.task.id, { category: value || undefined }),
})
const notes = computed({
  get: () => props.task.notes ?? '',
  set: notes => emit('edit', props.task.id, { notes }),
})

function displayNumber(field: NumberKey): number {
  return field === 'reductionRate' ? Number((props.task.reductionRate * 100).toPrecision(15)) : props.task[field]
}

function commitNumber(field: NumberKey, value: number) {
  emit('edit', props.task.id, { [field]: field === 'reductionRate' ? value / 100 : value })
}
</script>

<template>
  <details class="task-card" :data-task-id="task.id" :open="initiallyOpen">
    <summary>
      <span class="task-summary-copy">
        <span class="task-name">{{ task.name.trim() || '名称未入力の業務' }}</span>
        <span class="task-category">{{ task.category || 'カテゴリ未設定' }}</span>
        <span class="task-metrics">
          <span><Clock3 :size="13" aria-hidden="true" />月間 {{ formatHours(breakdown?.monthlySavedHours ?? null) }}</span>
          <span><Coins :size="13" aria-hidden="true" />{{ mode === 'value_reallocation' ? '年間創出価値' : '年間削減効果' }} {{ formatYen(breakdown?.annualSavedAmount ?? null) }}</span>
        </span>
        <span v-if="errors.size" class="field-error">入力を確認してください</span>
      </span>
      <ChevronDown class="task-chevron" :size="18" aria-hidden="true" />
    </summary>

    <div class="task-body">
      <div class="field-grid">
        <RequiredTextField label="業務名" :value="task.name" placeholder="例：受注データの確認"
          @commit="emit('edit', task.id, { name: $event })" @validity="setValidity" />
        <label class="form-field">
          <span>業務カテゴリ</span>
          <select v-model="category">
            <option value="">未設定</option>
            <option v-for="option in PROCESS_CATEGORIES" :key="option" :value="option">{{ option }}</option>
          </select>
        </label>
        <NumberField v-for="field in fields" :key="field.key" :label="field.label" :unit="field.unit"
          :value="displayNumber(field.key)" :maximum="'maximum' in field ? field.maximum : undefined"
          :group-digits="'groupDigits' in field && field.groupDigits"
          @commit="commitNumber(field.key, $event)" @validity="setValidity" />
      </div>
      <label class="form-field">
        <span>備考</span>
        <textarea v-model="notes" rows="2" placeholder="例：繁忙期を除く平均値" />
      </label>
      <div class="task-actions">
        <button type="button" class="button button-secondary" :aria-label="task.name + 'を複製'" @click="emit('duplicate', task.id)">
          <Copy :size="16" aria-hidden="true" /> 複製
        </button>
        <button type="button" class="button button-quiet-danger" :aria-label="task.name + 'を削除'" @click="emit('remove', task.id)">
          <Trash2 :size="16" aria-hidden="true" /> 削除
        </button>
      </div>
    </div>
  </details>
</template>

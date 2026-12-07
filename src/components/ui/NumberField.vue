<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue'
import { validateNumberInput } from '../../utils/inputValidation'

const props = defineProps<{ label: string; value: number; unit: string; maximum?: number; groupDigits?: boolean }>()
const emit = defineEmits<{ commit: [value: number]; validity: [id: string, invalid: boolean] }>()
const id = useId()
const draft = ref(String(props.value))
const focused = ref(false)
const error = ref('')
const display = computed(() => {
  if (focused.value || error.value || !props.groupDigits) return draft.value
  if (props.value !== 0 && (Math.abs(props.value) < 1e-20 || Math.abs(props.value) > Number.MAX_SAFE_INTEGER)) return draft.value
  return props.value.toLocaleString('ja-JP', { maximumFractionDigits: 20 })
})

watch(() => props.value, value => {
  if (!focused.value && !error.value) draft.value = String(value)
})

function onInput(event: Event) {
  if ((event as InputEvent).isComposing) return
  draft.value = (event.target as HTMLInputElement).value
  const checked = validateNumberInput(draft.value, props.maximum)
  error.value = checked.error
  emit('validity', id, Boolean(checked.error))
  if ('value' in checked) emit('commit', checked.value)
}

function onBlur() {
  focused.value = false
  if (!error.value) draft.value = String(props.value)
}

onBeforeUnmount(() => { if (error.value) emit('validity', id, false) })
</script>

<template>
  <div class="form-field">
    <label :for="id">{{ label }}</label>
    <div class="number-control">
      <input
        :id="id" type="text" inputmode="decimal" required autocomplete="off"
        :value="display" :aria-invalid="error ? true : undefined"
        :aria-describedby="error ? id + '-unit ' + id + '-error' : id + '-unit'"
        @focus="focused = true" @input="onInput" @compositionend="onInput" @blur="onBlur"
      />
      <span :id="id + '-unit'" class="input-unit">{{ unit }}</span>
    </div>
    <p v-if="error" :id="id + '-error'" class="field-error" aria-live="polite">{{ error }}</p>
  </div>
</template>

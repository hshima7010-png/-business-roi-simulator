<script setup lang="ts">
import { onBeforeUnmount, ref, useId, watch } from 'vue'

const props = defineProps<{ label: string; value: string; placeholder: string }>()
const emit = defineEmits<{ commit: [value: string]; validity: [id: string, invalid: boolean] }>()
const id = useId()
const draft = ref(props.value)
const invalid = ref(!props.value.trim())

watch(invalid, value => emit('validity', id, value), { immediate: true })
watch(() => props.value, value => {
  draft.value = value
  invalid.value = !value.trim()
})

function onInput(event: Event) {
  if ((event as InputEvent).isComposing) return
  draft.value = (event.target as HTMLInputElement).value
  invalid.value = !draft.value.trim()
  if (!invalid.value) emit('commit', draft.value)
}

onBeforeUnmount(() => { if (invalid.value) emit('validity', id, false) })
</script>

<template>
  <div class="form-field">
    <label :for="id">{{ label }} <span class="required-label">必須</span></label>
    <input
      :id="id" :value="draft" :placeholder="placeholder" required
      :aria-invalid="invalid ? true : undefined" :aria-describedby="invalid ? id + '-error' : undefined"
      @input="onInput" @compositionend="onInput"
    />
    <p v-if="invalid" :id="id + '-error'" class="field-error" aria-live="polite">{{ label }}を入力してください。</p>
  </div>
</template>

<script setup lang="ts">
import { nextTick, useId, useTemplateRef, watch } from 'vue'

const props = defineProps<{
  action: { title: string; message: string; label: string; destructive?: boolean } | null
}>()
const emit = defineEmits<{ confirm: []; cancel: [] }>()
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const cancelButton = useTemplateRef<HTMLButtonElement>('cancelButton')
const id = useId()
let trigger: HTMLElement | undefined

watch(() => props.action, async action => {
  if (action) {
    const active = document.activeElement
    trigger = active instanceof HTMLElement ? active : undefined
    await nextTick()
    dialog.value?.showModal()
    cancelButton.value?.focus()
  } else {
    dialog.value?.close()
    trigger?.focus()
    trigger = undefined
  }
})
</script>

<template>
  <dialog ref="dialog" class="confirm-dialog" :aria-labelledby="id" :aria-describedby="id + '-message'" @cancel.prevent="emit('cancel')">
    <template v-if="action">
      <h2 :id="id">{{ action.title }}</h2>
      <p :id="id + '-message'">{{ action.message }}</p>
      <div class="dialog-actions">
        <button ref="cancelButton" type="button" class="button button-secondary" @click="emit('cancel')">キャンセル</button>
        <button type="button" class="button" :class="action.destructive ? 'button-danger' : 'button-primary'" @click="emit('confirm')">
          {{ action.label }}
        </button>
      </div>
    </template>
  </dialog>
</template>

<script setup lang="ts">
import { ListChecks, Plus } from '@lucide/vue'
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import type { ProcessTask, TaskBreakdown, TimeValueMode } from '../types/roi'
import TaskRowCard from './TaskRowCard.vue'
import ConfirmDialog from './ui/ConfirmDialog.vue'
import EmptyState from './ui/EmptyState.vue'
import SectionHeading from './ui/SectionHeading.vue'

const props = defineProps<{ tasks: readonly Readonly<ProcessTask>[]; breakdowns: readonly Readonly<TaskBreakdown>[]; mode: TimeValueMode }>()
const emit = defineEmits<{
  add: []
  edit: [id: string, changes: Partial<Omit<ProcessTask, 'id'>>]
  duplicate: [id: string]
  remove: [id: string]
  validity: [id: string, invalid: boolean]
}>()
const list = useTemplateRef<HTMLElement>('list')
const addButton = useTemplateRef<HTMLButtonElement>('addButton')
const byId = computed(() => new Map(props.breakdowns.map(task => [task.id, task])))

async function insertTask(action: () => void) {
  const ids = new Set(props.tasks.map(task => task.id))
  action()
  await nextTick()
  const added = Array.from(list.value?.querySelectorAll<HTMLDetailsElement>('details[data-task-id]') ?? [])
    .find(row => row.dataset.taskId && !ids.has(row.dataset.taskId))
  if (added) {
    added.open = true
    added.querySelector('input')?.focus()
  }
}

const pendingRemoval = ref<string | null>(null)
const removalAction = computed(() => {
  const task = props.tasks.find(item => item.id === pendingRemoval.value)
  if (!task) return null
  return {
    title: '業務を削除しますか？',
    message: '「' + (task.name.trim() || '名称未入力の業務') + '」を試算対象から削除します。',
    label: '削除する',
    destructive: true,
  }
})

async function confirmRemoval() {
  const id = pendingRemoval.value
  if (id === null) return
  pendingRemoval.value = null
  const index = props.tasks.findIndex(task => task.id === id)
  emit('remove', id)
  await nextTick()
  const summaries = list.value?.querySelectorAll<HTMLElement>('details > summary')
  const target = summaries?.[index] ?? summaries?.[index - 1] ?? addButton.value
  target?.focus()
}
</script>

<template>
  <section class="surface-card" aria-labelledby="tasks-title">
    <SectionHeading id="tasks-title" title="改善対象業務">
      <template #icon><ListChecks :size="17" /></template>
      <template #meta><span class="count-chip">{{ tasks.length }} 件</span></template>
      <button ref="addButton" type="button" class="button button-primary" @click="insertTask(() => emit('add'))">
        <Plus :size="17" aria-hidden="true" /> 業務を追加
      </button>
    </SectionHeading>
    <div ref="list" class="task-list">
      <TaskRowCard v-for="(task, index) in tasks" :key="task.id"
        :task="task" :mode="mode" :breakdown="byId.get(task.id)" :initially-open="index === 0"
        @edit="(id, changes) => emit('edit', id, changes)"
        @duplicate="id => insertTask(() => emit('duplicate', id))"
        @remove="pendingRemoval = $event" @validity="(id, invalid) => emit('validity', id, invalid)" />
      <EmptyState v-if="!tasks.length" @add="insertTask(() => emit('add'))" />
    </div>
    <ConfirmDialog :action="removalAction" @confirm="confirmRemoval" @cancel="pendingRemoval = null" />
  </section>
</template>

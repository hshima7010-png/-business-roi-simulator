<script setup lang="ts">
import { FolderOpen } from '@lucide/vue'
import { computed } from 'vue'
import { IMPROVEMENT_TYPES } from '../types/roi'
import type { ImprovementType, ProjectInfo } from '../types/roi'
import RequiredTextField from './ui/RequiredTextField.vue'
import SectionHeading from './ui/SectionHeading.vue'

const props = defineProps<{ project: Readonly<ProjectInfo> }>()
const emit = defineEmits<{
  update: [changes: Partial<ProjectInfo>]
  validity: [id: string, invalid: boolean]
}>()
const description = computed({
  get: () => props.project.description,
  set: description => emit('update', { description }),
})
const department = computed({
  get: () => props.project.department,
  set: department => emit('update', { department }),
})
const improvementType = computed({
  get: () => props.project.improvementType,
  set: (improvementType: ImprovementType) => emit('update', { improvementType }),
})
</script>

<template>
  <section class="surface-card" aria-labelledby="project-title">
    <SectionHeading id="project-title" title="プロジェクト設定">
      <template #icon><FolderOpen :size="17" /></template>
    </SectionHeading>
    <div class="fields">
      <RequiredTextField label="プロジェクト名" :value="project.name" placeholder="例：受注処理の自動化"
        @commit="emit('update', { name: $event })" @validity="(id, invalid) => emit('validity', id, invalid)" />
      <label class="form-field">
        <span>プロジェクト概要</span>
        <textarea v-model="description" rows="2" placeholder="改善したい業務や導入の目的を入力" />
      </label>
      <div class="field-grid">
        <label class="form-field">
          <span>対象部門</span>
          <input v-model="department" placeholder="例：営業企画部" />
        </label>
        <label class="form-field">
          <span>改善施策の種類</span>
          <select v-model="improvementType">
            <option v-for="type in IMPROVEMENT_TYPES" :key="type" :value="type">{{ type }}</option>
          </select>
        </label>
      </div>
    </div>
  </section>
</template>

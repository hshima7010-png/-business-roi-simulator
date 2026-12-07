<script setup lang="ts">
import { ShieldAlert } from '@lucide/vue'
import type { ProjectInfo } from '../types/roi'
import SectionHeading from './ui/SectionHeading.vue'

defineProps<{ project: Readonly<ProjectInfo>; risks: readonly string[] }>()
</script>

<template>
  <section class="surface-card dashboard-card" aria-labelledby="risk-title">
    <SectionHeading level="h3" id="risk-title" title="試算条件・注意事項">
      <template #icon><ShieldAlert :size="17" /></template>
    </SectionHeading>
    <p class="project-name">{{ project.name || '未設定' }}</p>
    <p v-if="project.department" class="dashboard-note">対象部門 {{ project.department }}</p>
    <ul class="risk-list">
      <li v-for="risk in risks" :key="risk">{{ risk }}</li>
    </ul>
    <p class="dashboard-note">初期費用は0ヶ月目に計上しています。</p>
  </section>
</template>

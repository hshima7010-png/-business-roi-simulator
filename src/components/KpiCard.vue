<script setup lang="ts">
import { CircleAlert, CircleMinus, TrendingDown, TrendingUp } from '@lucide/vue'

defineProps<{
  label: string
  value: string
  detail: string
  tone?: 'positive' | 'negative' | 'warning' | 'neutral'
  status?: string
}>()
</script>

<template>
  <article class="kpi-card" :data-tone="tone">
    <div class="kpi-label"><span class="kpi-icon" aria-hidden="true"><slot name="icon" /></span><span>{{ label }}</span></div>
    <strong>{{ value }}</strong>
    <span v-if="status" class="kpi-status">
      <TrendingUp v-if="tone === 'positive'" :size="13" aria-hidden="true" />
      <TrendingDown v-else-if="tone === 'negative'" :size="13" aria-hidden="true" />
      <CircleAlert v-else-if="tone === 'warning'" :size="13" aria-hidden="true" />
      <CircleMinus v-else :size="13" aria-hidden="true" />
      {{ status }}
    </span>
    <small>{{ detail }}</small>
  </article>
</template>

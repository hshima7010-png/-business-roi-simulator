<script setup lang="ts">
defineProps<{ title: string; id?: string; level?: 'h2' | 'h3' }>()
</script>

<template>
  <div class="section-heading">
    <div class="section-heading-title">
      <span class="section-icon" aria-hidden="true"><slot name="icon" /></span>
      <component :is="level ?? 'h2'" :id="id" class="section-title">{{ title }}</component>
      <slot name="meta" />
    </div>
    <slot />
  </div>
</template>

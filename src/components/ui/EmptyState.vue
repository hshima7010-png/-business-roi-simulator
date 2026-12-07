<script setup lang="ts">
import { ListPlus } from '@lucide/vue'

defineEmits<{ add: [] }>()
</script>

<template>
  <div class="empty-state">
    <ListPlus :size="23" aria-hidden="true" />
    <p>改善対象業務が登録されていません。</p>
    <button type="button" class="button button-secondary" @click="$emit('add')">最初の業務を追加</button>
  </div>
</template>

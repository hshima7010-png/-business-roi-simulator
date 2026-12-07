<script setup lang="ts">
import { computed } from 'vue'
import { Activity, CircleAlert, Cloud, CloudCheck, CloudUpload, RotateCcw } from '@lucide/vue'
import type { StorageStatus } from '../composables/useRoiSimulator'

const props = defineProps<{ status: StorageStatus; hasInvalidFields: boolean }>()
defineEmits<{ reset: [] }>()

const messages: Record<StorageStatus, { label: string; detail?: string; tone?: 'success' | 'warning' }> = {
  missing: { label: '自動保存オン' },
  loaded: { label: '復元済み', tone: 'success' },
  pending: { label: '保存中' },
  saved: { label: '保存済み', tone: 'success' },
  reset: { label: '初期状態に戻しました' },
  invalid: { label: '自動保存を停止中', detail: '保存データの形式が不正です。元のデータを保持しています。', tone: 'warning' },
  unsupported: { label: '自動保存を停止中', detail: '未対応の保存データがあります。元のデータを保持しています。', tone: 'warning' },
  unavailable: { label: '保存できませんでした', detail: 'このブラウザの保存領域にアクセスできません。', tone: 'warning' },
  quota: { label: '保存できませんでした', detail: 'このブラウザの保存容量を超えました。', tone: 'warning' },
}
const statusMessage = computed(() => messages[props.status])
const statusDetail = computed(() => [
  statusMessage.value.detail,
  props.hasInvalidFields ? 'エラーのある変更は保存されません。' : undefined,
].filter(Boolean).join(' '))
</script>

<template>
  <header class="app-header">
    <div class="app-header-inner">
      <div class="app-brand">
        <span class="app-mark" aria-hidden="true"><Activity :size="26" :stroke-width="2.2" /></span>
        <div class="min-w-0">
          <h1>Business ROI Simulator</h1>
          <p>業務改善・DX投資対効果シミュレーター</p>
        </div>
      </div>
      <div class="header-controls">
        <span class="status-chip" :data-tone="statusMessage.tone" role="status">
          <CircleAlert v-if="statusMessage.tone === 'warning'" :size="15" aria-hidden="true" />
          <CloudUpload v-else-if="status === 'pending'" :size="15" aria-hidden="true" />
          <CloudCheck v-else-if="statusMessage.tone === 'success'" :size="15" aria-hidden="true" />
          <Cloud v-else :size="15" aria-hidden="true" />
          {{ statusMessage.label }}
        </span>
        <button class="button button-secondary" type="button" @click="$emit('reset')">
          <RotateCcw :size="16" aria-hidden="true" /> リセット
        </button>
      </div>
      <p v-if="statusDetail" class="header-status-detail" role="status">{{ statusDetail }}</p>
    </div>
  </header>
</template>

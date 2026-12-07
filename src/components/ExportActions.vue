<script setup lang="ts">
import { ClipboardCopy, Download } from '@lucide/vue'
import { computed, nextTick, ref, useId, useTemplateRef, watch } from 'vue'
import type { ProcessTask, ProjectInfo, RoiSimulationResult, TimeValueMode } from '../types/roi'
import { buildTaskCsv, downloadTaskCsv, taskCsvFilename } from '../utils/csvExport'
import { buildResultReport, exportBlockedReason } from '../utils/reportFormatter'

const props = defineProps<{
  project: Readonly<ProjectInfo>
  mode: TimeValueMode
  tasks: readonly Readonly<ProcessTask>[]
  result: RoiSimulationResult | null
  provisional: boolean
}>()
const blocked = computed(() => exportBlockedReason(props.result, props.provisional))
const status = ref('')
const manual = ref('')
const textarea = useTemplateRef<HTMLTextAreaElement>('textarea')
const id = useId()
let copyVersion = 0

watch([() => props.result, blocked], () => {
  copyVersion++
  status.value = ''
  manual.value = ''
})

async function copyReport() {
  if (blocked.value || !props.result) return
  const version = ++copyVersion
  const text = buildResultReport(props.project, props.mode, props.result)
  manual.value = ''
  try {
    await navigator.clipboard.writeText(text)
    if (version === copyVersion) status.value = '結果をクリップボードにコピーしました。'
  } catch {
    if (version !== copyVersion) return
    status.value = '自動コピーできませんでした。表示したテキストを手動でコピーしてください。'
    manual.value = text
    await nextTick()
    textarea.value?.focus()
    textarea.value?.select()
  }
}

function exportCsv() {
  if (blocked.value || !props.result) return
  copyVersion++
  manual.value = ''
  try {
    downloadTaskCsv(buildTaskCsv(props.tasks, props.result, props.mode), taskCsvFilename())
    status.value = 'CSVのダウンロードを開始しました。'
  } catch {
    status.value = 'CSVを出力できませんでした。'
  }
}
</script>

<template>
  <section class="surface-card dashboard-card export-card" aria-labelledby="export-title">
    <h3 id="export-title" class="assumptions-title">結果の出力</h3>
    <div class="export-buttons">
      <button type="button" class="button button-primary" :disabled="Boolean(blocked)" :aria-describedby="blocked ? id : undefined" @click="copyReport">
        <ClipboardCopy :size="16" aria-hidden="true" /> 結果をコピー
      </button>
      <button type="button" class="button button-secondary" :disabled="Boolean(blocked)" :aria-describedby="blocked ? id : undefined" @click="exportCsv">
        <Download :size="16" aria-hidden="true" /> 業務別CSVを出力
      </button>
    </div>
    <p v-if="blocked" :id="id" class="dashboard-note export-feedback" role="status">{{ blocked }}</p>
    <p v-if="status" class="dashboard-note export-feedback" role="status">{{ status }}</p>
    <label v-if="manual && !blocked" class="form-field export-feedback">
      <span>コピー用のレポート</span>
      <textarea ref="textarea" :value="manual" readonly rows="6" />
    </label>
  </section>
</template>

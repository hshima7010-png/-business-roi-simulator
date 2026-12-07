<script setup lang="ts">
import { ArrowDown, ArrowUp, BookOpen, ChevronDown } from '@lucide/vue'
import { computed, reactive, ref, shallowRef } from 'vue'
import AppHeader from '../components/AppHeader.vue'
import EvaluationModeSelector from '../components/EvaluationModeSelector.vue'
import InvestmentCostCard from '../components/InvestmentCostCard.vue'
import PresetSelector from '../components/PresetSelector.vue'
import ProjectSettingsCard from '../components/ProjectSettingsCard.vue'
import TaskListCard from '../components/TaskListCard.vue'
import ConfirmDialog from '../components/ui/ConfirmDialog.vue'
import { useRoiSimulator } from '../composables/useRoiSimulator'
import type { SimulatorPreset } from '../constants/presets'
import ResultDashboard from '../components/ResultDashboard.vue'

const {
  state, simulation, storageStatus, addTask, editTask, removeTask, duplicateTask,
  updateProjectInfo, setMode, updateInvestmentCost, loadPreset, reset,
} = useRoiSimulator()

const invalidFields = reactive(new Set<string>())
const formRevision = ref(0)
const result = computed(() => simulation.value.result)

function setValidity(id: string, invalid: boolean) {
  if (invalid) invalidFields.add(id)
  else invalidFields.delete(id)
}

const confirmation = shallowRef<{
  title: string; message: string; label: string; destructive?: boolean; run: () => void
} | null>(null)

function askToLoad(preset: SimulatorPreset) {
  confirmation.value = {
    title: 'プリセットを読み込みますか？',
    message: `現在の入力を「${preset.name}」の試算条件で置き換えます。`,
    label: '読み込む',
    run: () => { loadPreset(preset, () => true) },
  }
}

function askToReset() {
  confirmation.value = {
    title: '入力内容をリセットしますか？',
    message: 'このブラウザに保存した入力を削除し、初期状態に戻します。',
    label: 'リセットする',
    destructive: true,
    run: reset,
  }
}

function confirmAction() {
  const action = confirmation.value
  if (!action) return
  action.run()
  invalidFields.clear()
  formRevision.value++
  confirmation.value = null
}
</script>

<template>
  <a href="#input-area" class="skip-link">入力エリアへ移動</a>
  <AppHeader :status="storageStatus" :has-invalid-fields="invalidFields.size > 0" @reset="askToReset" />
  <main class="app-main">
    <div class="workspace-tools">
      <details class="usage-guide">
        <summary><BookOpen :size="17" aria-hidden="true" /> 利用ガイド <ChevronDown :size="16" aria-hidden="true" /></summary>
        <ol>
          <li>プリセットを選ぶか、プロジェクト情報を入力します。</li>
          <li>コスト削減または付加価値創出を選びます。</li>
          <li>業務ごとの実施回数、作業時間、削減率、時間単価を入力します。</li>
          <li>初期費用と月額運用費用を入力します。</li>
          <li>投資効果、回収期間、診断結果を確認します。</li>
          <li>必要に応じて結果をコピーするか、業務別CSVを出力します。</li>
        </ol>
      </details>
      <nav class="section-jumps" aria-label="画面内ナビゲーション">
        <a href="#input-area" class="button button-secondary">試算条件</a>
        <a href="#result-area" class="button button-secondary"><ArrowDown :size="16" aria-hidden="true" /> 分析結果</a>
      </nav>
    </div>
    <div class="workspace-layout">
      <section id="input-area" class="input-stack" aria-label="シミュレーション条件" tabindex="-1">
        <PresetSelector @load="askToLoad" />
        <ProjectSettingsCard :key="'project-' + formRevision" :project="state.projectInfo" @update="updateProjectInfo" @validity="setValidity" />
        <EvaluationModeSelector :mode="state.mode" @select="setMode" />
        <TaskListCard :key="'tasks-' + formRevision" :tasks="state.tasks" :mode="state.mode" :breakdowns="result?.taskBreakdowns ?? []"
          @add="addTask" @edit="editTask" @duplicate="duplicateTask" @remove="removeTask" @validity="setValidity" />
        <InvestmentCostCard :key="'cost-' + formRevision" :costs="state.investmentCost" :totals="result"
          @update="updateInvestmentCost" @validity="setValidity" />
        <a class="button button-secondary mobile-jump" href="#result-area"><ArrowDown :size="16" aria-hidden="true" /> 分析結果へ</a>
      </section>

      <ResultDashboard :result="result" :mode="state.mode" :project="state.projectInfo" :tasks="state.tasks"
        :error="simulation.error" :provisional="invalidFields.size > 0" />
    </div>
    <a class="button button-secondary mobile-jump mobile-return" href="#input-area"><ArrowUp :size="16" aria-hidden="true" /> 試算条件に戻る</a>
  </main>
  <ConfirmDialog :action="confirmation" @confirm="confirmAction" @cancel="confirmation = null" />
</template>

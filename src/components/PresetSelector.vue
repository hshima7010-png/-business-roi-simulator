<script setup lang="ts">
import { ArrowUpRight, Layers, ClipboardList, ShoppingCart } from '@lucide/vue'
import { PRESET_NOTICE, ROI_PRESETS } from '../constants/presets'
import type { SimulatorPreset } from '../constants/presets'
import SectionHeading from './ui/SectionHeading.vue'

defineEmits<{ load: [preset: SimulatorPreset] }>()
</script>

<template>
  <section class="surface-card" aria-labelledby="preset-title">
    <SectionHeading id="preset-title" title="プリセット">
      <template #icon><Layers :size="17" /></template>
    </SectionHeading>
    <div class="preset-grid">
      <button
        v-for="preset in ROI_PRESETS" :key="preset.id"
        class="preset-option" type="button" @click="$emit('load', preset)"
      >
        <span class="preset-top">
          <span class="preset-icon" :class="{ 'preset-icon-teal': preset.mode === 'value_reallocation' }">
            <ShoppingCart v-if="preset.mode === 'cost_reduction'" :size="19" aria-hidden="true" />
            <ClipboardList v-else :size="19" aria-hidden="true" />
          </span>
          <ArrowUpRight :size="17" class="preset-arrow" aria-hidden="true" />
        </span>
        <span class="preset-name">{{ preset.name }}</span>
        <span class="preset-description">{{ preset.project.description }}</span>
        <span class="preset-meta">
          <span>{{ preset.mode === 'cost_reduction' ? 'コスト削減' : '付加価値創出' }}</span>
          <span>{{ preset.tasks.length }} 業務</span>
        </span>
      </button>
    </div>
    <p class="muted-note">{{ PRESET_NOTICE }}</p>
  </section>
</template>

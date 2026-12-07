import { expect, test } from 'vitest'
import { ROI_PRESETS, PRESET_NOTICE } from '../src/constants/presets'
import { calculateRoi } from '../src/utils/roiCalculator'

test.each([
  [ROI_PRESETS[0], 'cost_reduction', 'EC受注業務の自動化', 'EC運営部門', '業務自動化', 450_000, 20_000, 98.1, 200_700],
  [ROI_PRESETS[1], 'value_reallocation', '現場管理業務のデジタル化', '現場管理部門', 'システム開発', 250_000, 10_000, 54.1, 101_580],
] as const)('provides the requested sample data for %j', (preset, mode, name, department, improvementType, initialCost, monthlyRunningCost, hours, amount) => {
  expect(preset).toMatchObject({ mode, project: { name, department, improvementType }, description: PRESET_NOTICE })
  expect(preset.tasks).toHaveLength(4)
  const result = calculateRoi(preset)
  expect(result).toMatchObject({ initialCost, monthlyRunningCost })
  expect(result.monthlySavedHours).toBeCloseTo(hours, 8)
  expect(result.monthlySavedAmount).toBeCloseTo(amount, 8)
})

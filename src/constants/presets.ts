import type { ItemizedInvestmentCost, ProcessTask, ProjectInfo, RoiPreset } from '../types/roi'

export const PRESET_NOTICE = 'プリセットは架空の試算条件です。実際の企業の導入実績ではありません。'

export type SimulatorPreset = Readonly<RoiPreset> & {
  project: Readonly<ProjectInfo>
  tasks: readonly Readonly<ProcessTask>[]
  costs: Readonly<ItemizedInvestmentCost>
}

export const EC_AUTOMATION_PRESET: SimulatorPreset = {
  id: 'ec-automation',
  name: 'EC受注・CSV転記の自動化',
  description: PRESET_NOTICE,
  mode: 'cost_reduction',
  project: {
    name: 'EC受注業務の自動化', department: 'EC運営部門',
    improvementType: '業務自動化', description: '受注データの確認から転記、売上レポート作成までの業務を自動化する試算です。',
  },
  tasks: [
    { id: 'ec-1', name: 'EC受注データの確認', category: '事務作業', monthlyFrequency: 22, hoursPerExecution: 1, reductionRate: 0.8, hourlyWage: 2000 },
    { id: 'ec-2', name: 'CSVデータの加工', category: 'データ入力', monthlyFrequency: 22, hoursPerExecution: 1.5, reductionRate: 0.9, hourlyWage: 2000 },
    { id: 'ec-3', name: '基幹システムへの転記', category: 'データ入力', monthlyFrequency: 22, hoursPerExecution: 2, reductionRate: 0.95, hourlyWage: 2000 },
    { id: 'ec-4', name: '売上レポートの作成', category: '集計・分析', monthlyFrequency: 4, hoursPerExecution: 3, reductionRate: 0.75, hourlyWage: 2500 },
  ],
  costs: {
    initialDevelopmentCost: 300_000, systemImplementationCost: 100_000, otherInitialCost: 50_000,
    monthlyLicenseCost: 10_000, monthlyMaintenanceCost: 10_000, otherMonthlyCost: 0,
  },
}

export const FIELD_DIGITALIZATION_PRESET: SimulatorPreset = {
  id: 'field-digitalization',
  name: '現場記録・月次集計のデジタル化',
  description: PRESET_NOTICE,
  mode: 'value_reallocation',
  project: {
    name: '現場管理業務のデジタル化', department: '現場管理部門',
    improvementType: 'システム開発', description: '現場記録と月次報告をデジタル化し、創出した時間を現場管理などに再配分する試算です。',
  },
  tasks: [
    { id: 'field-1', name: '現場情報の確認', category: '現場作業', monthlyFrequency: 26, hoursPerExecution: 2, reductionRate: 0.5, hourlyWage: 1800 },
    { id: 'field-2', name: '作業記録の入力', category: 'データ入力', monthlyFrequency: 26, hoursPerExecution: 1, reductionRate: 0.6, hourlyWage: 1800 },
    { id: 'field-3', name: 'スタッフ間の情報共有', category: '管理業務', monthlyFrequency: 26, hoursPerExecution: 0.5, reductionRate: 0.5, hourlyWage: 1800 },
    { id: 'field-4', name: '月次報告書の作成', category: '集計・分析', monthlyFrequency: 1, hoursPerExecution: 8, reductionRate: 0.75, hourlyWage: 2500 },
  ],
  costs: {
    initialDevelopmentCost: 200_000, systemImplementationCost: 50_000, otherInitialCost: 0,
    monthlyLicenseCost: 5000, monthlyMaintenanceCost: 5000, otherMonthlyCost: 0,
  },
}

export const ROI_PRESETS = [EC_AUTOMATION_PRESET, FIELD_DIGITALIZATION_PRESET] as const

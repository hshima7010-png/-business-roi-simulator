import type { RoiPreset } from '../types/roi'

export type * from '../types/roi'
export { calculateRoi } from './roiCalculator'

// 既存の利用元向けの旧サンプル。画面のプリセットは constants/presets.ts を使用する。
/** プリセット1：EC受注・CSV転記の自動化 */
export const EC_AUTOMATION_PRESET: RoiPreset = {
  id: "ec-automation",
  name: "EC受注・CSV転記の自動化",
  description:
    "受注情報の確認、CSV転記、売上データ集計などの定型作業を自動化するケースです。",
  mode: "cost_reduction",
  tasks: [
    {
      id: "ec-task-001",
      name: "受注情報の確認・入力",
      category: "データ入力",
      monthlyFrequency: 600,
      hoursPerExecution: 0.025,
      reductionRate: 0.85,
      hourlyWage: 1800,
    },
    {
      id: "ec-task-002",
      name: "CSVデータの転記・整理",
      category: "事務作業",
      monthlyFrequency: 20,
      hoursPerExecution: 1.5,
      reductionRate: 0.9,
      hourlyWage: 1800,
    },
    {
      id: "ec-task-003",
      name: "売上データの集計",
      category: "集計・分析",
      monthlyFrequency: 4,
      hoursPerExecution: 2,
      reductionRate: 0.75,
      hourlyWage: 2200,
    },
  ],
  costs: {
    initialCost: 300000,
    monthlyRunningCost: 30000,
  },
};

/** プリセット2：現場記録・月次集計のデジタル化 */
export const FIELD_DIGITALIZATION_PRESET: RoiPreset = {
  id: "field-digitalization",
  name: "現場記録・月次集計のデジタル化",
  description:
    "現場記録や情報確認、月次集計をデジタル化し、創出時間を管理・分析業務へ再配分するケースです。",
  mode: "value_reallocation",
  tasks: [
    {
      id: "field-task-001",
      name: "現場作業記録の入力",
      category: "現場作業",
      monthlyFrequency: 30,
      hoursPerExecution: 1.5,
      reductionRate: 0.7,
      hourlyWage: 1800,
    },
    {
      id: "field-task-002",
      name: "作業実績・進捗の確認",
      category: "管理業務",
      monthlyFrequency: 30,
      hoursPerExecution: 0.8,
      reductionRate: 0.6,
      hourlyWage: 2000,
    },
    {
      id: "field-task-003",
      name: "月次データ集計・分析",
      category: "集計・分析",
      monthlyFrequency: 4,
      hoursPerExecution: 3,
      reductionRate: 0.8,
      hourlyWage: 2200,
    },
  ],
  costs: {
    initialCost: 200000,
    monthlyRunningCost: 15000,
  },
};

/** 画面のプリセット選択に使用する一覧 */
export const ROI_PRESETS: RoiPreset[] = [
  EC_AUTOMATION_PRESET,
  FIELD_DIGITALIZATION_PRESET,
];

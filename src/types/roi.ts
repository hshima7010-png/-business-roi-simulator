/** 削減時間の評価方法 */
export const TIME_VALUE_MODES = ['cost_reduction', 'value_reallocation'] as const
export type TimeValueMode = typeof TIME_VALUE_MODES[number]

/** 業務カテゴリ */
export const PROCESS_CATEGORIES = [
  '事務作業', 'データ入力', '集計・分析', '営業', '顧客対応', '現場作業', '管理業務', 'その他',
] as const
export type ProcessCategory = typeof PROCESS_CATEGORIES[number]

export const IMPROVEMENT_TYPES = [
  '業務自動化', 'AI活用', 'RPA導入', 'システム開発', 'ペーパーレス化', 'データ分析', 'その他',
] as const
export type ImprovementType = typeof IMPROVEMENT_TYPES[number]

export interface ProjectInfo {
  name: string
  description: string
  department: string
  improvementType: ImprovementType
}

/** 改善対象となる業務 */
export interface ProcessTask {
  id: string
  name: string
  category?: ProcessCategory
  notes?: string
  /** 月間実施回数 */
  monthlyFrequency: number
  /** 1回あたりの所要時間（時間） */
  hoursPerExecution: number
  /** 削減率（0〜1） */
  reductionRate: number
  /** 時給（円） */
  hourlyWage: number
}

/** 導入・運用コスト */
export interface ItemizedInvestmentCost {
  initialDevelopmentCost: number
  systemImplementationCost: number
  otherInitialCost: number
  monthlyLicenseCost: number
  monthlyMaintenanceCost: number
  otherMonthlyCost: number
}

export type InvestmentCost = ItemizedInvestmentCost | { initialCost: number; monthlyRunningCost: number }

export interface RoiSimulatorState {
  projectInfo: ProjectInfo
  mode: TimeValueMode
  tasks: ProcessTask[]
  investmentCost: ItemizedInvestmentCost
}

/** シミュレーション入力 */
export interface RoiSimulationInput {
  mode: TimeValueMode
  project?: ProjectInfo
  tasks: readonly ProcessTask[]
  costs: InvestmentCost
}

/** 業務別の削減効果 */
export interface TaskBreakdown {
  id: string
  name: string
  category?: ProcessCategory
  monthlySavedHours: number
  annualSavedHours: number
  monthlySavedAmount: number
  annualSavedAmount: number
  /** 全体の月間削減時間に対する寄与率（%） */
  timeShareRate: number
  /** 全体の年間削減効果額に対する寄与率（%） */
  amountShareRate: number
}

/** 24か月の累積損益推移 */
export interface MonthlyProjection {
  month: number
  cumulativeCost: number
  cumulativeBenefit: number
  cumulativeNetBenefit: number
}

/** 自動診断結果 */
export type DiagnosticRank = 'S' | 'A' | 'B' | 'C' | 'D' | 'unassessed'

export interface ImprovementTargets {
  monthlyBreakEven: number
  monthlyBreakEvenGap: number
  requiredMonthlyEffect: number
  additionalMonthlyEffect: number
  maximumInitialCost: number
}

export interface DiagnosticSummary {
  rank: DiagnosticRank
  status:
    | "excellent"
    | "good"
    | "caution"
    | "negative"
    | "unavailable"
  title: string
  message: string
  suggestions: string[]
  positives: string[]
  risks: string[]
  topTask: TaskBreakdown | null
  targets: ImprovementTargets | null
}

/** ROIシミュレーション結果 */
export interface RoiSimulationResult {
  initialCost: number
  monthlyRunningCost: number
  monthlyNetBenefit: number
  monthlySavedHours: number
  annualSavedHours: number
  monthlySavedAmount: number
  annualSavedAmount: number
  firstYearTotalCost: number
  firstYearNetBenefit: number
  /** 総コストが0円の場合は算出不能としてnull */
  firstYearRoi: number | null
  /** 回収できない条件ではnull */
  paybackPeriodMonths: number | null
  taskBreakdowns: TaskBreakdown[]
  monthlyProjections: MonthlyProjection[]
  diagnostic: DiagnosticSummary
}

/** プリセット */
export interface RoiPreset extends RoiSimulationInput {
  id: string
  name: string
  description: string
}

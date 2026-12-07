import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { expect, test } from 'vitest'
import ExportActions from '../src/components/ExportActions.vue'
import { FIELD_DIGITALIZATION_PRESET as preset } from '../src/constants/presets'
import { buildTaskCsv, CSV_HEADERS, taskCsvFilename } from '../src/utils/csvExport'
import { buildResultReport, exportBlockedReason } from '../src/utils/reportFormatter'
import { calculateRoi } from '../src/utils/roiCalculator'

const result = calculateRoi(preset)

test('builds a traceable report with project details, mode, results, diagnosis and risks', () => {
  const report = buildResultReport(preset.project, preset.mode, result)
  for (const content of [
    preset.project.name, preset.project.description, preset.project.department, preset.project.improvementType,
    '付加価値創出（時間価値換算）', '649.2 時間', '年間創出価値：¥1,218,960',
    '初年度総コスト：¥370,000', '初年度純効果：¥848,960', '初年度ROI：229.4%',
    '投資回収期間：2.73 ヶ月', '¥1,947,920', '現場情報の確認', 'S：高い投資効果',
    '主な改善提案', '試算上の注意事項',
  ]) expect(report).toContain(content)
})

test('emits a BOM, CRLF, percent units, 14 columns and unformatted numeric cells', () => {
  const csv = buildTaskCsv(preset.tasks, result, preset.mode)
  expect(csv.charCodeAt(0)).toBe(0xfeff)
  const [header, row] = csv.slice(1).trimEnd().split('\r\n')
  expect(csv.endsWith('\r\n')).toBe(true)
  expect(header?.split(',')).toEqual(CSV_HEADERS)
  expect(CSV_HEADERS).toHaveLength(14)
  expect(header).toContain('削減率（%）')
  expect(header).toContain('金額換算効果寄与率（%）')
  const cells = row!.split(',')
  expect(cells).toHaveLength(14)
  expect(cells.slice(0, 10)).toEqual(['"現場情報の確認"', '"現場作業"', '26', '2', '50', '1800', '26', '312', '46800', '561600'])
  expect(Number(cells[10])).toBeCloseTo(48.0591, 4)
  expect(Number(cells[11])).toBeCloseTo(46.0721, 4)
  expect(cells[13]).toBe('"付加価値創出（時間価値換算）"')
})

test('escapes commas, quotes and multiline fields and preserves frozen task data', () => {
  const tasks = Object.freeze([Object.freeze({ ...preset.tasks[0]!, name: '業務,"A"', notes: '第一行\r\n第二行,"B"' })])
  const csv = buildTaskCsv(tasks, calculateRoi({ ...preset, tasks }), preset.mode)
  expect(csv).toContain('"業務,""A"""')
  expect(csv).toContain('"第一行\r\n第二行,""B"""')
  expect(tasks[0]).toMatchObject({ name: '業務,"A"', notes: '第一行\r\n第二行,"B"' })
})

test.each(['=1+1', '+2', '-3', '@SUM(A1)', ' \t=1', '\uFEFF =1', '＝1', '\ttext', '\ntext'])(
  'guards spreadsheet-active user text %j',
  name => {
    const tasks = [{ ...preset.tasks[0]!, name, notes: name }]
    const csv = buildTaskCsv(tasks, calculateRoi({ ...preset, tasks }), preset.mode)
    const protectedCell = `"'${name}"`
    expect(csv.split('\r\n')[1]?.startsWith(protectedCell)).toBe(true)
    expect(csv).toContain(',' + protectedCell + ',')
  },
)

test('dates the filename in the browser’s local calendar', () => {
  expect(taskCsvFilename(new Date(2026, 11, 4))).toBe('business-roi-simulator_2026-12-04.csv')
})

test('blocks both export actions for provisional or unavailable results', async () => {
  expect(exportBlockedReason(result, false)).toBe('')
  expect(exportBlockedReason(null, false)).toContain('試算結果がありません')
  expect(exportBlockedReason(result, true)).toContain('暫定結果')
  const html = await renderToString(createSSRApp(ExportActions, {
    project: preset.project, result, tasks: preset.tasks, mode: preset.mode, provisional: true,
  }))
  expect(html.match(/<button[^>]+ disabled/g)).toHaveLength(2)
  expect(html).toContain('入力エラーを解消してください')
})

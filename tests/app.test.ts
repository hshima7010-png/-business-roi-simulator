import { expect, test } from 'vitest'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import App from '../src/App.vue'

test('renders the ROI simulator header, existing baseline KPIs and input sections', async () => {
  const html = await renderToString(createSSRApp(App))

  expect(html).toContain('<h1>Business ROI Simulator</h1>')
  expect(html).toContain('業務改善・DX投資対効果シミュレーター')
  expect(html).toContain('初年度ROI')
  const values = Array.from(html.matchAll(/<strong\b[^>]*>([^<]+)<\/strong>/g), match => match[1])
  expect(values.slice(0, 4)).toEqual(['192.0', '¥288,000', '-46.7%', '75.0ヶ月'])
  expect(html).toContain('プロジェクト設定')
  expect(html).toContain('評価モード')
  expect(html).toContain('改善対象業務')
  expect(html).toContain('初年度総コスト')
})

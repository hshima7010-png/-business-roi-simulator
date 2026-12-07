export function validateNumberInput(raw: string, maximum?: number): { value: number; error: '' } | { error: string } {
  const text = raw.trim()
  if (!text) return { error: '数値を入力してください。' }

  // 桁区切り付きの貼り付けも受け付ける。編集途中の小数点は入力欄に残す。
  const validSyntax = /^[+-]?(?:(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i
  if (!validSyntax.test(text)) return { error: '有効な数値を入力してください。' }

  const value = Number(text.replaceAll(',', ''))
  if (!Number.isFinite(value) || Math.abs(value) > Number.MAX_SAFE_INTEGER) {
    return { error: '入力できる数値の範囲を超えています。' }
  }
  if (maximum !== undefined && (value < 0 || value > maximum)) {
    return { error: `0〜${maximum}の範囲で入力してください。` }
  }
  if (value < 0) return { error: '0以上の数値を入力してください。' }
  return { value, error: '' }
}

export const NOT_AVAILABLE = '—'

function format(value: number | null, options: Intl.NumberFormatOptions): string {
  return value === null || !Number.isFinite(value)
    ? NOT_AVAILABLE
    : value.toLocaleString('ja-JP', options)
}

export function formatNumber(value: number | null, maximumFractionDigits = 2): string {
  return format(value, { maximumFractionDigits })
}

export function formatFixed(value: number | null, fractionDigits: number): string {
  return format(value, { minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits })
}

export function formatYen(value: number | null): string {
  return format(value, { style: 'currency', currency: 'JPY' }).replace('￥', '¥')
}

export function formatHours(value: number | null, maximumFractionDigits = 2): string {
  const hours = formatNumber(value, maximumFractionDigits)
  return hours === NOT_AVAILABLE ? hours : `${hours} 時間`
}

/** 値は百分率（例：50% は 50）。 */
export function formatPercent(value: number | null, maximumFractionDigits = 2): string {
  const percent = formatNumber(value, maximumFractionDigits)
  return percent === NOT_AVAILABLE ? percent : `${percent}%`
}

export function formatPaybackPeriod(value: number | null): string {
  const months = formatNumber(value, 2)
  return months === NOT_AVAILABLE ? months : `${months} ヶ月`
}

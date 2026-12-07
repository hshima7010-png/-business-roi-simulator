import { expect, test } from 'vitest'
import { validateNumberInput } from '../src/utils/inputValidation'

test.each([
  ['0', 0], ['0.', 0], [' 1.25 ', 1.25], ['.5', 0.5], ['2,500.5', 2500.5],
  ['100', 100], ['9,007,199,254,740,991', Number.MAX_SAFE_INTEGER],
])('validates %s as %s', (raw, value) => {
  expect(validateNumberInput(raw)).toEqual({ value, error: '' })
})

test.each(['', ' ', '-', '.', '1.2.3', '10,00', 'one', '-0.5', 'Infinity', '1e309', '9007199254740992'])(
  'reports invalid input without a value for %j',
  raw => {
    expect(validateNumberInput(raw)).toEqual({ error: expect.any(String) })
    expect(validateNumberInput(raw).error).not.toBe('')
  },
)

test('enforces the inclusive percent bounds and leaves conversion to the input component', () => {
  expect(validateNumberInput('0', 100)).toEqual({ value: 0, error: '' })
  expect(validateNumberInput('100', 100)).toEqual({ value: 100, error: '' })
  expect(validateNumberInput('100.01', 100).error).toContain('0〜100')
  expect(validateNumberInput('-1', 100).error).toContain('0〜100')
})

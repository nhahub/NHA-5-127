import assert from 'node:assert/strict'
import { test } from 'node:test'

import { getAgeFromDateOfBirth } from './age.js'

test('age calculation treats the eighteenth birthday as the eligibility boundary', () => {
  const today = new Date('2026-12-05T12:00:00.000Z')

  assert.equal(getAgeFromDateOfBirth('2008-12-04', today), 18)
  assert.equal(getAgeFromDateOfBirth('2008-12-05', today), 18)
  assert.equal(getAgeFromDateOfBirth('2008-12-06', today), 17)
})


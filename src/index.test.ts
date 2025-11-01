/*
 * Copyright (c) 2025 risk
 * Licensed under the MIT License.
 * https://github.com/risk/r-fabric
 */

import { expect, test } from 'vitest'

import { hello } from './index'

test('hello function should return greeting message', () => {
  expect(hello('World')).toBe('Hello, World!')
})

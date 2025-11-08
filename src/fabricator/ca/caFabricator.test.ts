/*
 * Copyright (c) 2025 risk
 * Licensed under the MIT License.
 * https://github.com/risk/r-fabric
 */

import { describe, it, expect } from 'vitest'

import { CaFabricator } from './caFabricator'

describe('CaFabricator', () => {
  describe('weaveUsecase', () => {
    it('should create a fabricator with usecase', () => {
      const fabricator = CaFabricator.weaveUsecase((input: number) => input * 2)
      expect(fabricator).toBeInstanceOf(CaFabricator)
    })
  })

  describe('weaveRepositories', () => {
    it('should weave repositories to fabricator', () => {
      interface Repos {
        user: (id: number) => { name: string }
      }

      const fabricator = CaFabricator.weaveUsecase((input: number, repos: Repos) => {
        return repos.user(input).name
      })

      const withRepos = fabricator.weaveRepositories({
        user: (id: number) => ({ name: `user-${id}` }),
      })

      expect(withRepos).toBe(fabricator)
    })
  })

  describe('weaveController', () => {
    it('should weave controller to fabricator', () => {
      const fabricator = CaFabricator.weaveUsecase((input: number) => input * 2)
      const withController = fabricator.weaveController((input: { value: number }) => input.value)

      expect(withController).toBeInstanceOf(CaFabricator)
      expect(withController).not.toBe(fabricator)
    })
  })

  describe('weavePresenter', () => {
    it('should weave presenter to fabricator', () => {
      const fabricator = CaFabricator.weaveUsecase((input: number) => input * 2)
      const withPresenter = fabricator.weavePresenter((input: number) => `result: ${input}`)

      expect(withPresenter).toBeInstanceOf(CaFabricator)
      expect(withPresenter).not.toBe(fabricator)
    })
  })

  describe('run', () => {
    it('should run fabricator successfully without repositories', () => {
      const fabricator = CaFabricator.weaveUsecase((input: number) => input * 2)
        .weaveController((input: { value: number }) => input.value)
        .weavePresenter((input: number) => `result: ${input}`)

      const result = fabricator.run({ value: 5 })

      expect(result.ok).toBe(true)
      if (result.ok) {
        expect(result.value).toBe('result: 10')
      }
    })

    it('should run fabricator successfully with repositories', () => {
      interface Repos {
        user: (id: number) => { name: string }
      }

      const fabricator = CaFabricator.weaveUsecase((input: number, repos: Repos) => {
        return repos.user(input).name
      })
        .weaveRepositories({
          user: (id: number) => ({ name: `user-${id}` }),
        })
        .weaveController((input: { id: number }) => input.id)
        .weavePresenter((input: string) => `Hello, ${input}`)

      const result = fabricator.run({ id: 42 })

      expect(result.ok).toBe(true)
      if (result.ok) {
        expect(result.value).toBe('Hello, user-42')
      }
    })

    it('should return error when controller is null', () => {
      const fabricator = CaFabricator.weaveUsecase((input: number) => input * 2)

      const result = fabricator.run(5)

      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.error.message).toBe('Gateway not found')
      }
    })

    it('should return error when presenter is null', () => {
      const fabricator = CaFabricator.weaveUsecase((input: number) => input * 2).weaveController(
        (input: { value: number }) => input.value
      )

      const result = fabricator.run({ value: 5 })

      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.error.message).toBe('Presenter not found')
      }
    })

    it('should return error when controller returns error', () => {
      const fabricator = CaFabricator.weaveUsecase((input: number) => input * 2)
        .weaveController((input: number) => {
          if (input < 0) {
            return new Error('Invalid value')
          }
          return input
        })
        .weavePresenter((input: number) => `result: ${input}`)

      const result = fabricator.run(-1)

      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.error.message).toBe('Invalid value')
      }
    })

    it('should return error when usecase returns error', () => {
      const fabricator = CaFabricator.weaveUsecase((input: number) => {
        if (input === 0) {
          return new Error('Division by zero')
        }
        return 100 / input
      })
        .weaveController((input: { value: number }) => input.value)
        .weavePresenter((input: number) => `result: ${input}`)

      const result = fabricator.run({ value: 0 })

      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.error.message).toBe('Division by zero')
      }
    })

    it('should return error when presenter returns error', () => {
      const fabricator = CaFabricator.weaveUsecase((input: number) => input * 2)
        .weaveController((input: { value: number }) => input.value)
        .weavePresenter((input: number) => {
          if (input > 100) {
            return new Error('Value too large')
          }
          return `result: ${input}`
        })

      const result = fabricator.run({ value: 100 })

      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.error.message).toBe('Value too large')
      }
    })

    it('should return error when controller returns thenable', () => {
      const fabricator = CaFabricator.weaveUsecase((input: number) => input * 2)
        .weaveController((input: { value: number }) => Promise.resolve(input.value))
        .weavePresenter((input: number) => `result: ${input}`)

      const result = fabricator.run({ value: 5 })

      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.error.message).toBe('usecase handler: Cannot use thenable function. Please use runAsync()')
      }
    })

    it('should return error when usecase returns thenable', () => {
      const fabricator = CaFabricator.weaveUsecase((input: number) => Promise.resolve(input * 2))
        .weaveController((input: { value: number }) => input.value)
        .weavePresenter((input: number) => `result: ${input}`)

      const result = fabricator.run({ value: 5 })

      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.error.message).toBe('usecase handler: Cannot use thenable function. Please use runAsync()')
      }
    })

    it('should return error when presenter returns thenable', () => {
      const fabricator = CaFabricator.weaveUsecase((input: number) => input * 2)
        .weaveController((input: { value: number }) => input.value)
        .weavePresenter((input: number) => Promise.resolve(`result: ${input}`))

      const result = fabricator.run({ value: 5 })

      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.error.message).toBe('usecase handler: Cannot use thenable function. Please use runAsync()')
      }
    })
  })

  describe('runAsync', () => {
    it('should run fabricator asynchronously successfully without repositories', async () => {
      const fabricator = CaFabricator.weaveUsecase(async (input: number) => {
        await new Promise(resolve => setTimeout(resolve, 10))
        return input * 2
      })
        .weaveController(async (input: { value: number }) => {
          await new Promise(resolve => setTimeout(resolve, 10))
          return input.value
        })
        .weavePresenter(async (input: number) => {
          await new Promise(resolve => setTimeout(resolve, 10))
          return `result: ${input}`
        })

      const result = await fabricator.runAsync({ value: 5 })

      expect(result.ok).toBe(true)
      if (result.ok) {
        expect(result.value).toBe('result: 10')
      }
    })

    it('should run fabricator asynchronously successfully with repositories', async () => {
      interface Repos {
        user: (id: number) => Promise<{ name: string }>
      }

      const fabricator = CaFabricator.weaveUsecase(async (input: number, repos: Repos) => {
        const user = await repos.user(input)
        return user.name
      })
        .weaveRepositories({
          user: async (id: number) => {
            await new Promise(resolve => setTimeout(resolve, 10))
            return { name: `user-${id}` }
          },
        })
        .weaveController(async (input: { id: number }) => {
          await new Promise(resolve => setTimeout(resolve, 10))
          return input.id
        })
        .weavePresenter(async (input: string) => {
          await new Promise(resolve => setTimeout(resolve, 10))
          return `Hello, ${input}`
        })

      const result = await fabricator.runAsync({ id: 42 })

      expect(result.ok).toBe(true)
      if (result.ok) {
        expect(result.value).toBe('Hello, user-42')
      }
    })

    it('should return error when controller is null', async () => {
      const fabricator = CaFabricator.weaveUsecase(async (input: number) => input * 2)

      const result = await fabricator.runAsync({ value: 5 })

      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.error.message).toBe('Gateway not found')
      }
    })

    it('should return error when presenter is null', async () => {
      const fabricator = CaFabricator.weaveUsecase(async (input: number) => input * 2).weaveController(
        async (input: { value: number }) => input.value
      )

      const result = await fabricator.runAsync({ value: 5 })

      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.error.message).toBe('Presenter not found')
      }
    })

    it('should return error when controller returns error', async () => {
      const fabricator = CaFabricator.weaveUsecase(async (input: number) => input * 2)
        .weaveController(async (input: { value: number }) => {
          if (input.value < 0) {
            return new Error('Invalid value')
          }
          return input.value
        })
        .weavePresenter(async (input: number) => `result: ${input}`)

      const result = await fabricator.runAsync({ value: -1 })

      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.error.message).toBe('Invalid value')
      }
    })

    it('should return error when usecase returns error', async () => {
      const fabricator = CaFabricator.weaveUsecase(async (input: number) => {
        if (input === 0) {
          return new Error('Division by zero')
        }
        return 100 / input
      })
        .weaveController(async (input: { value: number }) => input.value)
        .weavePresenter(async (input: number) => `result: ${input}`)

      const result = await fabricator.runAsync({ value: 0 })

      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.error.message).toBe('Division by zero')
      }
    })

    it('should return error when presenter returns error', async () => {
      const fabricator = CaFabricator.weaveUsecase(async (input: number) => input * 2)
        .weaveController(async (input: { value: number }) => input.value)
        .weavePresenter(async (input: number) => {
          if (input > 100) {
            return new Error('Value too large')
          }
          return `result: ${input}`
        })

      const result = await fabricator.runAsync({ value: 100 })

      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.error.message).toBe('Value too large')
      }
    })

    it('should handle mixed sync and async handlers', async () => {
      const fabricator = CaFabricator.weaveUsecase((input: number) => input * 2)
        .weaveController(async (input: { value: number }) => {
          await new Promise(resolve => setTimeout(resolve, 10))
          return input.value
        })
        .weavePresenter((input: number) => `result: ${input}`)

      const result = await fabricator.runAsync({ value: 5 })

      expect(result.ok).toBe(true)
      if (result.ok) {
        expect(result.value).toBe('result: 10')
      }
    })
  })
})

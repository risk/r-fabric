/*
 * Copyright (c) 2025 risk
 * Licensed under the MIT License.
 * https://github.com/risk/r-fabric
 */

import { CaFabricator } from '../fabricator/ca/caFabricator'

const fabric = CaFabricator.weaveUsecase((input: number) => input.toString())
  .weaveController((input: { data: number }) => input.data)
  .weavePresenter((input: string) => `result: ${input}`)

console.log(fabric.run({ data: 1 }))

interface Repos {
  user: (input: { id: number }) => {
    name: string
    age: number
  }
}

const fabricWithRepos = CaFabricator.weaveUsecase((input: number, repos: Repos) => {
  const userData = repos.user({ id: input })
  return userData.name
})
  .weaveRepositories({
    user: (_input: { id: number }) => ({ name: 'dummy name', age: 35 }),
  })
  .weaveController((input: { data: number }) => input.data)
  .weavePresenter((input: string) => `result: ${input}`)

console.log(fabricWithRepos.run({ data: 1 }))

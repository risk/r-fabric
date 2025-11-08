/*
 * Copyright (c) 2025 risk
 * Licensed under the MIT License.
 * https://github.com/risk/r-fabric
 */

import { isThenable } from '../../utils/isThenable'

import {
  caFabricError,
  CaUsecaseFabricHandler,
  CaFabricHandler,
  CaFabricResult,
  caFabricSucess,
  CaFabricHandlerInput,
} from './caFabricatorTypes'

function caFabricThenableError(name: string) {
  return caFabricError(new Error(`${name}: Cannot use thenable function. Please use runAsync()`))
}

export class CaFabricator<USECASE_IN, USECASE_OUT, REPOS extends {}, GATEWAY_IN = unknown, PRESENTER_OUT = unknown> {
  private constructor(
    private usecase: CaUsecaseFabricHandler<USECASE_IN, REPOS, USECASE_OUT>,
    private usecaseWithRepos: CaFabricHandler<USECASE_IN, USECASE_OUT> | null,
    private controller: CaFabricHandler<GATEWAY_IN, USECASE_IN> | null,
    private presenter: CaFabricHandler<USECASE_OUT, PRESENTER_OUT> | null
  ) {}

  /**
   * Weave usecase to fabric (first step)
   * @param handler Usecase handler :
   *  un-used repositories : (input: Usecase input) => Usecase output
   *  use repositories : (input: Usecase input, repos: Repository object interface) => Usecase input
   * @returns Usecase weaved fabricator
   */
  static weaveUsecase<sI, sREPOS extends {}, sO>(handler: CaUsecaseFabricHandler<sI, sREPOS, sO>) {
    return new CaFabricator(handler, null, null, null)
  }

  /**
   * Weave repositories to fabric
   * @param repos Repository object, repository type from usecase handler defined (2nd argument type)
   * @returns Controller weaved fabricator
   */
  weaveRepositories(repos: REPOS) {
    this.usecaseWithRepos = (input: CaFabricHandlerInput<USECASE_IN>) => {
      return this.usecase(input, repos)
    }
    return this
  }

  /**
   * Weave controller to fabric
   * @param handler Controller handler : (input: Controller input) => Usecase input
   * @returns Controller weaved fabricator
   */
  weaveController<IN>(handler: CaFabricHandler<IN, USECASE_IN>) {
    return new CaFabricator(this.usecase, this.usecaseWithRepos, handler, this.presenter)
  }

  /**
   * Weave presenter to fabric
   * @param handler PresenterHandler : (input: Usecase output) => Prenseter output
   * @returns Presenter weaved fabricator
   */
  weavePresenter<OUT>(handler: CaFabricHandler<USECASE_OUT, OUT>) {
    return new CaFabricator(this.usecase, this.usecaseWithRepos, this.controller, handler)
  }

  /**
   * Run weaved fabric. contoller -> usecase -> presenter
   * @param input Gateway input
   * @returns Presenter output on CaFabricResult type
   */
  run(input: CaFabricHandlerInput<GATEWAY_IN>): CaFabricResult<PRESENTER_OUT> {
    // Validation handler
    if (this.controller === null) {
      return caFabricError(new Error('Gateway not found'))
    }
    if (this.presenter === null) {
      return caFabricError(new Error('Presenter not found'))
    }

    // Call controller
    const controllerResult = this.controller(input)
    if (isThenable(controllerResult)) {
      return caFabricThenableError('usecase handler')
    }
    if (controllerResult instanceof Error) {
      return caFabricError(controllerResult)
    }

    // Call usecase
    const usecaseResult =
      this.usecaseWithRepos !== null
        ? this.usecaseWithRepos(controllerResult)
        : this.usecase(controllerResult, {} as REPOS)
    if (isThenable(usecaseResult)) {
      return caFabricThenableError('usecase handler')
    }
    if (usecaseResult instanceof Error) {
      return caFabricError(usecaseResult)
    }

    // Call presenter
    const presenterResult = this.presenter(usecaseResult)
    if (isThenable(presenterResult)) {
      return caFabricThenableError('usecase handler')
    }
    if (presenterResult instanceof Error) {
      return caFabricError(presenterResult)
    }

    // Return presenter result
    return caFabricSucess(presenterResult)
  }

  /**
   * Run weaved fabric on async. contoller -> usecase -> presenter
   * @param input Gateway input
   * @returns Presenter output on CaFabricResult type in Promise
   */
  async runAsync(input: CaFabricHandlerInput<GATEWAY_IN>): Promise<CaFabricResult<PRESENTER_OUT>> {
    // Validation handler
    if (this.controller === null) {
      return caFabricError(new Error('Gateway not found'))
    }
    if (this.presenter === null) {
      return caFabricError(new Error('Presenter not found'))
    }

    // Call controller
    const controllerResult = await this.controller(input)
    if (controllerResult instanceof Error) {
      return caFabricError(controllerResult)
    }

    // Call usecase
    const usecaseResult =
      this.usecaseWithRepos !== null
        ? await this.usecaseWithRepos(controllerResult)
        : await this.usecase(controllerResult, {} as REPOS)
    if (usecaseResult instanceof Error) {
      return caFabricError(usecaseResult)
    }

    // Call presenter
    const presenterResult = await this.presenter(usecaseResult)
    if (presenterResult instanceof Error) {
      return caFabricError(presenterResult)
    }

    // Return presenter result
    return await caFabricSucess(presenterResult)
  }
}

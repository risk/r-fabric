/*
 * Copyright (c) 2025 risk
 * Licensed under the MIT License.
 * https://github.com/risk/r-fabric
 */

export type CaFabricResult<OUT> =
  | {
      ok: true
      value: OUT
    }
  | {
      ok: false
      error: Error
    }

export function isError<R>(result: R | Error): result is Error {
  return result instanceof Error
}
export function isSuccess<RET>(result: RET | Error): result is RET {
  return !isError(result)
}

export function caFabricSucess<RET>(value: RET): CaFabricResult<RET> {
  return {
    ok: true,
    value,
  }
}

export function caFabricError(error: Error): CaFabricResult<never> {
  return {
    ok: false,
    error,
  }
}

export type CaFabricHandlerInput<IN> = Exclude<IN, Error>
export type CaFabricHandlerReturn<OUT> = CaFabricHandlerInput<OUT> | Error | Promise<CaFabricHandlerInput<OUT> | Error>
export type CaUsecaseFabricHandler<IN, REPOS extends {}, OUT> = (
  input: CaFabricHandlerInput<IN>,
  repos: REPOS
) => CaFabricHandlerReturn<OUT>
export type CaFabricHandler<IN, OUT> = (input: CaFabricHandlerInput<IN>) => CaFabricHandlerReturn<OUT>

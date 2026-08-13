declare module 'tiny-emitter/instance' {
  interface TinyEmitterInstance {
    on(
      name: string,
      callback: (...args: unknown[]) => void,
      ctx?: unknown
    ): TinyEmitterInstance;
    once(
      name: string,
      callback: (...args: unknown[]) => void,
      ctx?: unknown
    ): TinyEmitterInstance;
    off(
      name: string,
      callback?: (...args: unknown[]) => void
    ): TinyEmitterInstance;
    emit(name: string, ...args: unknown[]): TinyEmitterInstance;
  }

  const emitter: TinyEmitterInstance;
  export default emitter;
}

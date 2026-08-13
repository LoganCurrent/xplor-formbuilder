import emitter from 'tiny-emitter/instance';

const eventBus = {
  $on: (...args: Parameters<typeof emitter.on>) => emitter.on(...args),
  $once: (...args: Parameters<typeof emitter.once>) => emitter.once(...args),
  $off: (...args: Parameters<typeof emitter.off>) => emitter.off(...args),
  $emit: (...args: Parameters<typeof emitter.emit>) => emitter.emit(...args),
};

export default eventBus;

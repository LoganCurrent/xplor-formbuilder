import { afterEach, describe, expect, it, jest } from '@jest/globals';
import emitter from 'tiny-emitter/instance';
import eventBus from '@/event-bus';

describe('event-bus', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('$on forwards arguments and return value to emitter.on', () => {
    const spy = jest.spyOn(emitter, 'on');
    const ctx = {};
    const cb = jest.fn();

    const result = eventBus.$on('evt', cb, ctx);

    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith('evt', cb, ctx);
    expect(result).toBe(emitter);
  });

  it('$once forwards arguments and return value to emitter.once', () => {
    const spy = jest.spyOn(emitter, 'once');
    const ctx = {};
    const cb = jest.fn();

    const result = eventBus.$once('evt', cb, ctx);

    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith('evt', cb, ctx);
    expect(result).toBe(emitter);
  });

  it('$off forwards arguments and return value to emitter.off', () => {
    const spy = jest.spyOn(emitter, 'off');
    const cb = jest.fn();

    const result = eventBus.$off('evt', cb);

    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith('evt', cb);
    expect(result).toBe(emitter);
  });

  it('$emit forwards arguments and return value to emitter.emit', () => {
    const spy = jest.spyOn(emitter, 'emit');

    const result = eventBus.$emit('evt', 1, 'a');

    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith('evt', 1, 'a');
    expect(result).toBe(emitter);
  });

  it('delivers events through the shared emitter instance', () => {
    const handler = jest.fn();
    eventBus.$on('integration', handler);
    eventBus.$emit('integration', 'payload');

    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith('payload');

    eventBus.$off('integration', handler);
    eventBus.$emit('integration', 'again');
    expect(handler).toHaveBeenCalledTimes(1);
  });
});

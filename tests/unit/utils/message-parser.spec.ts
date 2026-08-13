import {
  getErrorMessage,
  toMessageString,
  type Message,
} from '@/utils/message-parser';
import { axiosHttpErr } from 'tests/test-helpers';

const DEFAULT_ERROR_MESSAGE = 'Something went wrong.';
const PERMISSION_ERROR_MESSAGE =
  'You do not have permissions to perform this action.';
const NOT_FOUND_ERROR_MESSAGE = 'The requested resource was not found.';

describe('message-parser getErrorMessage', () => {
  it('returns response.data.message before status-specific defaults', () => {
    expect(
      getErrorMessage(axiosHttpErr(403, { message: 'Custom forbidden reason' }))
    ).toBe('Custom forbidden reason');

    expect(
      getErrorMessage(axiosHttpErr(404, { message: 'Segment was deleted' }))
    ).toBe('Segment was deleted');
  });

  it('uses status-specific defaults when response.data.message is absent', () => {
    expect(getErrorMessage(axiosHttpErr(403, {}))).toBe(
      PERMISSION_ERROR_MESSAGE
    );

    expect(getErrorMessage(axiosHttpErr(404, {}))).toBe(
      NOT_FOUND_ERROR_MESSAGE
    );
  });

  it('flattens response.data.errors before message or status defaults', () => {
    expect(
      getErrorMessage(
        axiosHttpErr(403, {
          message: 'Ignored when errors exist',
          errors: { email: ['invalid'] },
        })
      )
    ).toBe('invalid');
  });
});

describe('message-parser toMessageString', () => {
  describe('falsy message', () => {
    it.each([
      ['success', '', ''],
      ['neutral', '', ''],
      ['success', null, ''],
      ['warning', '', DEFAULT_ERROR_MESSAGE],
      ['warning', null, DEFAULT_ERROR_MESSAGE],
    ] as const)(
      '%s variant with %p returns expected title',
      (variant, input, expected) => {
        expect(
          toMessageString(
            variant,
            input === null ? (null as unknown as Message) : input
          )
        ).toBe(expected);
      }
    );

    it('returns empty string when message argument is omitted', () => {
      expect(toMessageString('success')).toBe('');
    });
  });

  it('returns non-empty strings as-is', () => {
    expect(toMessageString('success', 'Done')).toBe('Done');
  });

  describe('arrays', () => {
    it('joins string entries with spaces and skips non-strings', () => {
      expect(toMessageString('success', ['a', 'b', 'c'])).toBe('a b c');
      expect(
        toMessageString('success', [
          'hello',
          42,
          null,
          'world',
        ] as unknown as Message)
      ).toBe('hello world');
    });

    it('returns empty string when there are no string entries', () => {
      expect(toMessageString('success', [])).toBe('');
      expect(toMessageString('success', [1, 2] as unknown as Message)).toBe('');
    });
  });

  describe('plain API payloads (not Axios)', () => {
    it('uses top-level message, including when data.message also exists', () => {
      expect(toMessageString('success', { message: 'Saved.' } as Message)).toBe(
        'Saved.'
      );
      expect(
        toMessageString('success', {
          message: 'primary',
          data: { message: 'ignored' },
        } as unknown as Message)
      ).toBe('primary');
    });

    it('uses data.message for response-shaped objects', () => {
      expect(
        toMessageString('success', {
          data: { message: 'From response body' },
          status: 200,
        } as Message)
      ).toBe('From response body');
    });

    it('returns undefined when there is no message or data.message', () => {
      expect(toMessageString('success', {} as Message)).toBeUndefined();
    });

    it('returns undefined when data exists but has no message', () => {
      expect(
        toMessageString('success', {
          data: { status: 200 },
        } as unknown as Message)
      ).toBeUndefined();
    });
  });

  describe('Axios errors', () => {
    it('uses response.data.message when available', () => {
      expect(
        toMessageString(
          'warning',
          axiosHttpErr(400, { message: 'Invalid payload' }) as Message
        )
      ).toBe('Invalid payload');
    });

    it('uses response.data.message even when the error has its own message field', () => {
      const err = {
        ...axiosHttpErr(400, { message: 'Detailed API message' }),
        message: 'Short network message',
      } as Message;

      expect(toMessageString('warning', err)).toBe('Detailed API message');
    });

    it('returns response.data.message for HTTP 403 when present', () => {
      expect(
        toMessageString(
          'warning',
          axiosHttpErr(403, { message: 'Forbidden from API' }) as Message
        )
      ).toBe('Forbidden from API');
    });

    it('returns permission copy for HTTP 403 when response.data.message is absent', () => {
      expect(toMessageString('warning', axiosHttpErr(403, {}) as Message)).toBe(
        PERMISSION_ERROR_MESSAGE
      );
    });

    it('returns response.data.message for HTTP 404 when present', () => {
      expect(
        toMessageString(
          'warning',
          axiosHttpErr(404, { message: 'Missing' }) as Message
        )
      ).toBe('Missing');
    });

    it('returns not-found copy for HTTP 404 when response.data.message is absent', () => {
      expect(toMessageString('warning', axiosHttpErr(404, {}) as Message)).toBe(
        NOT_FOUND_ERROR_MESSAGE
      );
    });

    it('flattens response.data.errors when present', () => {
      expect(
        toMessageString(
          'warning',
          axiosHttpErr(422, {
            message: 'Validation failed',
            errors: { email: ['bad'], name: ['too short'] },
          }) as Message
        )
      ).toBe('bad too short');
    });

    it('falls back to default when response body has no message', () => {
      expect(toMessageString('warning', axiosHttpErr(500, {}) as Message)).toBe(
        DEFAULT_ERROR_MESSAGE
      );
    });

    it('falls back to default when there is no response', () => {
      expect(
        toMessageString('warning', {
          ...axiosHttpErr(500, {}),
          response: undefined,
        } as Message)
      ).toBe(DEFAULT_ERROR_MESSAGE);
    });
  });
});

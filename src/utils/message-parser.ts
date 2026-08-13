import axios, { type AxiosError, type AxiosResponse } from 'axios';

const DEFAULT_ERROR_MESSAGE = 'Something went wrong.';
const PERMISSION_ERROR_MESSAGE =
  'You do not have permissions to perform this action.';
const NOT_FOUND_ERROR_MESSAGE = 'The requested resource was not found.';

export type MessageVariant = 'success' | 'warning' | 'neutral';
export type ApiMessage = {
  message: string;
};
export type Message =
  | string
  | string[]
  | AxiosResponse<ApiMessage>
  | AxiosError<ApiMessage>;

export function getErrorMessage(
  error: AxiosError<{ message: string; errors?: Record<string, string[]> }>
) {
  if (error.response?.data?.errors) {
    return Object.values(error.response?.data?.errors).flat().join(' ');
  }

  if (error.response?.data?.message) {
    return error.response?.data?.message;
  }

  switch (error.response?.status) {
    case 403:
      return PERMISSION_ERROR_MESSAGE;
    case 404:
      return NOT_FOUND_ERROR_MESSAGE;
    default:
      return DEFAULT_ERROR_MESSAGE;
  }
}

export function toMessageString(
  variant: MessageVariant,
  message: Message = ''
) {
  if (!message) {
    return variant === 'warning' ? DEFAULT_ERROR_MESSAGE : '';
  }

  if (typeof message === 'string') {
    return message;
  }

  if (Array.isArray(message)) {
    return message.filter((m) => typeof m === 'string').join(' ') || '';
  }

  if (axios.isAxiosError(message)) {
    return getErrorMessage(
      message as AxiosError<{
        message: string;
        errors: Record<string, string[]>;
      }>
    );
  }

  if ('message' in message) {
    return message.message;
  }

  return message.data?.message;
}

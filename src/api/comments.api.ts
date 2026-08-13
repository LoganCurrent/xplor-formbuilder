import authAxios from './AuthAxios';
import type { ResponseMessage } from './types/accounts.integrations.api.types';
import type {
  SaveCommentPayload,
  SaveCommentResponse,
} from './types/comments.api.types';

export async function saveComment(payload: SaveCommentPayload) {
  const response = await authAxios.post<SaveCommentResponse>(
    'comments',
    payload
  );
  return response.data;
}

export async function deleteComment(commentUuid: string) {
  const response = await authAxios.delete<ResponseMessage>(
    `comments/${commentUuid}`
  );
  return response.data;
}

import authAxios from './AuthAxios';
import type { ResponseMessage } from './types/accounts.integrations.api.types';
import type {
  GetKeywordRepliesResponse,
  SaveKeywordReplyPayload,
  UpdateKeywordReplyPayload,
} from './types/keyword-replies.api.types';

export async function getKeywordReplies() {
  const response =
    await authAxios.get<GetKeywordRepliesResponse>('keyword-replies');
  return response.data;
}

export async function saveKeywordReply(payload: SaveKeywordReplyPayload) {
  const response = await authAxios.post<ResponseMessage>(
    'keyword-replies',
    payload
  );
  return response.data;
}

export async function deleteKeywordReply(keywordReplyId: number) {
  const response = await authAxios.delete<ResponseMessage>(
    `keyword-replies/${keywordReplyId}`
  );
  return response.data;
}

export async function updateKeywordReply(
  keywordReplyId: number,
  payload: UpdateKeywordReplyPayload
) {
  const response = await authAxios.put<ResponseMessage>(
    `keyword-replies/${keywordReplyId}`,
    payload
  );
  return response.data;
}

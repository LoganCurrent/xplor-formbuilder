export interface KeywordReply {
  id: number;
  keyword: string;
  reply_contact: string;
  reply_inbound: string;
}

export interface GetKeywordRepliesResponse {
  keyword_replies: KeywordReply[];
}

export interface SaveKeywordReplyPayload {
  keyword: string;
  reply_contact: string;
  reply_inbound: string;
}

export interface UpdateKeywordReplyPayload {
  reply_contact: string;
  reply_inbound: string;
}

import type { ResponseMessage } from './accounts.integrations.api.types';

export interface SaveCommentPayload {
  commentable_type: string;
  commentable_id: number;
  user_id: number;
  body: string;
}

export interface Comment {
  id: number;
  uuid: string;
  user_id: number;
  body: string;
  created_at: string;
  author: {
    first_name?: string | null;
    last_name?: string | null;
    email: string;
  };
}

export interface SaveCommentResponse extends ResponseMessage {
  comments: Comment[];
}

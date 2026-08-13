export interface VerifiedEmail {
  id: number;
  email: string;
  confirmed: boolean;
  is_default?: boolean;
  [key: string]: unknown;
}

export interface GetVerifiedEmailsResponse {
  emails: VerifiedEmail[];
}

export interface CreateVerifiedEmailPayload {
  email: string;
}

export interface ConfirmVerifiedEmailPayload {
  confirmation_code: string;
}

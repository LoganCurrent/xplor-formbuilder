/** Brand email styling metadata returned with preview HTML. */

export interface BrandingMetadata {
  primary_color?: string;
  secondary_color?: string;
  email_background_color?: string;
  page_color?: string;
  logo_width?: string | number;
  logo_background?: string;
  header_font_family?: string;
  header_color?: string;
  header_text_transform?: string;
  header_letter_spacing?: string;
  subtitle_color?: string;
  subtitle_font_family?: string;
  subheader_text_transform?: string;
  subheader_letter_spacing?: string;
  paragraph_color?: string;
  paragraph_font_family?: string;
  button_background?: string;
  button_color?: string;
  button_font_family?: string;
  button_font_size?: string;
  button_text_transform?: string;
  button_border_radius?: string;
  button_border_type?: string;
  button_border_width?: string;
  button_border_color?: string;
  button_inner_padding_horizontal?: string;
  button_inner_padding_vertical?: string;
  [key: string]: unknown;
}

export interface BrandingPreviewResponse {
  preview_html: string;
  metadata: BrandingMetadata;
}

export type SaveBrandingMetadataPayload = Partial<BrandingMetadata>;

export interface SaveBrandingMetadataResponse {
  updated?: boolean;
  [key: string]: unknown;
}

export interface SaveBrandingLogoResponse {
  logo?: string;
  [key: string]: unknown;
}

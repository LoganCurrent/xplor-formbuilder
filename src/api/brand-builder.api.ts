import authAxios from './AuthAxios';
import type {
  BrandingPreviewResponse,
  SaveBrandingLogoResponse,
  SaveBrandingMetadataPayload,
  SaveBrandingMetadataResponse,
} from './types/brand-builder.api.types';

export async function getBrandingPreview() {
  const response =
    await authAxios.get<BrandingPreviewResponse>('brand-builder');
  return response.data;
}

export async function saveBrandingMetadata(
  payload: SaveBrandingMetadataPayload
) {
  const response = await authAxios.put<SaveBrandingMetadataResponse>(
    'brand-builder/1',
    payload
  );
  return response.data;
}

export async function saveBrandingLogo(payload: FormData) {
  const response = await authAxios.post<SaveBrandingLogoResponse>(
    'brand-builder',
    payload
  );
  return response.data;
}

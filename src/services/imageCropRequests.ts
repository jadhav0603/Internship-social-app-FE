import {type CropImageAsset, type CropTarget} from './imageCropper';

type CropRequest = {
  asset: Pick<CropImageAsset, 'uri' | 'type' | 'name'>;
  target: CropTarget;
  resolve: (value: CropImageAsset | null) => void;
};

const cropRequests = new Map<string, CropRequest>();

const createRequestId = () =>
  `crop-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export const createImageCropRequest = ({
  asset,
  target,
}: {
  asset: Pick<CropImageAsset, 'uri' | 'type' | 'name'>;
  target: CropTarget;
}) => {
  const requestId = createRequestId();

  const result = new Promise<CropImageAsset | null>(resolve => {
    cropRequests.set(requestId, {
      asset,
      target,
      resolve: value => {
        cropRequests.delete(requestId);
        resolve(value);
      },
    });
  });

  return {requestId, result};
};

export const getImageCropRequest = (requestId: string) =>
  cropRequests.get(requestId) || null;

export const resolveImageCropRequest = (
  requestId: string,
  value: CropImageAsset | null,
) => {
  const request = cropRequests.get(requestId);

  if (!request) {
    return;
  }

  request.resolve(value);
};

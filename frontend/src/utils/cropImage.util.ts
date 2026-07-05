import type { Area } from 'react-easy-crop';

/**
 * Renders the user-selected crop area of an image to a PNG blob ready for
 * upload. Runs entirely client-side via canvas. Defaults to a 256×256
 * square (the avatar use case); pass `outputSize` for other aspect ratios
 * (e.g. a wide workspace cover crop).
 */
export async function cropImageToBlob(
  imageSrc: string,
  cropArea: Area,
  outputSize: { width: number; height: number } = { width: 256, height: 256 },
): Promise<Blob> {
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const element = new Image();
    element.onload = () => resolve(element);
    element.onerror = () => reject(new Error('Failed to load image for cropping'));
    element.src = imageSrc;
  });

  const canvas = document.createElement('canvas');
  canvas.width = outputSize.width;
  canvas.height = outputSize.height;

  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Canvas is not supported in this browser');
  }

  context.drawImage(
    image,
    cropArea.x,
    cropArea.y,
    cropArea.width,
    cropArea.height,
    0,
    0,
    outputSize.width,
    outputSize.height,
  );

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error('Failed to crop image'));
      }
    }, 'image/png');
  });
}

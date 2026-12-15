// Exported for unit testing
export function calcScale(width: number, height: number, maxPx: number): number {
  return Math.min(1, maxPx / Math.max(width, height));
}

export async function resizeImage(file: File, maxPx = 1024): Promise<Blob> {
  const img = await createImageBitmap(file);
  const scale = calcScale(img.width, img.height, maxPx);
  const w = Math.round(img.width * scale);
  const h = Math.round(img.height * scale);
  const canvas = new OffscreenCanvas(w, h);
  canvas.getContext('2d')!.drawImage(img, 0, 0, w, h);
  return canvas.convertToBlob({ type: 'image/jpeg', quality: 0.92 });
}

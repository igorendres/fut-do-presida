// Assinaturas de imagem por bytes (evita confiar no mimetype enviado pelo cliente).
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;

export type AvatarImageType = 'image/jpeg' | 'image/png' | 'image/webp';

export function sniffImageType(buffer: Buffer): AvatarImageType | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  const pngSignature = [0x89, 0x50, 0x4e, 0x47];
  if (buffer.length >= 4 && pngSignature.every((byte, index) => buffer[index] === byte)) {
    return 'image/png';
  }

  const isRiff = buffer.subarray(0, 4).toString('ascii') === 'RIFF';
  const isWebp = buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  if (buffer.length >= 12 && isRiff && isWebp) {
    return 'image/webp';
  }

  return null;
}

export function extensionForImageType(type: AvatarImageType): string {
  if (type === 'image/png') {
    return 'png';
  }
  if (type === 'image/webp') {
    return 'webp';
  }
  return 'jpg';
}

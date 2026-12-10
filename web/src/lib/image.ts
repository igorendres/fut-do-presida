const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const TARGET_SIZE = 256;
const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export async function readImageAsDataUrl(file: File): Promise<string> {
  if (!ACCEPTED_TYPES.has(file.type)) {
    throw new Error('Use uma imagem JPG, PNG ou WEBP.');
  }

  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('A imagem deve ter no máximo 2 MB.');
  }

  const image = await loadImage(file);
  const canvas = document.createElement('canvas');
  canvas.width = TARGET_SIZE;
  canvas.height = TARGET_SIZE;

  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Não foi possível processar a imagem.');
  }

  const scale = Math.max(TARGET_SIZE / image.width, TARGET_SIZE / image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  const offsetX = (TARGET_SIZE - width) / 2;
  const offsetY = (TARGET_SIZE - height) / 2;

  context.drawImage(image, offsetX, offsetY, width, height);
  return canvas.toDataURL('image/jpeg', 0.85);
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Não foi possível ler a imagem.'));
      image.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo.'));
    reader.readAsDataURL(file);
  });
}

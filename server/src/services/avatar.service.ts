import { AppError, BadRequestError, NotFoundError } from '../lib/errors.js';
import {
  AVATAR_MAX_BYTES,
  extensionForImageType,
  sniffImageType,
} from '../lib/image.js';
import { getSupabaseAdmin } from '../lib/supabase.js';
import * as playerRepository from '../repositories/player.repository.js';

// Upload da foto para o Supabase Storage (bucket público `avatars`, sobrescreve por jogador).
export async function uploadPlayerAvatar(playerId: string, file: Express.Multer.File | undefined) {
  const player = await playerRepository.findById(playerId);
  if (!player) {
    throw new NotFoundError('Jogador não encontrado');
  }

  if (!file) {
    throw new BadRequestError('Envie a imagem no campo "file"');
  }
  if (file.size > AVATAR_MAX_BYTES) {
    throw new BadRequestError('A imagem deve ter no máximo 2 MB.');
  }

  // Validação back-end: assinatura de bytes manda, não o mimetype do cliente.
  const imageType = sniffImageType(file.buffer);
  if (!imageType) {
    throw new BadRequestError('Use uma imagem JPG, PNG ou WEBP.');
  }

  const bucket = process.env.SUPABASE_AVATARS_BUCKET ?? 'avatars';
  const path = `${playerId}/avatar.${extensionForImageType(imageType)}`;

  const supabase = getSupabaseAdmin();
  const { error } = await supabase.storage.from(bucket).upload(path, file.buffer, {
    contentType: imageType,
    upsert: true,
  });
  if (error) {
    console.error('[api] falha no upload do avatar', error);
    throw new AppError(500, 'Falha ao enviar a imagem para o Storage');
  }

  const { data: publicUrl } = supabase.storage.from(bucket).getPublicUrl(path);
  return playerRepository.update(playerId, { avatarUrl: publicUrl.publicUrl });
}

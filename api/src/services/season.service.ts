import type { Season } from '@prisma/client';
import { NotFoundError } from '../lib/errors.js';
import * as seasonRepository from '../repositories/season.repository.js';
import { resolveGroup } from './group.service.js';

export function toSeasonDto(season: Season) {
  return {
    id: season.id,
    groupId: season.groupId,
    name: season.name,
    year: season.year,
    isActive: season.isActive,
  };
}

export async function resolveSeason(seasonId?: string): Promise<Season> {
  if (seasonId) {
    const season = await seasonRepository.findById(seasonId);
    if (!season) {
      throw new NotFoundError('Temporada não encontrada');
    }
    return season;
  }

  const group = await resolveGroup();
  const season = await seasonRepository.findActiveByGroup(group.id);
  if (!season) {
    throw new NotFoundError('Nenhuma temporada ativa para o grupo ativo');
  }
  return season;
}

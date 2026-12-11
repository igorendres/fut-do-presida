import { NotFoundError } from '../lib/errors.js';
import * as groupRepository from '../repositories/group.repository.js';
import type { CreateGroupInput, UpdateGroupInput, UpdateGroupTeamsInput } from '../schemas/group.schema.js';

export async function resolveGroup(groupId?: string) {
  if (groupId) {
    const group = await groupRepository.findById(groupId);
    if (!group) {
      throw new NotFoundError('Grupo não encontrado');
    }
    return group;
  }

  const activeGroup = await groupRepository.findActive();
  if (!activeGroup) {
    throw new NotFoundError('Nenhum grupo ativo. Ative um grupo primeiro.');
  }
  return activeGroup;
}

export function listGroups() {
  return groupRepository.findMany();
}

export async function getGroup(id: string) {
  const group = await groupRepository.findByIdWithDetails(id);
  if (!group) {
    throw new NotFoundError('Grupo não encontrado');
  }
  return group;
}

export async function getActiveGroup() {
  const group = await groupRepository.findActiveWithDetails();
  if (!group) {
    throw new NotFoundError('Nenhum grupo ativo');
  }
  return group;
}

export async function createGroup(input: CreateGroupInput) {
  const group = await groupRepository.create({
    name: input.name,
    logoUrl: input.logoUrl ?? null,
    primaryTeamName: input.primaryTeamName,
    primaryTeamColor: input.primaryTeamColor,
    primaryTeamLogoUrl: input.primaryTeamLogoUrl ?? null,
    secondaryTeamName: input.secondaryTeamName,
    secondaryTeamColor: input.secondaryTeamColor,
    secondaryTeamLogoUrl: input.secondaryTeamLogoUrl ?? null,
    isActive: input.isActive,
  });

  if (input.isActive) {
    await groupRepository.activate(group.id);
  }

  return group;
}

export async function updateGroup(id: string, input: UpdateGroupInput) {
  const group = await groupRepository.findById(id);
  if (!group) {
    throw new NotFoundError('Grupo não encontrado');
  }

  if (input.isActive === true) {
    return groupRepository.activate(id);
  }

  const { isActive: _isActive, ...data } = input;
  return groupRepository.update(id, data);
}

export async function updateGroupTeams(id: string, input: UpdateGroupTeamsInput) {
  const group = await groupRepository.findById(id);
  if (!group) {
    throw new NotFoundError('Grupo não encontrado');
  }

  return groupRepository.update(id, input);
}

export async function activateGroup(id: string) {
  const group = await groupRepository.findById(id);
  if (!group) {
    throw new NotFoundError('Grupo não encontrado');
  }

  return groupRepository.activate(id);
}

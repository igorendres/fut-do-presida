import type { Request, Response } from 'express';
import { idParamSchema } from '../schemas/common.js';
import { createGroupSchema, updateGroupSchema, updateGroupTeamsSchema } from '../schemas/group.schema.js';
import * as groupService from '../services/group.service.js';

export async function listGroups(_req: Request, res: Response) {
  const groups = await groupService.listGroups();
  res.json(groups);
}

export async function getActiveGroup(_req: Request, res: Response) {
  const group = await groupService.getActiveGroup();
  res.json(group);
}

export async function getGroup(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const group = await groupService.getGroup(id);
  res.json(group);
}

export async function createGroup(req: Request, res: Response) {
  const input = createGroupSchema.parse(req.body);
  const group = await groupService.createGroup(input);
  res.status(201).json(group);
}

export async function updateGroup(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const input = updateGroupSchema.parse(req.body);
  const group = await groupService.updateGroup(id, input);
  res.json(group);
}

export async function updateGroupTeams(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const input = updateGroupTeamsSchema.parse(req.body);
  const group = await groupService.updateGroupTeams(id, input);
  res.json(group);
}

export async function activateGroup(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const group = await groupService.activateGroup(id);
  res.json(group);
}

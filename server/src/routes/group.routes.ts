import { Router } from 'express';
import { requireAdmin } from '../lib/auth.js';
import {
  activateGroup,
  createGroup,
  getActiveGroup,
  getGroup,
  listGroups,
  updateGroup,
  updateGroupTeams,
} from '../controllers/group.controller.js';
import { listGroupBadges, updateGroupBadges } from '../controllers/badge.controller.js';

export const groupRoutes = Router();

groupRoutes.get('/', listGroups);
groupRoutes.post('/', requireAdmin, createGroup);
groupRoutes.get('/active', getActiveGroup);
groupRoutes.get('/:id', getGroup);
groupRoutes.patch('/:id', requireAdmin, updateGroup);
// Trocar de grupo é operação do PLAYER: fica sem requireAdmin.
groupRoutes.patch('/:id/activate', activateGroup);
groupRoutes.patch('/:id/teams', requireAdmin, updateGroupTeams);
groupRoutes.get('/:id/badges', listGroupBadges);
groupRoutes.put('/:id/badges', requireAdmin, updateGroupBadges);

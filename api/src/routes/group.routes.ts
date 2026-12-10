import { Router } from 'express';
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
groupRoutes.post('/', createGroup);
groupRoutes.get('/active', getActiveGroup);
groupRoutes.get('/:id', getGroup);
groupRoutes.patch('/:id', updateGroup);
groupRoutes.patch('/:id/activate', activateGroup);
groupRoutes.patch('/:id/teams', updateGroupTeams);
groupRoutes.get('/:id/badges', listGroupBadges);
groupRoutes.put('/:id/badges', updateGroupBadges);

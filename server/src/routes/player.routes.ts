import { Router } from 'express';
import {
  createPlayer,
  deletePlayer,
  getPlayer,
  listPlayers,
  updatePlayer,
  updatePlayerProfile,
} from '../controllers/player.controller.js';

export const playerRoutes = Router();

playerRoutes.get('/', listPlayers);
playerRoutes.post('/', createPlayer);
playerRoutes.get('/:id', getPlayer);
playerRoutes.patch('/:id', updatePlayer);
playerRoutes.patch('/:id/profile', updatePlayerProfile);
playerRoutes.delete('/:id', deletePlayer);

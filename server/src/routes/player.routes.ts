import { Router } from 'express';
import multer from 'multer';
import { requireAdmin, requireAuth, requireOwnPlayer } from '../lib/auth.js';
import { BadRequestError } from '../lib/errors.js';
import { AVATAR_MAX_BYTES } from '../lib/image.js';
import {
  createPlayer,
  deletePlayer,
  getPlayer,
  listPlayers,
  updatePlayer,
  updatePlayerProfile,
  uploadPlayerAvatar,
} from '../controllers/player.controller.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: AVATAR_MAX_BYTES, files: 1 },
  fileFilter: (_req, file, callback) => {
    const accepted = ['image/jpeg', 'image/png', 'image/webp'];
    if (!accepted.includes(file.mimetype)) {
      callback(new BadRequestError('Use uma imagem JPG, PNG ou WEBP.'));
      return;
    }
    callback(null, true);
  },
});

export const playerRoutes = Router();

playerRoutes.get('/', listPlayers);
playerRoutes.post('/', requireAdmin, createPlayer);
playerRoutes.get('/:id', getPlayer);
playerRoutes.patch('/:id', requireAdmin, updatePlayer);
playerRoutes.patch('/:id/profile', requireAuth, requireOwnPlayer, updatePlayerProfile);
playerRoutes.post('/:id/avatar', requireAuth, requireOwnPlayer, upload.single('file'), uploadPlayerAvatar);
playerRoutes.delete('/:id', requireAdmin, deletePlayer);

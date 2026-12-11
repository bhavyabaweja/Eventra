import { Router } from 'express';
import { parseWith } from '../../shared/validation.js';
import { loginSchema, registerSchema } from './auth.schemas.js';
import type { AuthService } from './auth.service.js';

/** HTTP routes for authentication. Handlers only translate HTTP to service calls and back. */
export function createAuthRouter(authService: AuthService): Router {
  const router = Router();

  router.post('/register', async (req, res) => {
    const input = parseWith(registerSchema, req.body);
    const user = await authService.register(input);
    res.status(201).json({ user });
  });

  router.post('/login', async (req, res) => {
    const input = parseWith(loginSchema, req.body);
    const result = await authService.login(input);
    res.status(200).json(result);
  });

  return router;
}

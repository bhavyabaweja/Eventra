import express, { type Express } from 'express';

/**
 * Builds the Express application without starting an HTTP server,
 * so tests can exercise it directly through Supertest.
 */
export function createApp(): Express {
  return express();
}

import express from 'express';
import { todayRouter } from './today.js';
import { collectionsRouter } from './collections.js';

export const apiRouter = express.Router();

apiRouter.use(todayRouter);
apiRouter.use(collectionsRouter);

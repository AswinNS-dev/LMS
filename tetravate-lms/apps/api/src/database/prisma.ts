import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

declare global {
  // eslint-disable-next-line no-var
  var prisma: PrismaClient | undefined;
}

let prisma: PrismaClient;

try {
  prisma = global.prisma || new PrismaClient();
  if (process.env.NODE_ENV !== 'production') {
    global.prisma = prisma;
  }
} catch (err) {
  logger.warn('PrismaClient could not be initialized immediately. Will retry on demand.', err);
  prisma = new PrismaClient();
}

export default prisma;

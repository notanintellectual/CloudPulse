import { z } from 'zod';
import { isSafeHttpUrl } from '../utils/urlSafety.js';

const httpUrlSchema = z
  .string()
  .trim()
  .url('Please provide a valid URL')
  .refine(isSafeHttpUrl, { message: 'URL must use http:// or https://' });

export const createMonitorSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
    url: httpUrlSchema,
    method: z.enum(['GET', 'HEAD']).optional().default('GET'),
    expectedStatus: z.coerce.number().int().min(100).max(599).optional().default(200),
    timeoutMs: z.coerce.number().int().min(1000).max(15000).optional().default(5000),
    degradedThresholdMs: z.coerce.number().int().min(200).max(10000).optional().default(1500),
    failureThreshold: z.coerce.number().int().min(1).max(5).optional().default(2),
    isActive: z.boolean().optional().default(true),
  }),
});

export const updateMonitorSchema = z.object({
  body: z
    .object({
      name: z.string().trim().min(2).max(80).optional(),
      url: httpUrlSchema.optional(),
      method: z.enum(['GET', 'HEAD']).optional(),
      expectedStatus: z.coerce.number().int().min(100).max(599).optional(),
      timeoutMs: z.coerce.number().int().min(1000).max(15000).optional(),
      degradedThresholdMs: z.coerce.number().int().min(200).max(10000).optional(),
      failureThreshold: z.coerce.number().int().min(1).max(5).optional(),
      isActive: z.boolean().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update',
    }),
});

export const listMonitorsQuerySchema = z.object({
  query: z.object({
    status: z.enum(['PENDING', 'UP', 'DEGRADED', 'DOWN']).optional(),
  }),
});

export const monitorDetailQuerySchema = z.object({
  query: z.object({
    limit: z.coerce.number().int().min(1).max(200).optional().default(50),
  }),
});

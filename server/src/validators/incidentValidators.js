import { z } from 'zod';

export const listIncidentsQuerySchema = z.object({
  query: z.object({
    status: z.enum(['OPEN', 'ACKNOWLEDGED', 'RESOLVED']).optional(),
  }),
});

export const updateIncidentSchema = z.object({
  body: z
    .object({
      status: z.enum(['ACKNOWLEDGED', 'RESOLVED']).optional(),
      resolutionNote: z.string().trim().max(500).optional(),
    })
    .refine((data) => data.status !== undefined || data.resolutionNote !== undefined, {
      message: 'Provide status or resolutionNote to update',
    }),
});

export const simulatorModeSchema = z.object({
  body: z.object({
    mode: z.enum(['healthy', 'slow', 'down']),
    delayMs: z.coerce.number().int().min(200).max(15000).optional(),
  }),
});

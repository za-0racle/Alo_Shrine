import { z } from 'zod';

export const contactSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(40).optional().default(''),
  service: z.enum(['Website Development', 'Data Analytics', 'Training', 'Robotics / IoT', 'Graphic Design', 'Digital Services', 'Business Consultation', 'Other']),
  message: z.string().trim().min(20).max(5000),
});
export const postSlugSchema = z.string().max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

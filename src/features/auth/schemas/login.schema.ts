import { z } from "zod";

export const loginSchema = z.object({
  identifier: z.string().min(1, "NIP/NIS wajib diisi"),
  password: z.string().min(1, "Password wajib diisi"),
  rememberMe: z.boolean().optional().default(false),
});

export type LoginFormInput = z.input<typeof loginSchema>;
export type LoginFormValues = z.output<typeof loginSchema>;
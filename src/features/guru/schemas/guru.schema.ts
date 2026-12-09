import { z } from "zod";

export const GuruFormSchema = z.object({
  nip: z.string().min(1, "NIP wajib diisi").max(13, "NIP maksimal 13 karakter"),
  nama: z.string().min(1, "Nama wajib diisi"),
  program: z.string().min(1, "Pilih program"),
  phone: z.string().optional(),
  isBadal: z.boolean().optional(),
});

export type GuruFormValues = z.infer<typeof GuruFormSchema>;

export const GuruBadalFormSchema = z.object({
  nip: z.string().min(1, "NIP wajib diisi").max(20, "NIP maksimal 20 karakter"),
  nama: z.string().min(1, "Nama wajib diisi"),
  program: z.enum(["R", "T"], {
    message: "Pilih program (Reguler atau Takhassus)",
  }),
  phone: z.string().optional(),
  isBadal: z.boolean(),
});

export type GuruBadalFormValues = z.infer<typeof GuruBadalFormSchema>;

export const GuruBadalAssignSchema = z.object({
  sourceGuruId: z.string().min(1, "Pilih guru pengajar"),
  nip: z.string().min(1, "NIP wajib diisi").max(20, "NIP maksimal 20 karakter"),
  nama: z.string().min(1, "Nama wajib diisi"),
  program: z.enum(["R", "T"], {
    message: "Pilih program (Reguler atau Takhassus)",
  }),
  phone: z.string().optional(),
  parentGuruId: z.string().optional(),
  isBadal: z.boolean(),
});

export type GuruBadalAssignValues = z.infer<typeof GuruBadalAssignSchema>;

import { z } from "zod";

export const adminLoginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

export type AdminLoginValues = z.infer<typeof adminLoginSchema>;

export const emptyAdminLoginValues: AdminLoginValues = { email: "", password: "" };

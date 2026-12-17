import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({ message: "Enter a valid email address" })),
  password: z.string().min(1, "Password is required").max(200),
});
export type LoginValues = z.output<typeof loginSchema>;

export const profileSchema = z.object({
  full_name: z.string().trim().min(1, "Name is required").max(120, "Name must be 120 characters or fewer"),
});
export type ProfileValues = z.output<typeof profileSchema>;

import { z } from "zod";

/**
 * Public environment, validated once at module load. A missing or malformed
 * value fails fast with a readable message instead of a cryptic runtime error.
 * `NEXT_PUBLIC_*` values must be referenced literally so Next.js can inline them.
 */
const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url({ message: "NEXT_PUBLIC_SUPABASE_URL must be a valid URL" }),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(20, "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is missing"),
});

const parsed = publicEnvSchema.safeParse({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
});

if (!parsed.success) {
  const issues = parsed.error.issues.map((i) => `  - ${i.message}`).join("\n");
  throw new Error(`Invalid environment configuration:\n${issues}\nCopy .env.example to .env.local and fill it in.`);
}

export const env = parsed.data;

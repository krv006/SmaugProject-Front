import { z } from "zod";
import { Role, type UserOut, type UserUpdate } from "@/shared/api";

export const name = z.string().trim().min(1).max(200);
export const password = z.string().refine((value) => {
  const length = Array.from(value).length;
  return length >= 10 && length <= 128;
});
export const create = z.object({
  full_name: name,
  email: z.email(),
  role: z.enum(Role),
  password,
});
export const edit = create.pick({ full_name: true, role: true });
export const reset = create.pick({ password: true });

export function updatePayload(
  user: Pick<UserOut, "full_name" | "role">,
  fields: z.infer<typeof edit>,
): UserUpdate {
  return {
    ...(fields.full_name !== user.full_name
      ? { full_name: fields.full_name }
      : {}),
    ...(fields.role !== user.role ? { role: fields.role } : {}),
  };
}

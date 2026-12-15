import { expect, test } from "vitest";
import { create, password, updatePayload } from "./user-model";

test("validates contract password length using Unicode code points", () => {
  for (const length of [10, 128])
    expect(password.safeParse("😀".repeat(length)).success).toBe(true);
  for (const length of [9, 129])
    expect(password.safeParse("😀".repeat(length)).success).toBe(false);
});

test("checks identity and organization role", () => {
  const valid = {
    full_name: " Test User ",
    email: "user@example.test",
    role: "analyst",
    password: "x".repeat(10),
  };
  expect(create.parse(valid).full_name).toBe("Test User");
  expect(create.safeParse({ ...valid, email: "invalid" }).success).toBe(false);
  expect(create.safeParse({ ...valid, role: "custom" }).success).toBe(false);
});

test("sends only changed metadata without credentials", () => {
  const user = { full_name: "Test User", role: "viewer" } as const;
  expect(updatePayload(user, user)).toEqual({});
  expect(updatePayload(user, { ...user, role: "analyst" })).toEqual({
    role: "analyst",
  });
});

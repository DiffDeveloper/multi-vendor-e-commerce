import assert from "node:assert/strict";
import { test } from "node:test";
import { ConflictException } from "@nestjs/common";
import { AuthService } from "../src/modules/auth/auth.service";

test("register rejects duplicate email", async () => {
  const service = new AuthService(
    {
      signAsync: async () => "token",
      verifyAsync: async () => ({ sub: "id", roles: ["CUSTOMER"], tokenType: "refresh" })
    } as never,
    {
      get: (_key: string, fallback: string) => fallback
    } as never,
    {
      findByEmailWithRoles: async () => ({ id: "user-id" })
    } as never,
    {
      createRefreshToken: async () => undefined,
      findValidRefreshToken: async () => null,
      revokeRefreshToken: async () => undefined,
      revokeRefreshTokenByHash: async () => undefined
    } as never
  );

  await assert.rejects(
    async () => {
      await service.register(
        {
          email: "existing@example.com",
          name: "Existing User",
          password: "password123"
        },
        {}
      );
    },
    (error: unknown) => {
      assert.ok(error instanceof ConflictException);
      return true;
    }
  );
});

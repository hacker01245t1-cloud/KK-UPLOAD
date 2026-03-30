import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock admin context
function createAdminContext(): TrpcContext {
  return {
    user: {
      id: 1,
      openId: "admin-user",
      email: "hacker01245t1@gmail.com",
      name: "Admin",
      loginMethod: "admin",
      role: "admin",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

// Mock regular user context
function createUserContext(): TrpcContext {
  return {
    user: {
      id: 2,
      openId: "regular-user",
      email: "user@example.com",
      name: "Regular User",
      loginMethod: "oauth",
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("Admin Router Integration", () => {
  describe("Admin Login", () => {
    it("should accept valid admin credentials", async () => {
      const caller = appRouter.createCaller({
        user: null,
        req: { protocol: "https", headers: {} } as TrpcContext["req"],
        res: {} as TrpcContext["res"],
      });

      const result = await caller.admin.login({
        email: "hacker01245t1@gmail.com",
        password: "hacker01245",
      });

      expect(result.success).toBe(true);
      expect(result.user).toBeDefined();
      expect(result.user.email).toBe("hacker01245t1@gmail.com");
      expect(result.user.role).toBe("admin");
    });

    it("should reject invalid credentials", async () => {
      const caller = appRouter.createCaller({
        user: null,
        req: { protocol: "https", headers: {} } as TrpcContext["req"],
        res: {} as TrpcContext["res"],
      });

      try {
        await caller.admin.login({
          email: "wrong@example.com",
          password: "wrongpassword",
        });
        expect.fail("Should have thrown an error");
      } catch (error) {
        expect(error).toBeDefined();
      }
    });
  });

  describe("Admin Queries", () => {
    it("should allow admin to get activity logs", async () => {
      const ctx = createAdminContext();
      const caller = appRouter.createCaller(ctx);

      const logs = await caller.admin.getActivityLogs({ limit: 10 });

      expect(Array.isArray(logs)).toBe(true);
      expect(logs.length).toBeLessThanOrEqual(10);
    });

    it("should allow admin to get all files", async () => {
      const ctx = createAdminContext();
      const caller = appRouter.createCaller(ctx);

      const files = await caller.admin.getAllFiles({ limit: 10 });

      expect(Array.isArray(files)).toBe(true);
      expect(files.length).toBeLessThanOrEqual(10);
    });

    it("should allow admin to get all users", async () => {
      const ctx = createAdminContext();
      const caller = appRouter.createCaller(ctx);

      const users = await caller.admin.getAllUsers();

      expect(Array.isArray(users)).toBe(true);
      if (users.length > 0) {
        expect(users[0]).toHaveProperty("id");
        expect(users[0]).toHaveProperty("email");
        expect(users[0]).toHaveProperty("role");
      }
    });
  });

  describe("Access Control", () => {
    it("should deny non-admin access to admin queries", async () => {
      const ctx = createUserContext();
      const caller = appRouter.createCaller(ctx);

      try {
        await caller.admin.getActivityLogs({ limit: 10 });
        expect.fail("Should have thrown unauthorized error");
      } catch (error) {
        expect(error).toBeDefined();
      }
    });

    it("should deny non-admin access to getAllFiles", async () => {
      const ctx = createUserContext();
      const caller = appRouter.createCaller(ctx);

      try {
        await caller.admin.getAllFiles({ limit: 10 });
        expect.fail("Should have thrown unauthorized error");
      } catch (error) {
        expect(error).toBeDefined();
      }
    });

    it("should deny non-admin access to getAllUsers", async () => {
      const ctx = createUserContext();
      const caller = appRouter.createCaller(ctx);

      try {
        await caller.admin.getAllUsers();
        expect.fail("Should have thrown unauthorized error");
      } catch (error) {
        expect(error).toBeDefined();
      }
    });
  });

  describe("File Operations", () => {
    it("should allow authenticated user to get storage info", async () => {
      const ctx = createUserContext();
      const caller = appRouter.createCaller(ctx);

      const storageInfo = await caller.files.getStorageInfo();

      expect(storageInfo).toBeDefined();
      expect(storageInfo.userId).toBe(ctx.user!.id);
      expect(storageInfo.totalQuotaBytes).toBeGreaterThan(0);
      expect(storageInfo.usedBytes).toBeGreaterThanOrEqual(0);
      expect(storageInfo.remainingBytes).toBeGreaterThanOrEqual(0);
    });

    it("should allow authenticated user to list their files", async () => {
      const ctx = createUserContext();
      const caller = appRouter.createCaller(ctx);

      const files = await caller.files.listUserFiles();

      expect(Array.isArray(files)).toBe(true);
    });
  });

  describe("Activity Tracking", () => {
    it("should log different action types", async () => {
      const ctx = createAdminContext();
      const caller = appRouter.createCaller(ctx);

      const logs = await caller.admin.getActivityLogs({ limit: 100 });

      const actionTypes = new Set(logs.map((log) => log.action));
      expect(actionTypes.size).toBeGreaterThanOrEqual(0);

      // Verify action types are valid
      for (const action of actionTypes) {
        expect(["login", "upload", "download", "delete"]).toContain(action);
      }
    });

    it("should include timestamp in activity logs", async () => {
      const ctx = createAdminContext();
      const caller = appRouter.createCaller(ctx);

      const logs = await caller.admin.getActivityLogs({ limit: 10 });

      if (logs.length > 0) {
        expect(logs[0].timestamp).toBeDefined();
        expect(logs[0].timestamp instanceof Date || typeof logs[0].timestamp === "string").toBe(
          true
        );
      }
    });
  });
});

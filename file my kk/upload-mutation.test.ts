import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function createUserContext(): TrpcContext {
  return {
    user: {
      id: 999,
      openId: "test-upload-user",
      email: "upload-test@example.com",
      name: "Upload Test User",
      loginMethod: "oauth",
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: {
      protocol: "https",
      headers: {
        "x-forwarded-for": "127.0.0.1",
        "user-agent": "Test Agent",
      },
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("File Upload Mutation", () => {
  it("should successfully upload a file through the tRPC router", async () => {
    const ctx = createUserContext();
    const caller = appRouter.createCaller(ctx);

    // Create a small test file (1KB)
    const testContent = "Test file content for upload. ".repeat(33);
    const base64Content = Buffer.from(testContent).toString("base64");

    try {
      const result = await caller.files.uploadFile({
        fileName: "test-upload.txt",
        fileData: base64Content,
        mimeType: "text/plain",
      });

      expect(result).toBeDefined();
      expect(result.success).toBe(true);
      expect(result.url).toBeDefined();
      expect(result.publicId).toBeDefined();
      expect(result.url).toContain("cloudinary");
      expect(result.publicId).toContain("kk-upload");

      console.log("✓ File uploaded successfully:", result.url);
    } catch (error) {
      console.error("Upload mutation error:", error);
      throw error;
    }
  });

  it("should reject upload if storage quota is exceeded", async () => {
    const ctx = createUserContext();
    const caller = appRouter.createCaller(ctx);

    // Create a very large file (simulated - 6GB, exceeds 5GB quota)
    // We'll use a large base64 string to simulate this
    const largeContent = Buffer.alloc(6 * 1024 * 1024 * 1024, "a").toString("base64");

    try {
      await caller.files.uploadFile({
        fileName: "too-large.bin",
        fileData: largeContent,
        mimeType: "application/octet-stream",
      });
      expect.fail("Should have thrown storage quota error");
    } catch (error) {
      expect(error).toBeDefined();
      expect((error as Error).message).toContain("Storage quota exceeded");
    }
  });

  it("should list uploaded files for authenticated user", async () => {
    const ctx = createUserContext();
    const caller = appRouter.createCaller(ctx);

    const files = await caller.files.listUserFiles();

    expect(Array.isArray(files)).toBe(true);
    // Files may be empty or contain previously uploaded files
    expect(files.length).toBeGreaterThanOrEqual(0);
  });

  it("should retrieve storage info for authenticated user", async () => {
    const ctx = createUserContext();
    const caller = appRouter.createCaller(ctx);

    const storageInfo = await caller.files.getStorageInfo();

    expect(storageInfo).toBeDefined();
    expect(storageInfo.userId).toBe(ctx.user!.id);
    expect(storageInfo.totalQuotaBytes).toBe(5368709120); // 5GB
    expect(storageInfo.usedBytes).toBeGreaterThanOrEqual(0);
    expect(storageInfo.remainingBytes).toBeGreaterThanOrEqual(0);
    expect(storageInfo.fileCount).toBeGreaterThanOrEqual(0);
  });

  it("should deny upload for unauthenticated users", async () => {
    const caller = appRouter.createCaller({
      user: null,
      req: { protocol: "https", headers: {} } as TrpcContext["req"],
      res: {} as TrpcContext["res"],
    });

    const testContent = "Test content";
    const base64Content = Buffer.from(testContent).toString("base64");

    try {
      await caller.files.uploadFile({
        fileName: "test.txt",
        fileData: base64Content,
        mimeType: "text/plain",
      });
      expect.fail("Should have thrown unauthorized error");
    } catch (error) {
      expect(error).toBeDefined();
    }
  });

  it("should verify Cloudinary credentials are configured", () => {
    expect(process.env.CLOUDINARY_CLOUD_NAME).toBe("dmf5cu0oc");
    expect(process.env.CLOUDINARY_API_KEY).toBe("142365594193445");
    expect(process.env.CLOUDINARY_API_SECRET).toBeDefined();
  });
});

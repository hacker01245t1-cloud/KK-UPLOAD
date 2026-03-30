import { describe, expect, it, beforeEach } from "vitest";
import {
  createFile,
  getUserFiles,
  logActivity,
  getStorageQuotaInfo,
  updateStorageQuotaUsed,
  getOrCreateStorageQuota,
  getAllActivityLogs,
  getAllFiles,
  deleteFile,
  getFileById,
} from "./db-helpers";

describe("File Management Features", () => {
  describe("Storage Quota", () => {
    it("should create default storage quota for new user", async () => {
      const userId = Math.floor(Math.random() * 10000);
      const quota = await getOrCreateStorageQuota(userId);

      expect(quota).toBeDefined();
      expect(quota.userId).toBe(userId);
      expect(quota.totalQuotaBytes).toBe(5368709120); // 5GB
      expect(quota.usedBytes).toBe(0);
    });

    it("should calculate storage info correctly", async () => {
      const userId = Math.floor(Math.random() * 10000);
      const storageInfo = await getStorageQuotaInfo(userId);

      expect(storageInfo).toBeDefined();
      expect(storageInfo.userId).toBe(userId);
      expect(storageInfo.totalQuotaBytes).toBeGreaterThan(0);
      expect(storageInfo.usedBytes).toBeGreaterThanOrEqual(0);
      expect(storageInfo.remainingBytes).toBeGreaterThanOrEqual(0);
      expect(storageInfo.fileCount).toBeGreaterThanOrEqual(0);
    });

    it("should ensure remaining bytes never exceeds total quota", async () => {
      const userId = Math.floor(Math.random() * 10000);
      const storageInfo = await getStorageQuotaInfo(userId);

      expect(storageInfo.usedBytes + storageInfo.remainingBytes).toBeLessThanOrEqual(
        storageInfo.totalQuotaBytes
      );
    });
  });

  describe("Activity Logging", () => {
    it("should log activity with all required fields", async () => {
      const userId = Math.floor(Math.random() * 10000);
      const timestamp = new Date();

      await logActivity({
        userId,
        action: "upload",
        description: "Test file upload",
        ipAddress: "127.0.0.1",
        userAgent: "Test Agent",
      });

      const logs = await getAllActivityLogs(10);
      expect(logs.length).toBeGreaterThan(0);

      const recentLog = logs[0];
      expect(recentLog).toBeDefined();
      expect(recentLog.action).toBe("upload");
      expect(recentLog.description).toContain("Test file upload");
    });

    it("should retrieve activity logs in reverse chronological order", async () => {
      const logs = await getAllActivityLogs(10);

      if (logs.length > 1) {
        for (let i = 0; i < logs.length - 1; i++) {
          const current = new Date(logs[i].timestamp).getTime();
          const next = new Date(logs[i + 1].timestamp).getTime();
          expect(current).toBeGreaterThanOrEqual(next);
        }
      }
    });

    it("should support different action types", async () => {
      const userId = Math.floor(Math.random() * 10000);
      const actions = ["login", "upload", "download", "delete"];

      for (const action of actions) {
        await logActivity({
          userId,
          action,
          description: `Test ${action}`,
        });
      }

      const logs = await getAllActivityLogs(100);
      const testLogs = logs.filter((log) => log.userId === userId);

      expect(testLogs.length).toBeGreaterThanOrEqual(actions.length);
    });
  });

  describe("Upload Progress", () => {
    it("should ensure progress percentage never exceeds 100%", () => {
      // Simulate progress calculation
      const calculateProgress = (loaded: number, total: number): number => {
        return Math.min(100, (loaded / total) * 100);
      };

      expect(calculateProgress(50, 100)).toBe(50);
      expect(calculateProgress(100, 100)).toBe(100);
      expect(calculateProgress(150, 100)).toBe(100); // Should be capped at 100
      expect(calculateProgress(200, 100)).toBe(100); // Should be capped at 100
    });

    it("should handle edge cases for progress calculation", () => {
      const calculateProgress = (loaded: number, total: number): number => {
        if (total === 0) return 100;
        return Math.min(100, (loaded / total) * 100);
      };

      expect(calculateProgress(0, 100)).toBe(0);
      expect(calculateProgress(0, 0)).toBe(100);
      expect(calculateProgress(1, 1)).toBe(100);
    });
  });

  describe("File Operations", () => {
    it("should create file record with required fields", async () => {
      const userId = Math.floor(Math.random() * 10000);
      const fileData = {
        userId,
        fileName: "test.txt",
        fileSize: 1024,
        mimeType: "text/plain",
        cloudinaryUrl: "https://example.com/test.txt",
        cloudinaryPublicId: "test-public-id",
      };

      await createFile(fileData);
      const files = await getUserFiles(userId);

      expect(files.length).toBeGreaterThan(0);
      const createdFile = files.find((f) => f.fileName === "test.txt");
      expect(createdFile).toBeDefined();
      expect(createdFile?.fileSize).toBe(1024);
    });

    it("should retrieve user files in reverse chronological order", async () => {
      const userId = Math.floor(Math.random() * 10000);
      const files = await getUserFiles(userId);

      if (files.length > 1) {
        for (let i = 0; i < files.length - 1; i++) {
          const current = new Date(files[i].uploadedAt).getTime();
          const next = new Date(files[i + 1].uploadedAt).getTime();
          expect(current).toBeGreaterThanOrEqual(next);
        }
      }
    });
  });

  describe("Admin Queries", () => {
    it("should retrieve all activity logs", async () => {
      const logs = await getAllActivityLogs(100);

      expect(Array.isArray(logs)).toBe(true);
      expect(logs.length).toBeGreaterThanOrEqual(0);

      if (logs.length > 0) {
        expect(logs[0]).toHaveProperty("userId");
        expect(logs[0]).toHaveProperty("action");
        expect(logs[0]).toHaveProperty("timestamp");
      }
    });

    it("should retrieve all files", async () => {
      const files = await getAllFiles(100);

      expect(Array.isArray(files)).toBe(true);
      expect(files.length).toBeGreaterThanOrEqual(0);

      if (files.length > 0) {
        expect(files[0]).toHaveProperty("userId");
        expect(files[0]).toHaveProperty("fileName");
        expect(files[0]).toHaveProperty("fileSize");
        expect(files[0]).toHaveProperty("cloudinaryUrl");
      }
    });

    it("should respect limit parameter in queries", async () => {
      const logsLimit5 = await getAllActivityLogs(5);
      const logsLimit10 = await getAllActivityLogs(10);

      expect(logsLimit5.length).toBeLessThanOrEqual(5);
      expect(logsLimit10.length).toBeLessThanOrEqual(10);
    });
  });

  describe("Cloudinary Integration", () => {
    it("should validate Cloudinary credentials are configured", () => {
      expect(process.env.CLOUDINARY_CLOUD_NAME).toBeDefined();
      expect(process.env.CLOUDINARY_API_KEY).toBeDefined();
      expect(process.env.CLOUDINARY_API_SECRET).toBeDefined();
      expect(process.env.CLOUDINARY_CLOUD_NAME).toBe("dmf5cu0oc");
    });

    it("should have admin credentials configured", () => {
      expect(process.env.ADMIN_EMAIL).toBeDefined();
      expect(process.env.ADMIN_PASSWORD).toBeDefined();
      expect(process.env.ADMIN_EMAIL).toBe("hacker01245t1@gmail.com");
      expect(process.env.ADMIN_PASSWORD).toBe("hacker01245");
    });
  });
});

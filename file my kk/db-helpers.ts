import { eq, desc, and } from "drizzle-orm";
import { getDb } from "./db";
import { files, activityLogs, storageQuotas, InsertFile, InsertActivityLog, InsertStorageQuota } from "../drizzle/schema";

/**
 * Create a new file record
 */
export async function createFile(fileData: InsertFile) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(files).values(fileData);
  return result;
}

/**
 * Get all files for a user
 */
export async function getUserFiles(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db
    .select()
    .from(files)
    .where(eq(files.userId, userId))
    .orderBy(desc(files.uploadedAt));
}

/**
 * Get a specific file by ID
 */
export async function getFileById(fileId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db
    .select()
    .from(files)
    .where(eq(files.id, fileId))
    .limit(1);

  return result[0] || null;
}

/**
 * Delete a file record
 */
export async function deleteFile(fileId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.delete(files).where(eq(files.id, fileId));
}

/**
 * Log an activity
 */
export async function logActivity(activityData: InsertActivityLog) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(activityLogs).values(activityData);
}

/**
 * Get user activity logs
 */
export async function getUserActivityLogs(userId: number, limit: number = 50) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db
    .select()
    .from(activityLogs)
    .where(eq(activityLogs.userId, userId))
    .orderBy(desc(activityLogs.timestamp))
    .limit(limit);
}

/**
 * Get all activity logs (for admin)
 */
export async function getAllActivityLogs(limit: number = 100) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db
    .select()
    .from(activityLogs)
    .orderBy(desc(activityLogs.timestamp))
    .limit(limit);
}

/**
 * Get or create storage quota for a user
 */
export async function getOrCreateStorageQuota(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  let quota = await db
    .select()
    .from(storageQuotas)
    .where(eq(storageQuotas.userId, userId))
    .limit(1);

  if (quota.length === 0) {
    // Create default quota (5GB)
    await db.insert(storageQuotas).values({
      userId,
      totalQuotaBytes: 5368709120, // 5GB
      usedBytes: 0,
    });

    quota = await db
      .select()
      .from(storageQuotas)
      .where(eq(storageQuotas.userId, userId))
      .limit(1);
  }

  return quota[0];
}

/**
 * Update storage quota used bytes
 */
export async function updateStorageQuotaUsed(userId: number, additionalBytes: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const quota = await getOrCreateStorageQuota(userId);
  const newUsedBytes = Math.max(0, (quota.usedBytes || 0) + additionalBytes);

  return await db
    .update(storageQuotas)
    .set({ usedBytes: newUsedBytes })
    .where(eq(storageQuotas.userId, userId));
}

/**
 * Get storage quota info
 */
export async function getStorageQuotaInfo(userId: number) {
  const quota = await getOrCreateStorageQuota(userId);
  const userFiles = await getUserFiles(userId);

  const totalSize = userFiles.reduce((sum, file) => sum + (file.fileSize || 0), 0);

  return {
    userId,
    totalQuotaBytes: quota.totalQuotaBytes || 5368709120,
    usedBytes: totalSize,
    remainingBytes: Math.max(0, (quota.totalQuotaBytes || 5368709120) - totalSize),
    fileCount: userFiles.length,
  };
}

/**
 * Get all files (for admin)
 */
export async function getAllFiles(limit: number = 100) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db
    .select()
    .from(files)
    .orderBy(desc(files.uploadedAt))
    .limit(limit);
}

/**
 * Get all users with file counts and storage info
 */
export async function getAllUsersWithStats() {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const allFiles = await db.select().from(files);
  const allQuotas = await db.select().from(storageQuotas);

  // Group files by userId
  const filesByUser = new Map<number, typeof files.$inferSelect[]>();
  allFiles.forEach((file) => {
    if (!filesByUser.has(file.userId)) {
      filesByUser.set(file.userId, []);
    }
    filesByUser.get(file.userId)!.push(file);
  });

  // Group quotas by userId
  const quotasByUser = new Map<number, typeof storageQuotas.$inferSelect>();
  allQuotas.forEach((quota) => {
    quotasByUser.set(quota.userId, quota);
  });

  return {
    filesByUser,
    quotasByUser,
  };
}

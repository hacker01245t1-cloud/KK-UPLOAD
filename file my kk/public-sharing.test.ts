import { describe, expect, it } from "vitest";
import { createFile, toggleFilePrivacy, getPublicFiles, getUserFiles, deleteFile } from "./db-helpers";
import { getOrCreateStorageQuota } from "./db-helpers";

describe("Public File Sharing", () => {
  it("should toggle file privacy from private to public", async () => {
    const userId = 9001;
    const fileData = {
      userId,
      fileName: "test-public-file.txt",
      fileSize: 1024,
      mimeType: "text/plain",
      cloudinaryUrl: "https://res.cloudinary.com/test/image/upload/test.txt",
      cloudinaryPublicId: "test-public-id-" + Date.now(),
      isPublic: false,
    };

    // Create file as private
    await createFile(fileData);

    // Get the file
    const userFiles = await getUserFiles(userId);
    const file = userFiles[0];
    expect(file.isPublic).toBe(false);

    // Toggle to public
    await toggleFilePrivacy(file.id, userId);

    // Verify it's now public
    const updatedFiles = await getUserFiles(userId);
    const updatedFile = updatedFiles[0];
    expect(updatedFile.isPublic).toBe(true);

    // Cleanup
    await deleteFile(file.id);
  });

  it("should toggle file privacy from public to private", async () => {
    const userId = 9002;
    const fileData = {
      userId,
      fileName: "test-private-file.txt",
      fileSize: 2048,
      mimeType: "text/plain",
      cloudinaryUrl: "https://res.cloudinary.com/test/image/upload/test2.txt",
      cloudinaryPublicId: "test-private-id-" + Date.now(),
      isPublic: true,
    };

    // Create file as public
    await createFile(fileData);

    // Get the file
    const userFiles = await getUserFiles(userId);
    const file = userFiles[0];
    expect(file.isPublic).toBe(true);

    // Toggle to private
    await toggleFilePrivacy(file.id, userId);

    // Verify it's now private
    const updatedFiles = await getUserFiles(userId);
    const updatedFile = updatedFiles[0];
    expect(updatedFile.isPublic).toBe(false);

    // Cleanup
    await deleteFile(file.id);
  });

  it("should retrieve only public files", async () => {
    const userId1 = 9003;
    const userId2 = 9004;

    // Create files for user 1
    const file1Data = {
      userId: userId1,
      fileName: "public-file-1.txt",
      fileSize: 1024,
      mimeType: "text/plain",
      cloudinaryUrl: "https://res.cloudinary.com/test/image/upload/file1.txt",
      cloudinaryPublicId: "file1-" + Date.now(),
      isPublic: true,
    };

    const file2Data = {
      userId: userId1,
      fileName: "private-file-1.txt",
      fileSize: 1024,
      mimeType: "text/plain",
      cloudinaryUrl: "https://res.cloudinary.com/test/image/upload/file2.txt",
      cloudinaryPublicId: "file2-" + Date.now(),
      isPublic: false,
    };

    // Create files for user 2
    const file3Data = {
      userId: userId2,
      fileName: "public-file-2.txt",
      fileSize: 1024,
      mimeType: "text/plain",
      cloudinaryUrl: "https://res.cloudinary.com/test/image/upload/file3.txt",
      cloudinaryPublicId: "file3-" + Date.now(),
      isPublic: true,
    };

    await createFile(file1Data);
    await createFile(file2Data);
    await createFile(file3Data);

    // Get public files
    const publicFiles = await getPublicFiles(100);

    // Should have at least 2 public files (file1 and file3)
    const publicFileNames = publicFiles.map(f => f.fileName);
    expect(publicFileNames).toContain("public-file-1.txt");
    expect(publicFileNames).toContain("public-file-2.txt");
    expect(publicFileNames).not.toContain("private-file-1.txt");

    // Cleanup
    const user1Files = await getUserFiles(userId1);
    const user2Files = await getUserFiles(userId2);
    for (const file of user1Files) {
      await deleteFile(file.id);
    }
    for (const file of user2Files) {
      await deleteFile(file.id);
    }
  });

  it("should prevent unauthorized users from toggling file privacy", async () => {
    const userId1 = 9005;
    const userId2 = 9006;

    const fileData = {
      userId: userId1,
      fileName: "unauthorized-test.txt",
      fileSize: 1024,
      mimeType: "text/plain",
      cloudinaryUrl: "https://res.cloudinary.com/test/image/upload/unauth.txt",
      cloudinaryPublicId: "unauth-" + Date.now(),
      isPublic: false,
    };

    await createFile(fileData);

    // Get the file
    const userFiles = await getUserFiles(userId1);
    const file = userFiles[0];

    // Try to toggle privacy as different user
    try {
      await toggleFilePrivacy(file.id, userId2);
      expect.fail("Should have thrown unauthorized error");
    } catch (error) {
      expect((error as Error).message).toBe("Unauthorized");
    }

    // Cleanup
    await deleteFile(file.id);
  });

  it("should handle public file limit parameter", async () => {
    const userId = 9007;

    // Create multiple public files
    const filePromises = Array.from({ length: 5 }, (_, i) =>
      createFile({
        userId,
        fileName: `limit-test-${i}.txt`,
        fileSize: 1024,
        mimeType: "text/plain",
        cloudinaryUrl: `https://res.cloudinary.com/test/image/upload/limit${i}.txt`,
        cloudinaryPublicId: `limit-${i}-${Date.now()}`,
        isPublic: true,
      })
    );

    await Promise.all(filePromises);

    // Get public files with limit of 3
    const publicFiles = await getPublicFiles(3);
    expect(publicFiles.length).toBeLessThanOrEqual(3);

    // Cleanup
    const userFiles = await getUserFiles(userId);
    for (const file of userFiles) {
      await deleteFile(file.id);
    }
  });
});

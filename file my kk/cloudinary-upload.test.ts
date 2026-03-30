import { describe, expect, it } from "vitest";
import { uploadToCloudinary, deleteFromCloudinary } from "./cloudinary-utils";

describe("Cloudinary Upload Integration", () => {
  it("should upload a file to Cloudinary and return URL and public ID", async () => {
    // Create a small test file (1KB text file)
    const testContent = "This is a test file for Cloudinary upload. ".repeat(25);
    const fileBuffer = Buffer.from(testContent, "utf-8");

    try {
      const result = await uploadToCloudinary(fileBuffer, "test-file.txt", 12345);

      expect(result).toBeDefined();
      expect(result.url).toBeDefined();
      expect(result.publicId).toBeDefined();
      expect(result.size).toBeGreaterThan(0);
      expect(result.url).toContain("cloudinary");
      expect(result.publicId).toContain("kk-upload");

      // Clean up - delete the uploaded file
      try {
        await deleteFromCloudinary(result.publicId);
      } catch (deleteError) {
        console.warn("Failed to delete test file:", deleteError);
      }
    } catch (error) {
      console.error("Upload test error:", error);
      throw error;
    }
  });

  it("should handle different file types", async () => {
    // Create a JSON file
    const jsonContent = JSON.stringify({ test: "data", timestamp: Date.now() });
    const fileBuffer = Buffer.from(jsonContent, "utf-8");

    try {
      const result = await uploadToCloudinary(fileBuffer, "test-file.json", 12346);

      expect(result).toBeDefined();
      expect(result.url).toBeDefined();
      expect(result.publicId).toBeDefined();
      expect(result.size).toBeGreaterThan(0);

      // Clean up
      try {
        await deleteFromCloudinary(result.publicId);
      } catch (deleteError) {
        console.warn("Failed to delete test file:", deleteError);
      }
    } catch (error) {
      console.error("File type test error:", error);
      throw error;
    }
  });

  it("should verify Cloudinary credentials are properly configured", () => {
    expect(process.env.CLOUDINARY_CLOUD_NAME).toBeDefined();
    expect(process.env.CLOUDINARY_API_KEY).toBeDefined();
    expect(process.env.CLOUDINARY_API_SECRET).toBeDefined();

    // Verify the cloud name is correct
    expect(process.env.CLOUDINARY_CLOUD_NAME).toBe("dmf5cu0oc");

    // Verify API key is set
    expect(process.env.CLOUDINARY_API_KEY).toBe("142365594193445");
  });
});

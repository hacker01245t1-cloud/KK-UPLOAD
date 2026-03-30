import { describe, expect, it } from "vitest";
import { v2 as cloudinary } from "cloudinary";
import { generateSignature } from "./cloudinary-utils";

describe("Cloudinary Integration", () => {
  it("should have all required environment variables", () => {
    expect(process.env.CLOUDINARY_CLOUD_NAME).toBeDefined();
    expect(process.env.CLOUDINARY_API_KEY).toBeDefined();
    expect(process.env.CLOUDINARY_API_SECRET).toBeDefined();
    expect(process.env.CLOUDINARY_CLOUD_NAME).toBe("dmf5cu0oc");
    expect(process.env.ADMIN_EMAIL).toBeDefined();
    expect(process.env.ADMIN_PASSWORD).toBeDefined();
  });

  it("should generate valid Cloudinary upload signature", () => {
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = generateSignature(timestamp);
    
    expect(signature).toBeDefined();
    expect(typeof signature).toBe("string");
    expect(signature.length).toBeGreaterThan(0);
  });
});

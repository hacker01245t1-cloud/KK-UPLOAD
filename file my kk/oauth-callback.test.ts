import { describe, expect, it, vi } from "vitest";
import { upsertUser, getUserByOpenId } from "./db";

describe("OAuth Callback Flow", () => {
  it("should successfully upsert a new user during OAuth callback", async () => {
    const testOpenId = `test-oauth-user-${Date.now()}`;
    
    const userData = {
      openId: testOpenId,
      name: "Test OAuth User",
      email: "oauth-test@example.com",
      loginMethod: "oauth",
      lastSignedIn: new Date(),
    };

    // Upsert the user (simulating OAuth callback)
    await upsertUser(userData);

    // Verify user was created
    const retrievedUser = await getUserByOpenId(testOpenId);
    
    expect(retrievedUser).toBeDefined();
    expect(retrievedUser?.openId).toBe(testOpenId);
    expect(retrievedUser?.name).toBe("Test OAuth User");
    expect(retrievedUser?.email).toBe("oauth-test@example.com");
    expect(retrievedUser?.loginMethod).toBe("oauth");
  });

  it("should update existing user on duplicate OAuth callback", async () => {
    const testOpenId = `test-oauth-update-${Date.now()}`;
    
    // First upsert
    await upsertUser({
      openId: testOpenId,
      name: "Original Name",
      email: "original@example.com",
      loginMethod: "oauth",
      lastSignedIn: new Date(),
    });

    // Second upsert with updated data
    const updatedTime = new Date();
    await upsertUser({
      openId: testOpenId,
      name: "Updated Name",
      email: "updated@example.com",
      loginMethod: "oauth",
      lastSignedIn: updatedTime,
    });

    // Verify user was updated
    const retrievedUser = await getUserByOpenId(testOpenId);
    
    expect(retrievedUser).toBeDefined();
    expect(retrievedUser?.openId).toBe(testOpenId);
    expect(retrievedUser?.name).toBe("Updated Name");
    expect(retrievedUser?.email).toBe("updated@example.com");
  });

  it("should handle OAuth user with minimal data", async () => {
    const testOpenId = `test-oauth-minimal-${Date.now()}`;
    
    await upsertUser({
      openId: testOpenId,
      lastSignedIn: new Date(),
    });

    const retrievedUser = await getUserByOpenId(testOpenId);
    
    expect(retrievedUser).toBeDefined();
    expect(retrievedUser?.openId).toBe(testOpenId);
    expect(retrievedUser?.name).toBeNull();
    expect(retrievedUser?.email).toBeNull();
  });

  it("should verify database is accessible for OAuth operations", async () => {
    const testOpenId = `test-oauth-db-check-${Date.now()}`;
    
    try {
      await upsertUser({
        openId: testOpenId,
        name: "DB Check User",
        email: "dbcheck@example.com",
        loginMethod: "oauth",
        lastSignedIn: new Date(),
      });

      const user = await getUserByOpenId(testOpenId);
      expect(user).toBeDefined();
    } catch (error) {
      console.error("Database error during OAuth test:", error);
      throw error;
    }
  });

  it("should handle rapid successive OAuth callbacks", async () => {
    const testOpenId = `test-oauth-rapid-${Date.now()}`;
    
    // Simulate rapid callbacks
    const promises = Array.from({ length: 3 }, (_, i) =>
      upsertUser({
        openId: testOpenId,
        name: `Rapid User ${i}`,
        email: `rapid${i}@example.com`,
        loginMethod: "oauth",
        lastSignedIn: new Date(),
      })
    );

    await Promise.all(promises);

    const retrievedUser = await getUserByOpenId(testOpenId);
    expect(retrievedUser).toBeDefined();
    expect(retrievedUser?.openId).toBe(testOpenId);
  });
});

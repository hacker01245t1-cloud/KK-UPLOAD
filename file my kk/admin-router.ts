import { z } from "zod";
import { publicProcedure, router, adminProcedure } from "./_core/trpc";
import { verifyAdminCredentials } from "./admin-auth";
import { getAllActivityLogs, getAllFiles } from "./db-helpers";
import { getDb } from "./db";
import { users } from "../drizzle/schema";
import { eq } from "drizzle-orm";

export const adminRouter = router({
  /**
   * Admin login
   */
  login: publicProcedure
    .input(
      z.object({
        email: z.string().email(),
        password: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      const isValid = verifyAdminCredentials(input.email, input.password);

      if (!isValid) {
        throw new Error("Invalid admin credentials");
      }

      // Get or create admin user
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      let adminUser = await db
        .select()
        .from(users)
        .where(eq(users.email, input.email))
        .limit(1);

      if (adminUser.length === 0) {
        // Create admin user
        await db.insert(users).values({
          openId: `admin-${Date.now()}`,
          email: input.email,
          name: "Admin",
          role: "admin",
          loginMethod: "admin",
        });

        adminUser = await db
          .select()
          .from(users)
          .where(eq(users.email, input.email))
          .limit(1);
      }

      return {
        success: true,
        user: adminUser[0],
      };
    }),

  /**
   * Get all activity logs (admin only)
   */
  getActivityLogs: adminProcedure
    .input(z.object({ limit: z.number().default(100) }))
    .query(async ({ input }) => {
      return await getAllActivityLogs(input.limit);
    }),

  /**
   * Get all files (admin only)
   */
  getAllFiles: adminProcedure
    .input(z.object({ limit: z.number().default(100) }))
    .query(async ({ input }) => {
      return await getAllFiles(input.limit);
    }),

  /**
   * Get all users with statistics (admin only)
   */
  getAllUsers: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    const allUsers = await db.select().from(users);
    return allUsers;
  }),
});

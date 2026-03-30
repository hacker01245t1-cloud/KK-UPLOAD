          return {
            success: true,
            url: uploadResult.url,
            publicId: uploadResult.publicId,
          };
        } catch (error) {
          console.error("Upload failed:", error);
          throw error;
        }
      }),

    /**
     * Delete a file
     */
    deleteFile: protectedProcedure
      .input(z.object({ fileId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        try {
          const file = await getFileById(input.fileId);
          if (!file) throw new Error("File not found");
          if (file.userId !== ctx.user.id) throw new Error("Unauthorized");

          // Delete from Cloudinary
          await deleteFromCloudinary(file.cloudinaryPublicId);

          // Delete from database
          await deleteFile(input.fileId);

          // Update storage quota
          await updateStorageQuotaUsed(ctx.user.id, -file.fileSize);

          // Log activity
          await logActivity({
            userId: ctx.user.id,
            action: "delete",
            fileId: input.fileId,
            description: `Deleted file: ${file.fileName}`,
          });

          return { success: true };
        } catch (error) {
          console.error("Delete failed:", error);
          throw error;
        }
      }),
  }),

  // Admin procedures
  admin: adminRouter,
});

export type AppRouter = typeof appRouter;

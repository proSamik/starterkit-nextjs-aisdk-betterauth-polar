import { eq } from "drizzle-orm";
import { pgDb } from "../db.pg";
import { ChatMessageSchema, ChatThreadSchema } from "../schema.pg";
import type { UIMessage } from "ai";

/**
 * Repository for chat operations
 */
export class ChatRepositoryPg {
  /**
   * Create a new chat thread
   */
  async createThread(userId: string, title?: string, model?: string) {
    const [thread] = await pgDb
      .insert(ChatThreadSchema)
      .values({
        userId,
        title: title || "New Chat",
        model: model || "gpt-4o",
      })
      .returning();
    return thread;
  }

  /**
   * Get a chat thread by ID
   */
  async getThread(threadId: string) {
    const [thread] = await pgDb
      .select()
      .from(ChatThreadSchema)
      .where(eq(ChatThreadSchema.id, threadId));
    return thread;
  }

  /**
   * Get all threads for a user
   */
  async getAllThreads(userId: string) {
    const threads = await pgDb
      .select()
      .from(ChatThreadSchema)
      .where(eq(ChatThreadSchema.userId, userId))
      .orderBy(ChatThreadSchema.updatedAt);
    return threads;
  }

  /**
   * Update a chat thread
   */
  async updateThread(threadId: string, updates: Partial<typeof ChatThreadSchema.$inferInsert>) {
    const [updatedThread] = await pgDb
      .update(ChatThreadSchema)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(ChatThreadSchema.id, threadId))
      .returning();
    return updatedThread;
  }

  /**
   * Delete a chat thread and its messages
   */
  async deleteThread(threadId: string) {
    await pgDb.delete(ChatMessageSchema).where(eq(ChatMessageSchema.threadId, threadId));
    await pgDb.delete(ChatThreadSchema).where(eq(ChatThreadSchema.id, threadId));
  }

  /**
   * Get messages for a thread
   */
  async getThreadMessages(threadId: string): Promise<UIMessage[]> {
    const messages = await pgDb
      .select()
      .from(ChatMessageSchema)
      .where(eq(ChatMessageSchema.threadId, threadId))
      .orderBy(ChatMessageSchema.createdAt);

    return messages.map(msg => ({
      id: msg.id,
      role: msg.role as UIMessage["role"],
      content: msg.content,
      parts: msg.parts as UIMessage["parts"],
      experimental_attachments: msg.experimental_attachments as UIMessage["experimental_attachments"] | undefined,
    }));
  }

  /**
   * Update messages for a thread
   */
  async updateThreadMessages(threadId: string, messages: UIMessage[]) {
    // First delete existing messages
    await pgDb.delete(ChatMessageSchema).where(eq(ChatMessageSchema.threadId, threadId));

    // Then insert new messages
    if (messages.length > 0) {
      await pgDb.insert(ChatMessageSchema).values(
        messages.map(msg => ({
          threadId,
          role: msg.role,
          content: msg.content,
          parts: msg.parts || [{ type: "text", text: msg.content }],
          experimental_attachments: msg.experimental_attachments,
        }))
      );
    }

    // Update thread timestamp
    await this.updateThread(threadId, { updatedAt: new Date() });
  }

  /**
   * Clear all threads and messages for a user
   */
  async clearAllThreads(userId: string) {
    const threads = await this.getAllThreads(userId);
    for (const thread of threads) {
      await this.deleteThread(thread.id);
    }
  }
}

// Export a singleton instance
export const chatRepo = new ChatRepositoryPg(); 
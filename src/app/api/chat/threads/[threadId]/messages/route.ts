import { getSession } from "@/lib/auth/server";
import { ChatRepositoryPg } from "@/lib/db/pg/repositories/chat-repository.pg";
import { NextRequest } from "next/server";

const chatRepo = new ChatRepositoryPg();

/**
 * GET /api/chat/threads/[threadId]/messages
 * Get all messages for a thread
 */
export async function GET(
  _: NextRequest,
  context: { params: { threadId: string } }
) {
  const session = await getSession();
  if (!session?.user?.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { threadId } = context.params;
  if (!threadId || threadId === 'undefined') {
    return new Response("Thread ID is required", { status: 400 });
  }

  try {
    const thread = await chatRepo.getThread(threadId);
    if (!thread) {
      return new Response("Thread not found", { status: 404 });
    }

    // Verify thread ownership
    if (thread.userId !== session.user.id) {
      return new Response("Unauthorized", { status: 401 });
    }

    const messages = await chatRepo.getThreadMessages(threadId);
    return Response.json(messages);
  } catch (error) {
    console.error("Failed to get chat messages:", error);
    return new Response("Internal Server Error", { status: 500 });
  }
}

/**
 * PUT /api/chat/threads/[threadId]/messages
 * Update all messages for a thread
 */
export async function PUT(
  request: NextRequest,
  context: { params: { threadId: string } }
) {
  const session = await getSession();
  if (!session?.user?.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { threadId } = context.params;
  if (!threadId || threadId === 'undefined') {
    return new Response("Thread ID is required", { status: 400 });
  }

  try {
    const thread = await chatRepo.getThread(threadId);
    if (!thread) {
      return new Response("Thread not found", { status: 404 });
    }

    // Verify thread ownership
    if (thread.userId !== session.user.id) {
      return new Response("Unauthorized", { status: 401 });
    }

    const { messages } = await request.json();
    await chatRepo.updateThreadMessages(threadId, messages);
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("Failed to update chat messages:", error);
    return new Response("Internal Server Error", { status: 500 });
  }
} 
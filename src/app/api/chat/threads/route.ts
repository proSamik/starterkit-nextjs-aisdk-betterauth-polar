import { getSession } from "@/lib/auth/server";
import { ChatRepositoryPg } from "@/lib/db/pg/repositories/chat-repository.pg";
import { NextRequest } from "next/server";

const chatRepo = new ChatRepositoryPg();

/**
 * GET /api/chat/threads
 * Get all chat threads for the current user
 */
export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session?.user?.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const threads = await chatRepo.getAllThreads(session.user.id);
    return Response.json(threads);
  } catch (error) {
    console.error("Failed to get chat threads:", error);
    return new Response("Internal Server Error", { status: 500 });
  }
}

/**
 * POST /api/chat/threads
 * Create a new chat thread
 */
export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user?.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const { title, model } = await request.json();
    const thread = await chatRepo.createThread(session.user.id, title, model);
    return Response.json(thread);
  } catch (error) {
    console.error("Failed to create chat thread:", error);
    return new Response("Internal Server Error", { status: 500 });
  }
}

/**
 * DELETE /api/chat/threads
 * Clear all chat threads for the current user
 */
export async function DELETE(request: NextRequest) {
  const session = await getSession();
  if (!session?.user?.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    await chatRepo.clearAllThreads(session.user.id);
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("Failed to clear chat threads:", error);
    return new Response("Internal Server Error", { status: 500 });
  }
} 
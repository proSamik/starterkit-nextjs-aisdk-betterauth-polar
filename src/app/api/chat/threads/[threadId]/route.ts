import { getSession } from "@/lib/auth/server";
import { chatRepo } from "@/lib/db/pg/repositories/chat-repository.pg";
import { NextRequest } from "next/server";

export async function GET(
  _: NextRequest,
  context: { params: { threadId: string } }
) {
  const session = await getSession();
  if (!session?.user?.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  const params = await Promise.resolve(context.params);
  const { threadId } = params;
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
      return new Response("Unauthorized", { status: 403 });
    }

    return Response.json(thread);
  } catch (error) {
    console.error("Failed to get chat thread:", error);
    return new Response("Internal Server Error", { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: { threadId: string } }
) {
  const session = await getSession();
  if (!session?.user?.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  const params = await Promise.resolve(context.params);
  const { threadId } = params;
  if (!threadId || threadId === 'undefined') {
    return new Response("Thread ID is required", { status: 400 });
  }

  const updates = await request.json();

  try {
    const thread = await chatRepo.getThread(threadId);
    if (!thread) {
      return new Response("Thread not found", { status: 404 });
    }

    // Verify thread ownership
    if (thread.userId !== session.user.id) {
      return new Response("Unauthorized", { status: 403 });
    }

    await chatRepo.updateThread(threadId, updates);
    const updatedThread = await chatRepo.getThread(threadId);
    return Response.json(updatedThread);
  } catch (error) {
    console.error("Failed to update chat thread:", error);
    return new Response("Internal Server Error", { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: { threadId: string } }
) {
  const session = await getSession();
  if (!session?.user?.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  const params = await Promise.resolve(context.params);
  const { threadId } = params;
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
      return new Response("Unauthorized", { status: 403 });
    }

    await chatRepo.deleteThread(threadId);
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("Failed to delete chat thread:", error);
    return new Response("Internal Server Error", { status: 500 });
  }
} 
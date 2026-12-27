import { NextRequest, NextResponse } from "next/server";
import { getAuthPayload } from "@backend/auth";
import {
  updateTaskTitle,
  InvalidTitleError,
  TaskNotFoundError,
} from "@backend/tasks/use-cases";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = getAuthPayload(request);
  if (!auth) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  const { id } = await params;
  const body = await request.json().catch(() => ({}));

  try {
    const task = await updateTaskTitle(auth.sub, id, body?.title);
    return NextResponse.json(task);
  } catch (error) {
    if (error instanceof InvalidTitleError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof TaskNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    throw error;
  }
}

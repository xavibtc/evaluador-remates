import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { isLoggedIn } from "@/lib/auth";

export async function POST(req: Request) {
  const body = (await req.json()) as HandleUploadBody;
  try {
    const res = await handleUpload({
      body, request: req,
      onBeforeGenerateToken: async () => {
        if (!(await isLoggedIn())) throw new Error("Sesión vencida. Vuelve a entrar.");
        return { allowedContentTypes: ["application/pdf", "image/png", "image/jpeg", "image/webp", "text/plain"],
          maximumSizeInBytes: 450 * 1024 * 1024, addRandomSuffix: true };
      },
    });
    return NextResponse.json(res);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { verifyIdToken } from "@/lib/verifyToken";

export const maxDuration = 60;

const PROMPT = `이 사진은 책 페이지입니다.
- 밑줄, 형광펜, 괄호 등 표시된 부분이 있으면 그 문장만 추출하세요.
- 표시가 없으면 페이지 본문 텍스트를 추출하세요.
- 원문 그대로 옮기고, 맞춤법 교정이나 요약을 하지 마세요.
- 다른 설명 없이 추출한 텍스트만 출력하세요.`;

export async function POST(req: NextRequest) {
  const uid = await verifyIdToken(req.headers.get("authorization"));
  if (!uid) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { image, mimeType } = (await req.json()) as {
    image?: string;
    mimeType?: string;
  };
  if (!image) {
    return NextResponse.json({ error: "image required" }, { status: 400 });
  }

  const client = new OpenAI();
  const res = await client.chat.completions.create({
    model: process.env.OPENAI_MODEL ?? "gpt-5-mini",
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image_url",
            image_url: { url: `data:${mimeType ?? "image/jpeg"};base64,${image}` },
          },
          { type: "text", text: PROMPT },
        ],
      },
    ],
  });

  const text = res.choices[0]?.message?.content?.trim() ?? "";
  return NextResponse.json({ text });
}

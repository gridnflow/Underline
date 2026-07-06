import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { verifyIdToken } from "@/lib/verifyToken";

export const maxDuration = 120;

const SYSTEM = `당신은 책 문장을 소재로 인스타그램 카드용 텍스트를 쓰는 에디터입니다.

규칙:
- 인용문(quote)은 사용자가 저장한 원문을 한 글자도 바꾸지 말고 그대로 사용합니다.
- source에는 반드시 "저자, 《책 제목》" 형식으로 출처를 표기합니다. 저자를 모르면 책 제목만.
- hook은 스크롤을 멈추게 하는 한 줄(카드 첫 장에 들어갈 내 목소리의 문장)입니다. 인용문을 베끼지 않습니다.
- comment는 인용문에 대한 짧은 개인적 코멘트 2~3문장입니다.
- hashtags는 한국어 해시태그 5~8개, # 포함.
- 문장들을 의미가 통하는 테마 1~3개로 묶고, 테마 제목을 붙입니다.
- 각 테마마다 서로 결이 다른 안(variant)을 2개씩 만듭니다.
- 요청된 톤을 따릅니다.`;

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    themes: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          title: { type: "string" },
          variants: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              properties: {
                hook: { type: "string" },
                quote: { type: "string" },
                source: { type: "string" },
                comment: { type: "string" },
                hashtags: { type: "array", items: { type: "string" } },
              },
              required: ["hook", "quote", "source", "comment", "hashtags"],
            },
          },
        },
        required: ["title", "variants"],
      },
    },
  },
  required: ["themes"],
} as const;

type QuoteInput = { text: string; bookTitle?: string; author?: string };

export async function POST(req: NextRequest) {
  const uid = await verifyIdToken(req.headers.get("authorization"));
  if (!uid) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { quotes, tone } = (await req.json()) as {
    quotes?: QuoteInput[];
    tone?: string;
  };
  if (!quotes?.length) {
    return NextResponse.json({ error: "quotes required" }, { status: 400 });
  }

  const quoteList = quotes
    .map(
      (q, i) =>
        `${i + 1}. "${q.text}" — ${q.author || "저자 미상"}, 《${q.bookTitle || "책 미상"}》`,
    )
    .join("\n");

  const client = new OpenAI();
  const res = await client.chat.completions.create({
    model: process.env.OPENAI_MODEL ?? "gpt-5-mini",
    messages: [
      { role: "system", content: SYSTEM },
      {
        role: "user",
        content: `톤: ${tone || "담백하게"}\n\n저장된 문장들:\n${quoteList}\n\n이 문장들로 인스타그램 카드 문구를 만들어주세요.`,
      },
    ],
    response_format: {
      type: "json_schema",
      json_schema: { name: "card_copy", strict: true, schema: SCHEMA },
    },
  });

  const raw = res.choices[0]?.message?.content ?? "{}";
  try {
    return NextResponse.json(JSON.parse(raw));
  } catch {
    return NextResponse.json({ error: "generation failed" }, { status: 502 });
  }
}

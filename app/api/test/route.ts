import { NextResponse } from "next/server"

export async function GET() {
  const apiKey = process.env.GOOGLE_GEMINI_API_KEY

  if (!apiKey) {
    return NextResponse.json({ error: "API Key tidak ditemukan" }, { status: 400 })
  }

  // Test fetch ke Gemini
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: "Cek API Gemini" }] }],
      }),
    }
  )

  const data = await res.json()
  return NextResponse.json(data)
}

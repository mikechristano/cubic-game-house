import { GoogleGenerativeAI } from "@google/generative-ai"
import { NextResponse } from "next/server"

// Pastikan API Key ada
const apiKey = process.env.GOOGLE_GEMINI_API_KEY
const genAI = new GoogleGenerativeAI(apiKey || "")

export async function POST(req: Request) {
  try {
    // 1. Validasi API Key
    if (!apiKey) {
      console.error("❌ GOOGLE_GEMINI_API_KEY tidak ditemukan di .env.local")
      return NextResponse.json(
        {
          error: "API Key tidak dikonfigurasi",
          details: "GOOGLE_GEMINI_API_KEY tidak ada di environment variable",
        },
        { status: 500 },
      )
    }

    // 2. Parse request
    const { transactions } = await req.json()

    if (!transactions || transactions.length === 0) {
      return NextResponse.json({ error: "Data transaksi tidak boleh kosong" }, { status: 400 })
    }

    console.log("📊 Processing", transactions.length, "transactions...")

    // 3. Get Model (PERBAIKAN DISINI)
    // Kita gunakan gemini-1.5-flash karena cepat dan support JSON Mode
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-pro",
      generationConfig: {
        responseMimeType: "application/json", // Memaksa AI membalas JSON murni
      },
    })
    
    console.log("✅ Model initialized: gemini-1.5-flash (JSON Mode)")

    // Ringkasan data (Logika hitungan Anda tetap sama)
    const totalIncome = transactions
      .filter((t: any) => t.type === "credit")
      .reduce((sum: number, t: any) => sum + t.amount, 0)
    const totalExpense = transactions
      .filter((t: any) => t.type === "debit")
      .reduce((sum: number, t: any) => sum + t.amount, 0)
    const balance = totalIncome - totalExpense

    const categories = transactions.reduce((acc: any, t: any) => {
      if (!acc[t.category]) acc[t.category] = { count: 0, total: 0, type: t.type }
      acc[t.category].count++
      acc[t.category].total += t.amount
      return acc
    }, {})

    // Helper untuk format rupiah
    const formatRupiah = (num: number) => num.toLocaleString("id-ID")

    const expenseCategories = Object.entries(categories)
      .filter(([_, data]: any) => data.type === "debit")
      .map(
        ([cat, data]: any) =>
          `- ${cat}: Rp ${formatRupiah(data.total)} (${((data.total / totalExpense) * 100).toFixed(1)}%)`,
      )
      .join("\n")

    const incomeCategoriesArray = Object.entries(categories)
      .filter(([_, data]: any) => data.type === "credit")
      .map(
        ([cat, data]: any) => ({
          text: `- ${cat}: Rp ${formatRupiah(data.total)} (${((data.total / totalIncome) * 100).toFixed(1)}%)`,
          percentage: (data.total / totalIncome) * 100,
          name: cat,
          amount: data.total,
        }),
      )
      .sort((a, b) => b.percentage - a.percentage)

    const incomeCategories = incomeCategoriesArray.map((item) => item.text).join("\n")

    // Extract rental dan F&B amounts
    const rentalAmount = incomeCategoriesArray
      .filter((item) => item.name.includes("Rental"))
      .reduce((sum, item) => sum + item.amount, 0)
    const fnbAmount = incomeCategoriesArray
      .filter((item) => item.name.includes("F&B"))
      .reduce((sum, item) => sum + item.amount, 0)

    const recentDesc = transactions
      .slice(-15)
      .map(
        (t: any) =>
          `- ${t.date}: ${t.description} (${t.type === "credit" ? "✅" : "❌"}) Rp ${formatRupiah(t.amount)}`,
      )
      .join("\n")

    // 4. Prompt Engineering (Diupdate sedikit agar JSON strukturnya pasti)
    const prompt = `
    Role: AI Financial Advisor untuk bisnis 'Cubic Game House' (Rental PS + F&B).
    
    DATA KEUANGAN:
    - Transaksi: ${transactions.length}
    - Pemasukan: Rp ${formatRupiah(totalIncome)}
    - Pengeluaran: Rp ${formatRupiah(totalExpense)}
    - Netto: Rp ${formatRupiah(balance)}
    
    DETAIL PEMASUKAN:
    ${incomeCategories}
    
    DETAIL PENGELUARAN:
    ${expenseCategories}
    
    HISTORY TERAKHIR:
    ${recentDesc}
    
    TUGAS:
    Analisis data di atas dan berikan output dalam format JSON MURNI (tanpa markdown).
    Struktur JSON harus persis seperti ini:
    {
      "insights": [
        {
          "type": "prediction" | "anomaly" | "trend" | "recommendation",
          "title": "Judul Singkat",
          "description": "Penjelasan detail...",
          "severity": "low" | "medium" | "high",
          "actionable": "Saran konkret yang bisa dilakukan"
        }
      ]
    }
    
    MINTA 5 INSIGHTS:
    1. Prediksi pendapatan bulan depan (Range).
    2. Analisis breakdown pengeluaran per kategori. CARI kategori pengeluaran yang > 40% dari total (Rp ${totalExpense.toLocaleString("id-ID")}). Jika ada, beri severity HIGH dan saran konkret untuk penghematan (audit energi, LED hemat, AC optimization, dll)."
   OUTPUT: Type "anomaly", Severity "high" jika ada > 40%
   CONTOH: "Listrik 50% dari pengeluaran → Saran: Ganti LED, Audit Energi, Timer AC" atau ada ketidakwajaran dalam casflow).
    3. Tren bisnis (Rental vs F&B, beri julukan unik).
    4. Ide bundling (Rental + F&B) untuk naikkan omzet.
    5. Bonus insight dari pola data.
    `

    console.log("🤖 Calling Gemini AI...")
    const result = await model.generateContent(prompt)
    const response = await result.response
    const text = response.text()

    console.log("✅ Gemini response received")

    // 5. Parse JSON (Lebih aman karena sudah pakai responseMimeType)
    let aiResponse
    try {
        // Bersihkan jika ada sisa markdown ```json
        const cleanText = text.replace(/```json/g, "").replace(/```/g, "").trim();
        aiResponse = JSON.parse(cleanText)
    } catch (e) {
        console.error("JSON Parse Error:", text)
        throw new Error("Gagal memparsing respons JSON dari AI")
    }

    // Validasi struktur
    if (!aiResponse.insights) {
       // Fallback structure jika AI nakal
       aiResponse = { insights: [] }
    }

    return NextResponse.json(aiResponse)

  } catch (error: any) {
    console.error("❌ Error Handler:", error)
    
    let statusCode = 500
    let errorMessage = error.message

    if (error.message?.includes("404")) {
        errorMessage = "Model Gemini tidak ditemukan (Cek nama model)"
    } else if (error.message?.includes("API_KEY")) {
        statusCode = 401
    }

    return NextResponse.json(
      {
        error: "Gagal memproses AI",
        details: errorMessage,
      },
      { status: statusCode },
    )
  }
}
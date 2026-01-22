"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Brain, TrendingUp, AlertTriangle, Lightbulb, Loader2, Sparkles, Zap } from "lucide-react"
import type { Transaction } from "@/app/page"

interface AIInsightsGeminiProps {
  transactions: Transaction[]
}

interface AIInsight {
  type: "trend" | "anomaly" | "recommendation" | "prediction"
  title: string
  description: string
  severity: "low" | "medium" | "high"
  actionable?: string
}

interface AIResponse {
  insights: AIInsight[]
  predictions?: {
    nextMonthIncome: string
    recommendation: string
  }
}

export function AIInsightsGemini({ transactions }: AIInsightsGeminiProps) {
  const [aiResponse, setAiResponse] = useState<AIResponse | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [error, setError] = useState("")

  const analyzeWithGemini = async () => {
    setIsAnalyzing(true)
    setError("")
    setAiResponse(null)

    try {
      console.log("🚀 Sending request to Gemini AI...")

      const response = await fetch("/api/analyze-gemini", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ transactions }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.details || data.error || "Gagal menganalisis data")
      }

      console.log("✅ Analysis complete:", data)
      setAiResponse(data)
    } catch (err: any) {
      console.error("❌ Error:", err)
      setError(err.message || "Terjadi kesalahan saat analisis AI")
    } finally {
      setIsAnalyzing(false)
    }
  }

  const getInsightIcon = (type: string) => {
    switch (type) {
      case "trend":
        return <TrendingUp className="h-4 w-4" />
      case "anomaly":
        return <AlertTriangle className="h-4 w-4" />
      case "recommendation":
        return <Lightbulb className="h-4 w-4" />
      case "prediction":
        return <Sparkles className="h-4 w-4" />
      default:
        return <Brain className="h-4 w-4" />
    }
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "high":
        return "destructive"
      case "medium":
        return "default"
      case "low":
        return "secondary"
      default:
        return "default"
    }
  }

  const getSeverityLabel = (severity: string) => {
    switch (severity) {
      case "high":
        return "🔴 Prioritas Tinggi"
      case "medium":
        return "🟡 Perlu Perhatian"
      case "low":
        return "🟢 Informasi"
      default:
        return "Normal"
    }
  }

  const getTypeLabel = (type: string) => {
    switch (type) {
      case "trend":
        return "Analisis Tren"
      case "anomaly":
        return "Deteksi Anomali"
      case "recommendation":
        return "Rekomendasi"
      case "prediction":
        return "Prediksi"
      default:
        return type
    }
  }

  return (
    <div className="space-y-6">
      <Card className="border-2 border-blue-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-blue-600" />
            AI Financial Advisor
            <Badge variant="secondary" className="ml-2">
              Powered by Google Gemini Pro 🤖
            </Badge>
          </CardTitle>
          <CardDescription>
            Analisis mendalam menggunakan Google Gemini AI untuk memberikan insight bisnis yang actionable dan prediksi
            keuangan
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
            <h4 className="font-semibold text-blue-900 mb-2">✨ Fitur AI Gemini:</h4>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• Analisis tren pemasukan & pengeluaran real-time</li>
              <li>• Deteksi anomali dan pengeluaran tidak wajar</li>
              <li>• Rekomendasi bisnis yang actionable</li>
              <li>• Prediksi pemasukan bulan depan</li>
              <li>• Insight spesifik untuk Rental PS & F&B</li>
            </ul>
          </div>

          <Button
            onClick={analyzeWithGemini}
            disabled={isAnalyzing || transactions.length === 0}
            className="w-full bg-blue-600 hover:bg-blue-700"
            size="lg"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Gemini Pro Sedang Menganalisis...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                Analisis dengan Gemini Pro
              </>
            )}
          </Button>

          {transactions.length === 0 && (
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Tambahkan minimal 5 transaksi untuk mendapatkan analisis AI yang akurat.
              </AlertDescription>
            </Alert>
          )}

          {error && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <strong>Error:</strong> {error}
                <br />
                <span className="text-xs mt-2 block">Pastikan API Key Gemini sudah benar di file .env.local</span>
              </AlertDescription>
            </Alert>
          )}

          {isAnalyzing && (
            <div className="space-y-2">
              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200 animate-pulse">
                <div className="flex items-center gap-2 mb-2">
                  <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                  <p className="text-sm font-medium text-blue-800">Gemini Pro sedang bekerja...</p>
                </div>
                <p className="text-xs text-blue-600">
                  ⚡ Menganalisis {transactions.length} transaksi
                  <br />📊 Mendeteksi pola dan anomali
                  <br />💡 Menyusun rekomendasi actionable
                  <br />🔮 Memprediksi pemasukan bulan depan
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {aiResponse && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-purple-600" />
            <h3 className="text-lg font-semibold">Hasil Analisis Gemini AI</h3>
            <Badge variant="secondary">{aiResponse.insights.length} Insight Ditemukan</Badge>
          </div>

          {/* Predictions Card */}
          {aiResponse.predictions && (
            <Card className="border-2 border-purple-200 bg-gradient-to-br from-purple-50 to-blue-50">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-purple-600" />
                  Prediksi & Rekomendasi Strategis
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 bg-white rounded-lg border border-purple-200">
                  <p className="text-sm font-medium text-purple-900 mb-1">🔮 Prediksi Pemasukan Bulan Depan:</p>
                  <p className="text-xl font-bold text-purple-700">{aiResponse.predictions.nextMonthIncome}</p>
                </div>
                <div className="p-4 bg-white rounded-lg border border-blue-200">
                  <p className="text-sm font-medium text-blue-900 mb-2">💡 Rekomendasi Strategis:</p>
                  <p className="text-sm text-blue-800">{aiResponse.predictions.recommendation}</p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Insights Cards */}
          <div className="grid grid-cols-1 gap-4">
            {aiResponse.insights.map((insight, index) => (
              <Card key={index} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3 flex-1">
                      <div className="mt-1">{getInsightIcon(insight.type)}</div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="outline" className="text-xs">
                            {getTypeLabel(insight.type)}
                          </Badge>
                        </div>
                        <CardTitle className="text-base">{insight.title}</CardTitle>
                      </div>
                    </div>
                    <Badge variant={getSeverityColor(insight.severity) as any} className="ml-2">
                      {getSeverityLabel(insight.severity)}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-muted-foreground leading-relaxed">{insight.description}</p>
                  {insight.actionable && (
                    <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                      <div className="flex items-start gap-2">
                        <Lightbulb className="h-4 w-4 text-green-700 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-xs font-medium text-green-900 mb-1">Aksi yang Disarankan:</p>
                          <p className="text-sm text-green-800">{insight.actionable}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Footer Info */}
          <Card className="border-gray-200 bg-gray-50">
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 text-xs text-gray-600">
                <Zap className="h-3 w-3" />
                <p>
                  Analisis ini dihasilkan oleh Google Gemini AI berdasarkan {transactions.length} transaksi. Untuk hasil
                  terbaik, pastikan data transaksi lengkap dan akurat.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}

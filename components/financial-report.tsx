"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Download, FileText, TrendingUp, TrendingDown, FilePen as FilePdf } from "lucide-react"
import type { Transaction } from "@/app/page"
import { useState } from "react"

interface FinancialReportProps {
  transactions: Transaction[]
  totalBalance: number
  totalIncome: number
  totalExpense: number
}

export function FinancialReport({ transactions, totalBalance, totalIncome, totalExpense }: FinancialReportProps) {
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false)

  // Calculate monthly data
  const currentMonth = new Date().getMonth()
  const currentYear = new Date().getFullYear()

  const monthlyTransactions = transactions.filter((t) => {
    const transactionDate = new Date(t.date)
    return transactionDate.getMonth() === currentMonth && transactionDate.getFullYear() === currentYear
  })

  const monthlyIncome = monthlyTransactions.filter((t) => t.type === "credit").reduce((sum, t) => sum + t.amount, 0)

  const monthlyExpense = monthlyTransactions.filter((t) => t.type === "debit").reduce((sum, t) => sum + t.amount, 0)

  // Category analysis
  const categoryAnalysis = transactions.reduce(
    (acc, transaction) => {
      const category = transaction.category
      if (!acc[category]) {
        acc[category] = { income: 0, expense: 0, count: 0 }
      }

      if (transaction.type === "credit") {
        acc[category].income += transaction.amount
      } else {
        acc[category].expense += transaction.amount
      }
      acc[category].count += 1

      return acc
    },
    {} as Record<string, { income: number; expense: number; count: number }>,
  )

  const generateJSONReport = () => {
    const reportData = {
      periode: `${new Date().toLocaleDateString("id-ID", { month: "long", year: "numeric" })}`,
      ringkasan: {
        totalPemasukan: totalIncome,
        totalPengeluaran: totalExpense,
        saldoAkhir: totalBalance,
        jumlahTransaksi: transactions.length,
      },
      bulanIni: {
        pemasukan: monthlyIncome,
        pengeluaran: monthlyExpense,
        saldo: monthlyIncome - monthlyExpense,
      },
      analisisKategori: categoryAnalysis,
    }

    const blob = new Blob([JSON.stringify(reportData, null, 2)], {
      type: "application/json",
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `laporan-keuangan-${new Date().toISOString().split("T")[0]}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const generatePDFReport = async () => {
    setIsGeneratingPDF(true)
    try {
      const { jsPDF } = await import("jspdf")
      const doc = new jsPDF()
      const pageWidth = doc.internal.pageSize.getWidth()
      const pageHeight = doc.internal.pageSize.getHeight()
      let yPosition: number = 15
      const margin: number = 15
      const colWidth: number = (pageWidth - 2 * margin) / 2

      // Helper: Draw simple table
      const drawSimpleTable = (headers: string[], rows: string[][], startY: number): number => {
        let currentY: number = startY
        const rowHeight: number = 8

        // Headers
        doc.setFillColor(59, 130, 246)
        doc.setTextColor(255, 255, 255)
        doc.setFontSize(9)
        doc.setFont(undefined, "bold")
        
        headers.forEach((header, i) => {
          const xPos: number = margin + i * colWidth + 2
          const yPos: number = currentY
          doc.rect(margin + i * colWidth, currentY - 5, colWidth, rowHeight, "F")
          doc.text(header, xPos, yPos)
        })

        currentY += rowHeight

        // Rows
        doc.setTextColor(0, 0, 0)
        doc.setFont(undefined, "normal")
        doc.setFontSize(8)

        rows.forEach((row) => {
          if (currentY > pageHeight - 20) {
            doc.addPage()
            currentY = 15
          }
          row.forEach((cell, i) => {
            const xPos: number = margin + i * colWidth + 2
            const yPos: number = currentY
            doc.text(cell, xPos, yPos)
          })
          currentY += rowHeight
        })

        return currentY + 5
      }

      // Header
      doc.setFontSize(18)
      doc.setTextColor(0, 0, 0)
      doc.setFont(undefined, "bold")
      doc.text("LAPORAN KEUANGAN", pageWidth / 2, yPosition)
      yPosition += 10

      doc.setFontSize(11)
      doc.setTextColor(100, 100, 100)
      doc.setFont(undefined, "normal")
      const periode = new Date().toLocaleDateString("id-ID", { month: "long", year: "numeric" })
      doc.text(`Periode: ${periode}`, pageWidth / 2, yPosition)
      yPosition += 5
      doc.text(`Tanggal Laporan: ${new Date().toLocaleDateString("id-ID")}`, pageWidth / 2, yPosition)
      yPosition += 15

      // Ringkasan Keseluruhan
      doc.setFontSize(12)
      doc.setTextColor(0, 0, 0)
      doc.setFont(undefined, "bold")
      doc.text("RINGKASAN KESELURUHAN", margin, yPosition)
      yPosition += 8

      const summaryRows: string[][] = [
        ["Total Pemasukan", `Rp ${totalIncome.toLocaleString("id-ID")}`],
        ["Total Pengeluaran", `Rp ${totalExpense.toLocaleString("id-ID")}`],
        ["Saldo Akhir", `Rp ${totalBalance.toLocaleString("id-ID")}`],
        ["Jumlah Transaksi", transactions.length.toString()],
      ]

      yPosition = drawSimpleTable(["Deskripsi", "Nilai"], summaryRows, yPosition)

      // Ringkasan Bulan Ini
      if (yPosition > pageHeight - 60) {
        doc.addPage()
        yPosition = 15
      }

      doc.setFontSize(12)
      doc.setTextColor(0, 0, 0)
      doc.setFont(undefined, "bold")
      doc.text("RINGKASAN BULAN INI", margin, yPosition)
      yPosition += 8

      const monthlyRows: string[][] = [
        ["Pemasukan", `Rp ${monthlyIncome.toLocaleString("id-ID")}`],
        ["Pengeluaran", `Rp ${monthlyExpense.toLocaleString("id-ID")}`],
        ["Saldo", `Rp ${(monthlyIncome - monthlyExpense).toLocaleString("id-ID")}`],
      ]

      yPosition = drawSimpleTable(["Deskripsi", "Nilai"], monthlyRows, yPosition)

      // Analisis Kategori
      if (yPosition > pageHeight - 80) {
        doc.addPage()
        yPosition = 15
      }

      doc.setFontSize(12)
      doc.setTextColor(0, 0, 0)
      doc.setFont(undefined, "bold")
      doc.text("ANALISIS PER KATEGORI", margin, yPosition)
      yPosition += 8

      const categoryRows: string[][] = Object.entries(categoryAnalysis).map(([category, data]) => [
        category,
        `Rp ${data.income.toLocaleString("id-ID")}`,
        `Rp ${data.expense.toLocaleString("id-ID")}`,
        `Rp ${(data.income - data.expense).toLocaleString("id-ID")}`,
      ])

      const colWidthCategory: number = (pageWidth - 2 * margin) / 4
      // Custom table for category (4 columns)
      let currentY: number = yPosition
      doc.setFillColor(59, 130, 246)
      doc.setTextColor(255, 255, 255)
      doc.setFontSize(8)
      doc.setFont(undefined, "bold")

      const categoryHeaders: string[] = ["Kategori", "Pemasukan", "Pengeluaran", "Net"]
      categoryHeaders.forEach((header, i) => {
        const xPos: number = margin + i * colWidthCategory + 2
        const yPos: number = currentY
        doc.rect(margin + i * colWidthCategory, currentY - 5, colWidthCategory, 8, "F")
        doc.text(header, xPos, yPos)
      })

      currentY += 8
      doc.setTextColor(0, 0, 0)
      doc.setFont(undefined, "normal")
      doc.setFontSize(7)

      categoryRows.forEach((row) => {
        if (currentY > pageHeight - 15) {
          doc.addPage()
          currentY = 15
        }
        row.forEach((cell, i) => {
          const xPos: number = margin + i * colWidthCategory + 2
          const yPos: number = currentY
          doc.text(cell, xPos, yPos)
        })
        currentY += 7
      })

      // Save PDF
      doc.save(`laporan-keuangan-${new Date().toISOString().split("T")[0]}.pdf`)
    } catch (error) {
      console.error("Error generating PDF:", error)
      alert("Gagal membuat PDF. Silakan coba lagi.")
    } finally {
      setIsGeneratingPDF(false)
    }
  }



  return (
    <div className="space-y-6">
      {/* Report Header */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Laporan Keuangan
            </CardTitle>
            <CardDescription>
              Periode: {new Date().toLocaleDateString("id-ID", { month: "long", year: "numeric" })}
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={generatePDFReport}
              disabled={isGeneratingPDF}
              className="flex items-center gap-2 bg-red-600 hover:bg-red-700"
            >
              <FilePdf className="h-4 w-4" />
              {isGeneratingPDF ? "Membuat PDF..." : "Unduh PDF"}
            </Button>
            <Button onClick={generateJSONReport} variant="outline" className="flex items-center gap-2 bg-transparent">
              <Download className="h-4 w-4" />
              Unduh JSON
            </Button>
          </div>
        </CardHeader>
      </Card>

      {/* Monthly Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-green-600" />
              Pemasukan Bulan Ini
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">Rp {monthlyIncome.toLocaleString("id-ID")}</div>
            <p className="text-sm text-muted-foreground">
              {monthlyTransactions.filter((t) => t.type === "credit").length} transaksi
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <TrendingDown className="h-5 w-5 text-red-600" />
              Pengeluaran Bulan Ini
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">Rp {monthlyExpense.toLocaleString("id-ID")}</div>
            <p className="text-sm text-muted-foreground">
              {monthlyTransactions.filter((t) => t.type === "debit").length} transaksi
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Saldo Bulan Ini</CardTitle>
          </CardHeader>
          <CardContent>
            <div
              className={`text-2xl font-bold ${
                (monthlyIncome - monthlyExpense) >= 0 ? "text-green-600" : "text-red-600"
              }`}
            >
              Rp {(monthlyIncome - monthlyExpense).toLocaleString("id-ID")}
            </div>
            <p className="text-sm text-muted-foreground">
              {monthlyIncome - monthlyExpense >= 0 ? "Surplus" : "Defisit"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Category Analysis */}
      <Card>
        <CardHeader>
          <CardTitle>Analisis per Kategori</CardTitle>
          <CardDescription>Breakdown transaksi berdasarkan kategori</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {Object.entries(categoryAnalysis).map(([category, data]) => (
              <div key={category} className="border rounded-lg p-4">
                <div className="flex justify-between items-center mb-2">
                  <h4 className="font-semibold">{category}</h4>
                  <span className="text-sm text-muted-foreground">{data.count} transaksi</span>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Pemasukan</p>
                    <p className="font-mono text-green-600">Rp {data.income.toLocaleString("id-ID")}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Pengeluaran</p>
                    <p className="font-mono text-red-600">Rp {data.expense.toLocaleString("id-ID")}</p>
                  </div>
                </div>
                <div className="mt-2">
                  <p className="text-sm text-muted-foreground">Net</p>
                  <p className={`font-mono ${(data.income - data.expense) >= 0 ? "text-green-600" : "text-red-600"}`}>
                    Rp {(data.income - data.expense).toLocaleString("id-ID")}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

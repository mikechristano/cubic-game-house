"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Download, FileText, TrendingUp, TrendingDown } from "lucide-react"
import type { Transaction } from "@/app/page"

interface FinancialReportProps {
  transactions: Transaction[]
  totalBalance: number
  totalIncome: number
  totalExpense: number
}

export function FinancialReport({ transactions, totalBalance, totalIncome, totalExpense }: FinancialReportProps) {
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

  const generateReport = () => {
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
          <Button onClick={generateReport} className="flex items-center gap-2">
            <Download className="h-4 w-4" />
            Unduh Laporan
          </Button>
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

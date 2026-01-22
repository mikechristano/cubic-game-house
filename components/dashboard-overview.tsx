"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import type { Transaction } from "@/app/page"
import { PieChart, BarChart3, Calendar, Target } from "lucide-react"

interface DashboardOverviewProps {
  transactions: Transaction[]
  totalBalance: number
  totalIncome: number
  totalExpense: number
}

export function DashboardOverview({ transactions, totalBalance, totalIncome, totalExpense }: DashboardOverviewProps) {
  // Calculate monthly progress
  const currentMonth = new Date().getMonth()
  const currentYear = new Date().getFullYear()

  const monthlyTransactions = transactions.filter((t) => {
    const transactionDate = new Date(t.date)
    return transactionDate.getMonth() === currentMonth && transactionDate.getFullYear() === currentYear
  })

  const monthlyIncome = monthlyTransactions.filter((t) => t.type === "credit").reduce((sum, t) => sum + t.amount, 0)

  const monthlyExpense = monthlyTransactions.filter((t) => t.type === "debit").reduce((sum, t) => sum + t.amount, 0)

  // Category breakdown
  const categoryBreakdown = transactions.reduce(
    (acc, transaction) => {
      const category = transaction.category
      if (!acc[category]) {
        acc[category] = { total: 0, count: 0 }
      }
      acc[category].total += transaction.amount
      acc[category].count += 1
      return acc
    },
    {} as Record<string, { total: number; count: number }>,
  )

  const topCategories = Object.entries(categoryBreakdown)
    .sort(([, a], [, b]) => b.total - a.total)
    .slice(0, 5)

  // Recent transactions
  const recentTransactions = [...transactions]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5)

  // Financial health score (simple calculation)
  const healthScore = totalIncome > 0 ? Math.min(100, Math.max(0, (totalBalance / totalIncome) * 100)) : 0

  return (
    <div className="space-y-6">
      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Kesehatan Keuangan</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{healthScore.toFixed(0)}%</div>
            <Progress value={healthScore} className="mt-2" />
            <p className="text-xs text-muted-foreground mt-2">
              {healthScore >= 70
                ? "Sangat Baik"
                : healthScore >= 50
                  ? "Baik"
                  : healthScore >= 30
                    ? "Cukup"
                    : "Perlu Perhatian"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Transaksi Bulan Ini</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{monthlyTransactions.length}</div>
            <p className="text-xs text-muted-foreground">
              {monthlyTransactions.filter((t) => t.type === "credit").length} pemasukan,{" "}
              {monthlyTransactions.filter((t) => t.type === "debit").length} pengeluaran
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Rata-rata Transaksi</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              Rp{" "}
              {transactions.length > 0
                ? ((totalIncome + totalExpense) / transactions.length).toLocaleString("id-ID")
                : "0"}
            </div>
            <p className="text-xs text-muted-foreground">Per transaksi</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Kategori Aktif</CardTitle>
            <PieChart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{Object.keys(categoryBreakdown).length}</div>
            <p className="text-xs text-muted-foreground">Kategori berbeda</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts and Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Categories */}
        <Card>
          <CardHeader>
            <CardTitle>Top 5 Kategori</CardTitle>
            <CardDescription>Berdasarkan total nilai transaksi</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {topCategories.map(([category, data], index) => (
                <div key={category} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-medium">
                      {index + 1}
                    </div>
                    <div>
                      <p className="font-medium">{category}</p>
                      <p className="text-sm text-muted-foreground">{data.count} transaksi</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-mono">Rp {data.total.toLocaleString("id-ID")}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Recent Transactions */}
        <Card>
          <CardHeader>
            <CardTitle>Transaksi Terbaru</CardTitle>
            <CardDescription>5 transaksi terakhir</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentTransactions.length > 0 ? (
                recentTransactions.map((transaction) => (
                  <div key={transaction.id} className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">{transaction.description}</p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(transaction.date).toLocaleDateString("id-ID")} • {transaction.category}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className={`font-mono ${transaction.type === "credit" ? "text-green-600" : "text-red-600"}`}>
                        {transaction.type === "credit" ? "+" : "-"}Rp {transaction.amount.toLocaleString("id-ID")}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-center text-muted-foreground py-4">Belum ada transaksi</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Monthly Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Ringkasan Bulan Ini</CardTitle>
          <CardDescription>
            {new Date().toLocaleDateString("id-ID", { month: "long", year: "numeric" })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <p className="text-2xl font-bold text-green-600">Rp {monthlyIncome.toLocaleString("id-ID")}</p>
              <p className="text-sm text-muted-foreground">Pemasukan</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-red-600">Rp {monthlyExpense.toLocaleString("id-ID")}</p>
              <p className="text-sm text-muted-foreground">Pengeluaran</p>
            </div>
            <div className="text-center">
              <p
                className={`text-2xl font-bold ${
                  (monthlyIncome - monthlyExpense) >= 0 ? "text-green-600" : "text-red-600"
                }`}
              >
                Rp {(monthlyIncome - monthlyExpense).toLocaleString("id-ID")}
              </p>
              <p className="text-sm text-muted-foreground">Net</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { TransactionForm } from "@/components/transaction-form"
import { TransactionList } from "@/components/transaction-list"
import { FinancialReport } from "@/components/financial-report"
import { AIInsightsGemini } from "@/components/ai-insights-gemini"
import { DashboardOverview } from "@/components/dashboard-overview"
import { TrendingUp, TrendingDown, DollarSign, Activity } from "lucide-react"
import { useAuth } from "@/contexts/auth-context"
import { LoginForm } from "@/components/login-form"
import { Header } from "@/components/layout/header"
import * as dbService from "@/lib/db-service"
import { UserManagement } from "@/components/admin/user-management"
import { TransactionTypeManagement } from "@/components/admin/transaction-type-management"
import { FnbMenuManagement } from "@/components/admin/fnb-menu-management"
import { ImportTransactions } from "@/components/import-transaction"
import { Button } from "@/components/ui/button"

export interface Transaction {
  id: string
  date: string
  description: string
  type: "debit" | "credit"
  amount: number
  category: string
}

export default function HomePage() {
  const { user } = useAuth()
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [totalBalance, setTotalBalance] = useState(0)
  const [totalIncome, setTotalIncome] = useState(0)
  const [totalExpense, setTotalExpense] = useState(0)

  function calculateTotals(transactionList: Transaction[]) {
    const income = transactionList.filter((t) => t.type === "credit").reduce((sum, t) => sum + t.amount, 0)
    const expense = transactionList.filter((t) => t.type === "debit").reduce((sum, t) => sum + t.amount, 0)
    setTotalIncome(income)
    setTotalExpense(expense)
    setTotalBalance(income - expense)
  }

  useEffect(() => {
    if (!user) return

    const loadTransactions = async () => {
      try {
        // Fetch transactions from Supabase for current user
        const data = await dbService.getTransactions(user.id)
        setTransactions(data as Transaction[])
        calculateTotals(data as Transaction[])
      } catch (error) {
        console.error("[v0] Error loading transactions from Supabase:", error)
        setTransactions([])
        calculateTotals([])
      }
    }

    loadTransactions()
  }, [user])

  if (!user) {
    return <LoginForm />
  }

  const addTransaction = async (transaction: Omit<Transaction, "id">) => {
    try {
      // Save to Supabase
      const result = await dbService.addTransaction(transaction, user!.id)
      const newTransaction = result?.[0] as Transaction

      const updatedTransactions = [...transactions, newTransaction]
      setTransactions(updatedTransactions)
      calculateTotals(updatedTransactions)
    } catch (error) {
      console.error("[v0] Error adding transaction:", error)
      alert("Gagal menambahkan transaksi. Silakan coba lagi.")
    }
  }

  const addTransactionsBulk = async (batch: Omit<Transaction, "id">[]) => {
    try {
      // Import all transactions to Supabase
      await dbService.importTransactions(batch, user!.id)

      // Reload transactions from database
      const data = await dbService.getTransactions(user!.id)
      setTransactions(data as Transaction[])
      calculateTotals(data as Transaction[])
    } catch (error) {
      console.error("[v0] Error importing transactions:", error)
      alert("Gagal mengimpor transaksi. Silakan coba lagi.")
    }
  }

  const deleteTransaction = async (id: string) => {
    try {
      await dbService.deleteTransaction(id)

      const updatedTransactions = transactions.filter((t) => t.id !== id)
      setTransactions(updatedTransactions)
      calculateTotals(updatedTransactions)
    } catch (error) {
      console.error("[v0] Error deleting transaction:", error)
      alert("Gagal menghapus transaksi. Silakan coba lagi.")
    }
  }

  const clearAllTransactions = async () => {
    try {
      await dbService.deleteAllTransactions(user!.id)
      setTransactions([])
      calculateTotals([])
    } catch (error) {
      console.error("[v0] Error clearing transactions:", error)
      alert("Gagal menghapus semua transaksi. Silakan coba lagi.")
    }
  }

  const restoreBackup = async (backupTransactions: Transaction[]) => {
    try {
      // Import backup transactions to Supabase
      await dbService.importTransactions(backupTransactions, user!.id)

      // Reload transactions
      const data = await dbService.getTransactions(user!.id)
      setTransactions(data as Transaction[])
      calculateTotals(data as Transaction[])
    } catch (error) {
      console.error("[v0] Error restoring backup:", error)
      alert("Gagal memulihkan backup. Silakan coba lagi.")
    }
  }

  return (
    <div className="min-h-screen bg-white">
      <Header />

      <div className="container mx-auto p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Saldo Total</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">Rp {totalBalance.toLocaleString("id-ID")}</div>
              <p className="text-xs text-muted-foreground">{totalBalance >= 0 ? "Surplus" : "Defisit"}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Pemasukan</CardTitle>
              <TrendingUp className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">Rp {totalIncome.toLocaleString("id-ID")}</div>
              <p className="text-xs text-muted-foreground">
                {transactions.filter((t) => t.type === "credit").length} transaksi
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Pengeluaran</CardTitle>
              <TrendingDown className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">Rp {totalExpense.toLocaleString("id-ID")}</div>
              <p className="text-xs text-muted-foreground">
                {transactions.filter((t) => t.type === "debit").length} transaksi
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Transaksi</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{transactions.length}</div>
              <p className="text-xs text-muted-foreground">Bulan ini</p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="dashboard" className="space-y-6">
          <TabsList className={`grid w-full ${user.role === "admin" ? "grid-cols-9" : "grid-cols-6"}`}>
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            <TabsTrigger value="input">Input Transaksi</TabsTrigger>
            <TabsTrigger value="transactions">Daftar Transaksi</TabsTrigger>
            <TabsTrigger value="import">Import</TabsTrigger>
            <TabsTrigger value="reports">Laporan</TabsTrigger>
            <TabsTrigger value="ai-insights">AI Insights</TabsTrigger>
            {user.role === "admin" && (
              <>
                <TabsTrigger value="users">Kelola Operator</TabsTrigger>
                <TabsTrigger value="transaction-types">Kelola Jenis Transaksi</TabsTrigger>
                <TabsTrigger value="fnb-menu">Kelola Menu F&B</TabsTrigger>
              </>
            )}
          </TabsList>

          <TabsContent value="dashboard">
            <DashboardOverview
              transactions={transactions}
              totalBalance={totalBalance}
              totalIncome={totalIncome}
              totalExpense={totalExpense}
            />
          </TabsContent>

          <TabsContent value="input">
            <Card>
              <CardHeader>
                <CardTitle>Input Transaksi</CardTitle>
                <CardDescription>Catat transaksi untuk bisnis Anda</CardDescription>
              </CardHeader>
              <CardContent>
                <TransactionForm onAddTransaction={addTransaction} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="transactions">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Daftar Transaksi</CardTitle>
                  <CardDescription>Kelola dan pantau semua transaksi keuangan</CardDescription>
                </div>
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={transactions.length === 0}
                  onClick={() => {
                    if (confirm("Hapus semua transaksi? Tindakan ini tidak dapat dibatalkan.")) {
                      clearAllTransactions()
                    }
                  }}
                >
                  Hapus Semua
                </Button>
              </CardHeader>
              <CardContent>
                <TransactionList transactions={transactions} onDeleteTransaction={deleteTransaction} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="import">
            <Card>
              <CardHeader>
                <CardTitle>Impor Transaksi dari Excel/CSV</CardTitle>
                <CardDescription>Unggah file, mapping kolom, dan impor cepat</CardDescription>
              </CardHeader>
              <CardContent>
                <ImportTransactions onImport={addTransactionsBulk} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="reports">
            <FinancialReport
              transactions={transactions}
              totalBalance={totalBalance}
              totalIncome={totalIncome}
              totalExpense={totalExpense}
            />
          </TabsContent>

          <TabsContent value="ai-insights">
            <AIInsightsGemini transactions={transactions} />
          </TabsContent>

          {user.role === "admin" && (
            <>
              <TabsContent value="users">
                <UserManagement />
              </TabsContent>

              <TabsContent value="transaction-types">
                <TransactionTypeManagement />
              </TabsContent>

              <TabsContent value="fnb-menu">
                <FnbMenuManagement />
              </TabsContent>
            </>
          )}
        </Tabs>
      </div>
    </div>
  )
}

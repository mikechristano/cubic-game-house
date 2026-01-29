"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useAuth, type TransactionType } from "@/contexts/auth-context"
import { Plus, Trash2, Edit, Settings, AlertCircle, ArrowUpCircle, ArrowDownCircle } from "lucide-react"

export function TransactionTypeManagement() {
  const { transactionTypes, addTransactionType, deleteTransactionType, updateTransactionType } = useAuth()
  const [isAddingType, setIsAddingType] = useState(false)
  const [editingType, setEditingType] = useState<TransactionType | null>(null)
  const [formData, setFormData] = useState({
    name: "",
    category: "",
    type: "" as "debit" | "credit" | "",
  })
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const resetForm = () => {
    setFormData({ name: "", category: "", type: "" })
    setError("")
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    if (!formData.name.trim() || !formData.category.trim() || !formData.type) {
      setError("Semua field harus diisi")
      setIsLoading(false)
      return
    }

    try {
      if (editingType) {
        await updateTransactionType(editingType.id, {
          name: formData.name.trim(),
          category: formData.category.trim(),
          type: formData.type,
        })
        setEditingType(null)
      } else {
        await addTransactionType({
          name: formData.name.trim(),
          category: formData.category.trim(),
          type: formData.type,
        })
        setIsAddingType(false)
      }

      resetForm()
    } catch (err) {
      setError("Gagal menyimpan jenis transaksi")
      console.error("[v0] Error:", err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleEdit = (type: TransactionType) => {
    setEditingType(type)
    setFormData({
      name: type.name,
      category: type.category,
      type: type.type,
    })
    setIsAddingType(false)
  }

  const handleDelete = async (typeId: string) => {
    if (confirm("Apakah Anda yakin ingin menghapus jenis transaksi ini?")) {
      try {
        setIsLoading(true)
        await deleteTransactionType(typeId)
      } catch (err) {
        console.error("[v0] Error:", err)
      } finally {
        setIsLoading(false)
      }
    }
  }

  const handleCancel = () => {
    setIsAddingType(false)
    setEditingType(null)
    resetForm()
  }

  const creditTypes = transactionTypes.filter((t) => t.type === "credit")
  const debitTypes = transactionTypes.filter((t) => t.type === "debit")

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Manajemen Jenis Transaksi
          </CardTitle>
          <CardDescription>Kelola jenis transaksi untuk sistem keuangan</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex justify-between items-center mb-4">
            <div className="flex gap-4">
              <div className="text-sm">
                <span className="text-muted-foreground">Total: </span>
                <span className="font-medium">{transactionTypes.length}</span>
              </div>
              <div className="text-sm">
                <span className="text-muted-foreground">Pemasukan: </span>
                <span className="font-medium text-green-600">{creditTypes.length}</span>
              </div>
              <div className="text-sm">
                <span className="text-muted-foreground">Pengeluaran: </span>
                <span className="font-medium text-red-600">{debitTypes.length}</span>
              </div>
            </div>
            <Button onClick={() => setIsAddingType(true)} disabled={isAddingType || editingType !== null || isLoading}>
              <Plus className="h-4 w-4 mr-2" />
              Tambah Jenis Transaksi
            </Button>
          </div>

          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {(isAddingType || editingType) && (
            <Card className="mb-4">
              <CardHeader>
                <CardTitle className="text-lg">
                  {editingType ? "Edit Jenis Transaksi" : "Tambah Jenis Transaksi Baru"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Nama Transaksi</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Contoh: Penjualan Game Mobile"
                      required
                      disabled={isLoading}
                    />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="category">Kategori</Label>
                      <Input
                        id="category"
                        value={formData.category}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        placeholder="Contoh: Penjualan, Operasional"
                        required
                        disabled={isLoading}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="type">Jenis</Label>
                    <Select
                      value={formData.type}
                      onValueChange={(value: "debit" | "credit") => setFormData({ ...formData, type: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih jenis transaksi" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="credit">Kredit (Pemasukan)</SelectItem>
                        <SelectItem value="debit">Debit (Pengeluaran)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex gap-2">
                    <Button type="submit" disabled={isLoading}>
                      {isLoading ? "Memproses..." : editingType ? "Update" : "Tambah"} Jenis Transaksi
                    </Button>
                    <Button type="button" variant="outline" onClick={handleCancel} disabled={isLoading}>
                      Batal
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama Transaksi</TableHead>
                  <TableHead>Kategori</TableHead>
                  <TableHead>Jenis</TableHead>
                  <TableHead>Dibuat Tanggal</TableHead>
                  <TableHead className="w-[120px]">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactionTypes.map((type) => (
                  <TableRow key={type.id}>
                    <TableCell className="font-medium">{type.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{type.category}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {type.type === "credit" ? (
                          <>
                            <ArrowUpCircle className="h-4 w-4 text-green-600" />
                            <span className="text-green-600">Kredit</span>
                          </>
                        ) : (
                          <>
                            <ArrowDownCircle className="h-4 w-4 text-red-600" />
                            <span className="text-red-600">Debit</span>
                          </>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{new Date(type.createdAt).toLocaleDateString("id-ID")}</TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(type)}
                          disabled={editingType !== null}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(type.id)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

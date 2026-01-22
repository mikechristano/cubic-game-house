"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useAuth, type TransactionType } from "@/contexts/auth-context"
import { Plus, Trash2, Edit, Coffee, AlertCircle, UtensilsCrossed } from "lucide-react"

export function FnbMenuManagement() {
  const { transactionTypes, addTransactionType, deleteTransactionType, updateTransactionType } = useAuth()
  const [isAddingItem, setIsAddingItem] = useState(false)
  const [editingItem, setEditingItem] = useState<TransactionType | null>(null)
  const [formData, setFormData] = useState({
    name: "",
    category: "F&B",
    type: "credit" as const,
    defaultPrice: "",
  })
  const [error, setError] = useState("")

  const resetForm = () => {
    setFormData({ name: "", category: "F&B", type: "credit", defaultPrice: "" })
    setError("")
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    if (!formData.name.trim()) {
      setError("Nama item F&B harus diisi")
      return
    }

    if (editingItem) {
      updateTransactionType(editingItem.id, {
        name: formData.name.trim(),
        category: formData.category,
        type: formData.type,
      })
      setEditingItem(null)
    } else {
      addTransactionType({
        name: formData.name.trim(),
        category: formData.category,
        type: formData.type,
      })
      setIsAddingItem(false)
    }

    resetForm()
  }

  const handleEdit = (item: TransactionType) => {
    setEditingItem(item)
    setFormData({
      name: item.name,
      category: item.category,
      type: item.type,
      defaultPrice: "",
    })
    setIsAddingItem(false)
  }

  const handleDelete = (itemId: string) => {
    if (confirm("Apakah Anda yakin ingin menghapus item F&B ini?")) {
      deleteTransactionType(itemId)
    }
  }

  const handleCancel = () => {
    setIsAddingItem(false)
    setEditingItem(null)
    resetForm()
  }

  // Filter F&B items
  const fnbItems = transactionTypes.filter((t) => t.category === "F&B")

  // Group by subcategory
  const makananItems = fnbItems.filter(
    (item) =>
      ["Nasi Goreng", "Mie Ayam", "Ayam Geprek", "Sate Ayam"].includes(item.name) ||
      item.name.toLowerCase().includes("nasi") ||
      item.name.toLowerCase().includes("mie") ||
      item.name.toLowerCase().includes("ayam") ||
      item.name.toLowerCase().includes("sate") ||
      item.name.toLowerCase().includes("bakso") ||
      item.name.toLowerCase().includes("gado"),
  )

  const minumanItems = fnbItems.filter(
    (item) =>
      ["Es Teh Manis", "Es Jeruk", "Kopi", "Air Mineral"].includes(item.name) ||
      item.name.toLowerCase().includes("es ") ||
      item.name.toLowerCase().includes("jus") ||
      item.name.toLowerCase().includes("kopi") ||
      item.name.toLowerCase().includes("teh") ||
      item.name.toLowerCase().includes("air") ||
      item.name.toLowerCase().includes("soda"),
  )

  const snackItems = fnbItems.filter(
    (item) =>
      ["Keripik", "Biskuit", "Permen"].includes(item.name) ||
      item.name.toLowerCase().includes("keripik") ||
      item.name.toLowerCase().includes("biskuit") ||
      item.name.toLowerCase().includes("permen") ||
      item.name.toLowerCase().includes("coklat") ||
      item.name.toLowerCase().includes("kacang"),
  )

  const otherItems = fnbItems.filter(
    (item) => !makananItems.includes(item) && !minumanItems.includes(item) && !snackItems.includes(item),
  )

  const quickAddItems = [
    // Makanan
    { name: "Nasi Ayam Bakar", category: "Makanan" },
    { name: "Nasi Gudeg", category: "Makanan" },
    { name: "Bakso", category: "Makanan" },
    { name: "Gado-gado", category: "Makanan" },
    { name: "Soto Ayam", category: "Makanan" },
    // Minuman
    { name: "Es Campur", category: "Minuman" },
    { name: "Jus Alpukat", category: "Minuman" },
    { name: "Jus Mangga", category: "Minuman" },
    { name: "Teh Hangat", category: "Minuman" },
    { name: "Kopi Susu", category: "Minuman" },
    // Snack
    { name: "Coklat", category: "Snack" },
    { name: "Kacang", category: "Snack" },
    { name: "Roti Bakar", category: "Snack" },
  ]

  const addQuickItem = (itemName: string) => {
    addTransactionType({
      name: itemName,
      category: "F&B",
      type: "credit",
    })
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UtensilsCrossed className="h-5 w-5" />
            Kelola Menu F&B
          </CardTitle>
          <CardDescription>Kelola daftar makanan, minuman, dan snack yang tersedia</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex justify-between items-center mb-4">
            <div className="flex gap-4">
              <div className="text-sm">
                <span className="text-muted-foreground">Total Menu: </span>
                <span className="font-medium">{fnbItems.length}</span>
              </div>
              <div className="text-sm">
                <span className="text-muted-foreground">Makanan: </span>
                <span className="font-medium text-orange-600">{makananItems.length}</span>
              </div>
              <div className="text-sm">
                <span className="text-muted-foreground">Minuman: </span>
                <span className="font-medium text-blue-600">{minumanItems.length}</span>
              </div>
              <div className="text-sm">
                <span className="text-muted-foreground">Snack: </span>
                <span className="font-medium text-green-600">{snackItems.length}</span>
              </div>
            </div>
            <Button onClick={() => setIsAddingItem(true)} disabled={isAddingItem || editingItem !== null}>
              <Plus className="h-4 w-4 mr-2" />
              Tambah Menu Baru
            </Button>
          </div>

          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Quick Add Section */}
          <Card className="mb-4">
            <CardHeader>
              <CardTitle className="text-lg">Tambah Cepat Menu Populer</CardTitle>
              <CardDescription>Klik untuk menambahkan menu yang sering digunakan</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                {quickAddItems.map((item) => (
                  <Button
                    key={item.name}
                    variant="outline"
                    size="sm"
                    onClick={() => addQuickItem(item.name)}
                    className="justify-start"
                    disabled={fnbItems.some((f) => f.name === item.name)}
                  >
                    <Plus className="h-3 w-3 mr-1" />
                    {item.name}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          {(isAddingItem || editingItem) && (
            <Card className="mb-4">
              <CardHeader>
                <CardTitle className="text-lg">{editingItem ? "Edit Menu F&B" : "Tambah Menu F&B Baru"}</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Nama Menu *</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Contoh: Nasi Rendang, Es Teh Manis"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="defaultPrice">Harga Referensi (Opsional)</Label>
                      <Input
                        id="defaultPrice"
                        type="number"
                        value={formData.defaultPrice}
                        onChange={(e) => setFormData({ ...formData, defaultPrice: e.target.value })}
                        placeholder="Contoh: 15000"
                        min="0"
                      />
                      <p className="text-xs text-muted-foreground">
                        Harga ini hanya sebagai referensi, harga aktual diinput saat transaksi
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button type="submit">{editingItem ? "Update" : "Tambah"} Menu</Button>
                    <Button type="button" variant="outline" onClick={handleCancel}>
                      Batal
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {/* Menu Lists by Category */}
          <div className="space-y-6">
            {/* Makanan */}
            {makananItems.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <UtensilsCrossed className="h-4 w-4 text-orange-600" />
                    Makanan ({makananItems.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Nama Menu</TableHead>
                          <TableHead>Dibuat Tanggal</TableHead>
                          <TableHead className="w-[120px]">Aksi</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {makananItems.map((item) => (
                          <TableRow key={item.id}>
                            <TableCell className="font-medium">{item.name}</TableCell>
                            <TableCell>{new Date(item.createdAt).toLocaleDateString("id-ID")}</TableCell>
                            <TableCell>
                              <div className="flex gap-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleEdit(item)}
                                  disabled={editingItem !== null}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDelete(item.id)}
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
            )}

            {/* Minuman */}
            {minumanItems.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Coffee className="h-4 w-4 text-blue-600" />
                    Minuman ({minumanItems.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Nama Menu</TableHead>
                          <TableHead>Dibuat Tanggal</TableHead>
                          <TableHead className="w-[120px]">Aksi</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {minumanItems.map((item) => (
                          <TableRow key={item.id}>
                            <TableCell className="font-medium">{item.name}</TableCell>
                            <TableCell>{new Date(item.createdAt).toLocaleDateString("id-ID")}</TableCell>
                            <TableCell>
                              <div className="flex gap-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleEdit(item)}
                                  disabled={editingItem !== null}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDelete(item.id)}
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
            )}

            {/* Snack */}
            {snackItems.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Coffee className="h-4 w-4 text-green-600" />
                    Snack ({snackItems.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Nama Menu</TableHead>
                          <TableHead>Dibuat Tanggal</TableHead>
                          <TableHead className="w-[120px]">Aksi</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {snackItems.map((item) => (
                          <TableRow key={item.id}>
                            <TableCell className="font-medium">{item.name}</TableCell>
                            <TableCell>{new Date(item.createdAt).toLocaleDateString("id-ID")}</TableCell>
                            <TableCell>
                              <div className="flex gap-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleEdit(item)}
                                  disabled={editingItem !== null}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDelete(item.id)}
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
            )}

            {/* Other Items */}
            {otherItems.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Lainnya ({otherItems.length})</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Nama Menu</TableHead>
                          <TableHead>Dibuat Tanggal</TableHead>
                          <TableHead className="w-[120px]">Aksi</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {otherItems.map((item) => (
                          <TableRow key={item.id}>
                            <TableCell className="font-medium">{item.name}</TableCell>
                            <TableCell>{new Date(item.createdAt).toLocaleDateString("id-ID")}</TableCell>
                            <TableCell>
                              <div className="flex gap-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleEdit(item)}
                                  disabled={editingItem !== null}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDelete(item.id)}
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
            )}
          </div>

          {fnbItems.length === 0 && (
            <div className="text-center py-8">
              <UtensilsCrossed className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">Belum ada menu F&B yang ditambahkan</p>
              <p className="text-sm text-muted-foreground">
                Gunakan tombol "Tambah Cepat" atau "Tambah Menu Baru" untuk memulai
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

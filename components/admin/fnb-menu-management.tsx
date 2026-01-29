"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useAuth } from "@/contexts/auth-context"
import { Plus, Trash2, Edit, Coffee, AlertCircle, UtensilsCrossed } from "lucide-react"

interface FnbMenuItem {
  id: string
  name: string
  price: number
  category: string
  created_at: string
}

export function FnbMenuManagement() {
  const { addFnbMenu, deleteFnbMenu } = useAuth()
  const [fnbItems, setFnbItems] = useState<FnbMenuItem[]>([])
  const [isAddingItem, setIsAddingItem] = useState(false)
  const [editingItem, setEditingItem] = useState<FnbMenuItem | null>(null)
  const [formData, setFormData] = useState({
    name: "",
    price: "",
    category: "Makanan",
  })
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  // Load FNB menu items on mount
  useEffect(() => {
    loadFnbItems()
  }, [])

  const loadFnbItems = async () => {
    try {
      const { supabase } = await import("@/lib/supabase-client")
      const { data, error } = await supabase
        .from("fnb_menu")
        .select("*")
        .order("created_at", { ascending: false })

      if (error) {
        console.error("[v0] Error loading FNB items:", error)
        return
      }

      if (data) {
        setFnbItems(data)
      }
    } catch (err) {
      console.error("[v0] Error loading FNB items:", err)
    }
  }

  const resetForm = () => {
    setFormData({ name: "", price: "", category: "Makanan" })
    setError("")
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    if (!formData.name.trim()) {
      setError("Nama item F&B harus diisi")
      setIsLoading(false)
      return
    }

    try {
      // Add to Supabase FNB menu
      await addFnbMenu({
        name: formData.name.trim(),
        price: formData.price ? parseFloat(formData.price) : 0,
        category: formData.category,
      })

      setIsAddingItem(false)
      resetForm()
      // Reload items
      await loadFnbItems()
    } catch (err) {
      setError("Gagal menambahkan menu F&B")
      console.error("[v0] Error:", err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleEdit = (item: FnbMenuItem) => {
    setEditingItem(item)
    setFormData({
      name: item.name,
      price: item.price.toString(),
      category: item.category,
    })
    setIsAddingItem(false)
  }

  const handleDelete = async (itemId: string) => {
    if (confirm("Apakah Anda yakin ingin menghapus item F&B ini?")) {
      try {
        setIsLoading(true)
        await deleteFnbMenu(itemId)
        // Reload items
        await loadFnbItems()
      } catch (err) {
        console.error("[v0] Error deleting item:", err)
      } finally {
        setIsLoading(false)
      }
    }
  }

  const handleCancel = () => {
    setIsAddingItem(false)
    setEditingItem(null)
    resetForm()
  }

  // Group by category
  const makananItems = fnbItems.filter((item) => item.category === "Makanan")
  const minumanItems = fnbItems.filter((item) => item.category === "Minuman")
  const snackItemsData = fnbItems.filter((item) => item.category === "Snack")
  const otherItemsData = fnbItems.filter(
    (item) => !["Makanan", "Minuman", "Snack"].includes(item.category),
  )

  const addQuickItem = async (itemName: string) => {
    try {
      setIsLoading(true)
      await addFnbMenu({
        name: itemName,
        price: 0,
        category: "Makanan",
      })
    } catch (err) {
      console.error("[v0] Error adding quick item:", err)
    } finally {
      setIsLoading(false)
    }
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
                <span className="font-medium text-blue-600">
                  {minumanItems.length}
                </span>
              </div>
              <div className="text-sm">
                <span className="text-muted-foreground">Snack: </span>
                <span className="font-medium text-green-600">
                  {snackItemsData.length}
                </span>
              </div>
              <div className="text-sm">
                <span className="text-muted-foreground">Lainnya: </span>
                <span className="font-medium text-gray-600">
                  {otherItemsData.length}
                </span>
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
                {[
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
                ].map((item) => (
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
                        disabled={isLoading}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="price">Harga</Label>
                      <Input
                        id="price"
                        type="number"
                        value={formData.price}
                        onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                        placeholder="Contoh: 15000"
                        min="0"
                        disabled={isLoading}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="category">Kategori</Label>
                      <Input
                        id="category"
                        value={formData.category}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        placeholder="Contoh: Makanan, Minuman, Snack"
                        disabled={isLoading}
                      />
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button type="submit" disabled={isLoading}>
                      {isLoading ? "Memproses..." : editingItem ? "Update" : "Tambah"} Menu
                    </Button>
                    <Button type="button" variant="outline" onClick={handleCancel} disabled={isLoading}>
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
                            <TableCell>{new Date(item.created_at).toLocaleDateString("id-ID")}</TableCell>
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
                          <TableHead>Harga</TableHead>
                          <TableHead>Dibuat Tanggal</TableHead>
                          <TableHead className="w-[120px]">Aksi</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {minumanItems.map((item) => (
                          <TableRow key={item.id}>
                            <TableCell className="font-medium">{item.name}</TableCell>
                            <TableCell>
                              {item.price ? `Rp ${item.price.toLocaleString("id-ID")}` : "-"}
                            </TableCell>
                            <TableCell>{new Date(item.created_at).toLocaleDateString("id-ID")}</TableCell>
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
            {snackItemsData.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Coffee className="h-4 w-4 text-green-600" />
                    Snack ({snackItemsData.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Nama Menu</TableHead>
                          <TableHead>Harga</TableHead>
                          <TableHead>Dibuat Tanggal</TableHead>
                          <TableHead className="w-[120px]">Aksi</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {snackItemsData.map((item) => (
                          <TableRow key={item.id}>
                            <TableCell className="font-medium">{item.name}</TableCell>
                            <TableCell>
                              {item.price ? `Rp ${item.price.toLocaleString("id-ID")}` : "-"}
                            </TableCell>
                            <TableCell>{new Date(item.created_at).toLocaleDateString("id-ID")}</TableCell>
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
            {otherItemsData.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Lainnya ({otherItemsData.length})</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Nama Menu</TableHead>
                          <TableHead>Harga</TableHead>
                          <TableHead>Dibuat Tanggal</TableHead>
                          <TableHead className="w-[120px]">Aksi</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {otherItemsData.map((item) => (
                          <TableRow key={item.id}>
                            <TableCell className="font-medium">{item.name}</TableCell>
                            <TableCell>
                              {item.price ? `Rp ${item.price.toLocaleString("id-ID")}` : "-"}
                            </TableCell>
                            <TableCell>{new Date(item.created_at).toLocaleDateString("id-ID")}</TableCell>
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

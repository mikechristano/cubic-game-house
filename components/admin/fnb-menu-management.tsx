"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { Transaction } from "@/app/page"
import { useAuth } from "@/contexts/auth-context"
import { Clock, DollarSign, Coffee } from "lucide-react"
import * as dbService from "@/lib/db-service"

interface TransactionFormProps {
  onAddTransaction: (transaction: Omit<Transaction, "id">) => void
}

export function TransactionForm({ onAddTransaction }: TransactionFormProps) {
  const { transactionTypes, fnbMenuItems } = useAuth()

  // Regular transaction form state
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split("T")[0],
    description: "",
    type: "" as "debit" | "credit" | "",
    amount: "",
    transactionTypeId: "",
  })

  // Rental tracking form state
  const [rentalData, setRentalData] = useState({
    date: new Date().toISOString().split("T")[0],
    customerName: "",
    roomType: "" as "reguler" | "vip" | "",
    startTime: "",
    endTime: "",
    hourlyRate: "",
    totalAmount: 0,
    description: "",
  })

  // F&B form state
  const [fnbData, setFnbData] = useState({
    date: new Date().toISOString().split("T")[0],
    items: [{ typeId: "", quantity: 1, price: 0 }],
    totalAmount: 0,
    description: "",
  })

  // Add this useEffect after the state declarations
  useEffect(() => {
    calculateRental()
  }, [rentalData.startTime, rentalData.endTime, rentalData.roomType, rentalData.date])

  // Calculate F&B total when items change
  useEffect(() => {
    const total = fnbData.items.reduce((sum, item) => sum + item.price * item.quantity, 0)
    setFnbData((prev) => ({ ...prev, totalAmount: total }))
  }, [fnbData.items])

  // Room rates
  const roomRates = {
    reguler: 15000, // Rp 15,000 per jam
    vip: 25000, // Rp 25,000 per jam
  }

  // Filter transaction types based on selected type
  const availableTypes = transactionTypes.filter((t) => (formData.type ? t.type === formData.type : true))

  // Calculate rental duration and total
  const calculateRental = () => {
    if (rentalData.startTime && rentalData.endTime && rentalData.roomType) {
      const start = new Date(`${rentalData.date}T${rentalData.startTime}`)
      const end = new Date(`${rentalData.date}T${rentalData.endTime}`)

      if (end > start) {
        const durationMs = end.getTime() - start.getTime()
        const durationHours = durationMs / (1000 * 60 * 60)
        const rate = roomRates[rentalData.roomType]
        const total = Math.ceil(durationHours) * rate // Round up hours

        setRentalData((prev) => ({
          ...prev,
          hourlyRate: rate.toString(),
          totalAmount: total,
        }))
      }
    }
  }

  const handleRegularSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.type || !formData.amount || !formData.description || !formData.transactionTypeId) {
      alert("Mohon lengkapi semua field yang wajib diisi")
      return
    }

    const selectedType = transactionTypes.find((t) => t.id === formData.transactionTypeId)

    onAddTransaction({
      date: formData.date,
      description: formData.description,
      type: formData.type,
      amount: Number.parseFloat(formData.amount),
      category: selectedType?.name || "Lainnya",
    })

    // Reset form
    setFormData({
      date: new Date().toISOString().split("T")[0],
      description: "",
      type: "",
      amount: "",
      transactionTypeId: "",
    })
  }

  const handleRentalSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!rentalData.customerName || !rentalData.roomType || !rentalData.startTime || !rentalData.endTime) {
      alert("Mohon lengkapi semua field rental yang wajib diisi")
      return
    }

    if (rentalData.totalAmount <= 0) {
      alert("Durasi rental tidak valid")
      return
    }

    const start = new Date(`${rentalData.date}T${rentalData.startTime}`)
    const end = new Date(`${rentalData.date}T${rentalData.endTime}`)

    // Hitung ulang durasi dan total (bukan dari state)
    const durationMs = end.getTime() - start.getTime()
    const durationHours = Math.ceil(durationMs / (1000 * 60 * 60))
    const rate = roomRates[rentalData.roomType]
    const finalTotal = durationHours * rate // Kalkulasi final

    const description = `Rental PS ${rentalData.roomType.toUpperCase()} - ${rentalData.customerName} (${durationHours} jam: ${rentalData.startTime}-${rentalData.endTime})`

    onAddTransaction({
      date: rentalData.date,
      description: description,
      type: "credit",
      amount: finalTotal, // Gunakan kalkulasi final, bukan state
      category: rentalData.roomType === "vip" ? "Rental PS VIP" : "Rental PS Reguler",
    })

    // Reset rental form
    setRentalData({
      date: new Date().toISOString().split("T")[0],
      customerName: "",
      roomType: "",
      startTime: "",
      endTime: "",
      hourlyRate: "",
      totalAmount: 0,
      description: "",
    })
  }

  const handleFnbSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (fnbData.items.length === 0 || fnbData.totalAmount <= 0) {
      alert("Mohon tambahkan minimal satu item F&B")
      return
    }

    // Create description from items
    const itemDescriptions = fnbData.items
      .map((item) => {
        const fnbType = fnbMenuItems.find((f: { id: string }) => f.id === item.typeId)
        return `${fnbType?.name} x${item.quantity}`
      })
      .join(", ")

    onAddTransaction({
      date: fnbData.date,
      description: `Penjualan F&B: ${itemDescriptions}`,
      type: "credit",
      amount: fnbData.totalAmount,
      category: "F&B",
    })

    // Reset F&B form
    setFnbData({
      date: new Date().toISOString().split("T")[0],
      items: [{ typeId: "", quantity: 1, price: 0 }],
      totalAmount: 0,
      description: "",
    })
  }

  const addFnbItem = () => {
    setFnbData((prev) => ({
      ...prev,
      items: [...prev.items, { typeId: "", quantity: 1, price: 0 }],
    }))
  }

  const removeFnbItem = (index: number) => {
    setFnbData((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }))
  }

  const updateFnbItem = (index: number, field: string, value: any) => {
    setFnbData((prev) => {
      const updatedItems = prev.items.map((item, i) => {
        if (i === index) {
          // If changing typeId (menu item), auto-fill the price
          if (field === "typeId") {
            const selectedMenu = fnbMenuItems.find((m: { id: string }) => m.id === value)
            return { ...item, typeId: value, price: selectedMenu?.price || 0 }
          }
          return { ...item, [field]: value }
        }
        return item
      })
      return { ...prev, items: updatedItems }
    })
  }

  return (
    <Tabs defaultValue="rental" className="space-y-6">
      <TabsList className="grid w-full grid-cols-3">
        <TabsTrigger value="rental" className="flex items-center gap-2">
          <Clock className="h-4 w-4" />
          Rental PS
        </TabsTrigger>
        <TabsTrigger value="fnb" className="flex items-center gap-2">
          <Coffee className="h-4 w-4" />
          F&B
        </TabsTrigger>
        <TabsTrigger value="manual" className="flex items-center gap-2">
          <DollarSign className="h-4 w-4" />
          Lainnya
        </TabsTrigger>
      </TabsList>

      <TabsContent value="rental">
        <Card>
          <CardHeader>
            <CardTitle>Input Rental PlayStation</CardTitle>
            <CardDescription>Catat rental PS dengan tracking jam otomatis</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleRentalSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="rental-date">Tanggal *</Label>
                  <Input
                    id="rental-date"
                    type="date"
                    value={rentalData.date}
                    onChange={(e) => setRentalData({ ...rentalData, date: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="customer-name">Nama Customer *</Label>
                  <Input
                    id="customer-name"
                    type="text"
                    placeholder="Nama customer"
                    value={rentalData.customerName}
                    onChange={(e) => setRentalData({ ...rentalData, customerName: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="room-type">Jenis Ruangan *</Label>
                  <Select
                    value={rentalData.roomType}
                    onValueChange={(value: "reguler" | "vip") => setRentalData({ ...rentalData, roomType: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih jenis ruangan" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="reguler">
                        Reguler (Rp {roomRates.reguler.toLocaleString("id-ID")}/jam)
                      </SelectItem>
                      <SelectItem value="vip">VIP (Rp {roomRates.vip.toLocaleString("id-ID")}/jam)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Durasi Rental</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label htmlFor="start-time" className="text-xs">
                        Jam Mulai *
                      </Label>
                      <Input
                        id="start-time"
                        type="time"
                        value={rentalData.startTime}
                        onChange={(e) => {
                          setRentalData({ ...rentalData, startTime: e.target.value })
                        }}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="end-time" className="text-xs">
                        Jam Selesai *
                      </Label>
                      <Input
                        id="end-time"
                        type="time"
                        value={rentalData.endTime}
                        onChange={(e) => {
                          setRentalData({ ...rentalData, endTime: e.target.value })
                        }}
                        required
                      />
                    </div>
                  </div>
                </div>
              </div>

              {rentalData.totalAmount > 0 && (
                <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                  <h4 className="font-semibold text-green-800 mb-2">Ringkasan Rental:</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-green-700">
                        Durasi:{" "}
                        {Math.ceil(
                          (new Date(`${rentalData.date}T${rentalData.endTime}`).getTime() -
                            new Date(`${rentalData.date}T${rentalData.startTime}`).getTime()) /
                            (1000 * 60 * 60),
                        )}{" "}
                        jam
                      </p>
                      <p className="text-green-700">
                        Tarif: Rp {Number(rentalData.hourlyRate).toLocaleString("id-ID")}/jam
                      </p>
                    </div>
                    <div>
                      <p className="text-green-700">Ruangan: {rentalData.roomType.toUpperCase()}</p>
                      <p className="font-bold text-green-800">
                        Total: Rp {rentalData.totalAmount.toLocaleString("id-ID")}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <Button type="submit" className="w-full" disabled={rentalData.totalAmount <= 0}>
                Catat Rental PS
              </Button>
            </form>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="fnb">
        <Card>
          <CardHeader>
            <CardTitle>Input Penjualan F&B</CardTitle>
            <CardDescription>Catat penjualan makanan dan minuman</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleFnbSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="fnb-date">Tanggal *</Label>
                <Input
                  id="fnb-date"
                  type="date"
                  value={fnbData.date}
                  onChange={(e) => setFnbData({ ...fnbData, date: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-4">
                <Label>Item F&B *</Label>
                {fnbMenuItems.length === 0 && (
                  <div className="p-3 bg-yellow-50 border border-yellow-200 rounded text-sm text-yellow-800">
                    Belum ada menu F&B. Silakan tambahkan menu di Admin &gt; Kelola Menu F&B terlebih dahulu.
                  </div>
                )}
                {fnbData.items.map((item, index) => (
                  <div key={index} className="grid grid-cols-12 gap-2 items-end">
                    <div className="col-span-5">
                      <Label className="text-xs">Item</Label>
                      <Select value={item.typeId} onValueChange={(value) => updateFnbItem(index, "typeId", value)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Pilih item" />
                        </SelectTrigger>
                        <SelectContent>
                          {fnbMenuItems.length > 0 ? (
                            fnbMenuItems.map((menuItem: { id: string; name: string; price: number }) => (
                              <SelectItem key={menuItem.id} value={menuItem.id}>
                                {menuItem.name} (Rp {menuItem.price.toLocaleString("id-ID")})
                              </SelectItem>
                            ))
                          ) : (
                            <div className="p-2 text-sm text-gray-500">Tidak ada menu</div>
                          )}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="col-span-2">
                      <Label className="text-xs">Qty</Label>
                      <Input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) => updateFnbItem(index, "quantity", Number.parseInt(e.target.value) || 1)}
                      />
                    </div>

                    <div className="col-span-3">
                      <Label className="text-xs">Harga</Label>
                      <Input
                        type="number"
                        min="0"
                        value={item.price}
                        readOnly
                        disabled
                        className="bg-gray-100"
                        placeholder="0"
                      />
                    </div>

                    <div className="col-span-2">
                      {fnbData.items.length > 1 && (
                        <Button type="button" variant="outline" size="sm" onClick={() => removeFnbItem(index)}>
                          Hapus
                        </Button>
                      )}
                    </div>
                  </div>
                ))}

                <Button type="button" variant="outline" onClick={addFnbItem}>
                  + Tambah Item
                </Button>
              </div>

              {fnbData.totalAmount > 0 && (
                <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <h4 className="font-semibold text-blue-800 mb-2">Ringkasan Penjualan:</h4>
                  <div className="space-y-1 text-sm">
                    {fnbData.items.map((item, index) => {
                      const menuItem = fnbMenuItems.find((m: { id: string }) => m.id === item.typeId)
                      if (!menuItem || !item.price) return null
                      return (
                        <p key={index} className="text-blue-700">
                          {menuItem.name} x{item.quantity} = Rp {(item.price * item.quantity).toLocaleString("id-ID")}
                        </p>
                      )
                    })}
                    <p className="font-bold text-blue-800 pt-2 border-t border-blue-200">
                      Total: Rp {fnbData.totalAmount.toLocaleString("id-ID")}
                    </p>
                  </div>
                </div>
              )}

              <Button type="submit" className="w-full" disabled={fnbData.totalAmount <= 0}>
                Catat Penjualan F&B
              </Button>
            </form>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="manual">
        <Card>
          <CardHeader>
            <CardTitle>Input Transaksi Lainnya</CardTitle>
            <CardDescription>Catat transaksi lainnya (event, membership, pengeluaran, dll)</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleRegularSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="date">Tanggal *</Label>
                  <Input
                    id="date"
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="type">Jenis Transaksi *</Label>
                  <Select
                    value={formData.type}
                    onValueChange={(value: "debit" | "credit") =>
                      setFormData({ ...formData, type: value, transactionTypeId: "" })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih jenis transaksi" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="credit">Pemasukan (Event, Membership, dll)</SelectItem>
                      <SelectItem value="debit">Pengeluaran (Stok, Operasional, dll)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="amount">Jumlah (Rp) *</Label>
                  <Input
                    id="amount"
                    type="number"
                    placeholder="0"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    required
                    min="0"
                    step="0.01"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="transactionType">Kategori Transaksi *</Label>
                  <Select
                    value={formData.transactionTypeId}
                    onValueChange={(value) => setFormData({ ...formData, transactionTypeId: value })}
                    disabled={!formData.type}
                  >
                    <SelectTrigger>
                      <SelectValue
                        placeholder={formData.type ? "Pilih kategori transaksi" : "Pilih jenis transaksi dulu"}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {availableTypes
                        .filter((t) => {
                          // Rental PS hanya untuk CREDIT
                          const isRentalPS = t.name.includes("Rental PS")
                          if (isRentalPS && formData.type === "debit") {
                            return false
                          }
                          // F&B juga hanya untuk CREDIT
                          return t.category !== "F&B" && !t.name.includes("Rental PS")
                        })
                        .map((type) => (
                          <SelectItem key={type.id} value={type.id}>
                            {type.name} ({type.category})
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Deskripsi *</Label>
                <Textarea
                  id="description"
                  placeholder="Masukkan deskripsi transaksi..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  required
                  rows={3}
                />
              </div>

              <Button type="submit" className="w-full">
                Tambah Transaksi
              </Button>
            </form>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  )
}

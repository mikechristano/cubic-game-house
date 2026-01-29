"use client"

import { useMemo, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Upload, FileSpreadsheet, AlertTriangle, CheckCircle2, Download } from "lucide-react"
import type { Transaction } from "@/app/page"

type MappedFields = {
  date?: string
  description?: string
  type?: string
  amount?: string
  category?: string
}

interface ImportTransactionsProps {
  onImport: (rows: Omit<Transaction, "id">[]) => void
}

type ParsedRow = Record<string, any>

const guessMapping = (headers: string[]): MappedFields => {
  // Lower-case trimmed headers for matching
  const normalized = headers.map((h) => h.toLowerCase().trim())
  const find = (...candidates: string[]) => {
    const idx = normalized.findIndex((h) => candidates.some((c) => h.includes(c)))
    return idx >= 0 ? headers[idx] : undefined
  }

  return {
    date: find("tanggal", "date", "tgl"),
    description: find("deskripsi", "description", "keterangan", "desc"),
    type: find("jenis", "type", "tipe", "dk"),
    amount: find("jumlah", "amount", "nominal", "nilai", "total"),
    category: find("kategori", "category", "kat"),
  }
}

const parseCurrencyID = (raw: any): number => {
  if (raw == null) return 0
  // Convert value to string, remove "Rp", spaces, dots as thousand sep, replace comma with dot for decimals
  const s = String(raw).replace(/rp/gi, "").replace(/\s+/g, "").replace(/\./g, "").replace(/,/g, ".")
  const num = Number.parseFloat(s)
  return Number.isFinite(num) ? num : 0
}

const normalizeType = (raw: any): "debit" | "credit" | "" => {
  if (!raw && raw !== 0) return ""
  const s = String(raw).toLowerCase().trim()
  // Common Indonesian labels
  if (["credit", "kredit", "kr", "k", "masuk", "pemasukan", "income", "in"].includes(s)) return "credit"
  if (["debit", "debet", "db", "d", "keluar", "pengeluaran", "expense", "out"].includes(s)) return "debit"
  // If numeric sign present e.g., -1000 or +500
  if (s.startsWith("-")) return "debit"
  if (s.startsWith("+")) return "credit"
  return "" // let user set default
}

const parseDateFlexible = (raw: any): string | null => {
  if (!raw && raw !== 0) return null
  const s = String(raw).trim()

  // Excel date serial number (tanpa SSF)
  const serial = Number(s)
  if (!Number.isNaN(serial) && serial > 25569 && serial < 60000) {
    try {
      const date = new Date(Math.round((serial - 25569) * 86400 * 1000))
      const yyyy = String(date.getFullYear()).padStart(4, "0")
      const mm = String(date.getMonth() + 1).padStart(2, "0")
      const dd = String(date.getDate()).padStart(2, "0")
      return `${yyyy}-${mm}-${dd}`
    } catch {
      // fall through
    }
  }

  // DD/MM/YYYY atau D/M/YYYY
  const dm = s.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})$/)
  if (dm) {
    const d = Number(dm[1])
    const m = Number(dm[2])
    const y = Number(dm[3].length === 2 ? "20" + dm[3] : dm[3])
    if (d >= 1 && d <= 31 && m >= 1 && m <= 12) {
      const yyyy = String(y).padStart(4, "0")
      const mm = String(m).padStart(2, "0")
      const dd = String(d).padStart(2, "0")
      return `${yyyy}-${mm}-${dd}`
    }
  }

  // YYYY-MM-DD atau YYYY/MM/DD
  const ym = s.match(/^(\d{4})[/\-.](\d{1,2})[/\-.](\d{1,2})$/)
  if (ym) {
    const y = Number(ym[1])
    const m = Number(ym[2])
    const d = Number(ym[3])
    if (d >= 1 && d <= 31 && m >= 1 && m <= 12) {
      const yyyy = String(y).padStart(4, "0")
      const mm = String(m).padStart(2, "0")
      const dd = String(d).padStart(2, "0")
      return `${yyyy}-${mm}-${dd}`
    }
  }

  // Last resort
  const dt = new Date(s)
  if (!Number.isNaN(dt.getTime())) {
    const yyyy = String(dt.getFullYear()).padStart(4, "0")
    const mm = String(dt.getMonth() + 1).padStart(2, "0")
    const dd = String(dt.getDate()).padStart(2, "0")
    return `${yyyy}-${mm}-${dd}`
  }

  return null
}

export function ImportTransactions({ onImport }: ImportTransactionsProps) {
  const [fileName, setFileName] = useState("")
  const [headers, setHeaders] = useState<string[]>([])
  const [rows, setRows] = useState<ParsedRow[]>([])
  const [mapping, setMapping] = useState<MappedFields>({
    date: "",
    description: "",
    type: "",
    amount: "",
    category: "",
  })
  const [defaultType, setDefaultType] = useState<"debit" | "credit" | "__none__">("__none__")
  const [defaultCategory, setDefaultCategory] = useState("Lainnya")
  const [error, setError] = useState("")
  const [info, setInfo] = useState("")
  const [importing, setImporting] = useState(false)

  const handleFile = async (file: File) => {
    setError("")
    setInfo("")
    setHeaders([])
    setRows([])
    setMapping({ date: "", description: "", type: "", amount: "", category: "" })
    if (!file) return
    setFileName(file.name)

    try {
      const data = await file.arrayBuffer()
      const XLSXMod: any = await import("xlsx")
      const XLSX = XLSXMod.default || XLSXMod
      const wb = XLSX.read(data, { type: "array" })
      const firstSheetName = wb.SheetNames[0]
      const ws = wb.Sheets[firstSheetName]
      // Use header: 1 to get raw arrays for head detection
      const aoa: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1 })
      if (!aoa || aoa.length === 0) {
        setError("File kosong atau tidak dapat dibaca")
        return
      }
      const head = (aoa[0] as any[]).map((h) => String(h ?? "").trim()).filter(Boolean)
      if (head.length === 0) {
        setError("Tidak menemukan header pada baris pertama")
        return
      }

      const body = aoa
        .slice(1)
        .filter((r) => r.some((cell) => cell !== null && cell !== undefined && String(cell).trim() !== ""))
      const asObjects: ParsedRow[] = body.map((row) => {
        const obj: ParsedRow = {}
        head.forEach((h, i) => {
          obj[h] = row[i]
        })
        return obj
      })

      setHeaders(head)
      setRows(asObjects)
      const guessed = guessMapping(head)
      setMapping(guessed)

      setInfo(`Berhasil membaca ${asObjects.length} baris dari sheet "${firstSheetName}"`)
    } catch (e: any) {
      console.error(e)
      setError("Gagal membaca file. Pastikan format CSV/XLSX valid.")
    }
  }

  const mappedPreview = useMemo(() => {
    if (!rows.length || !mapping) return []
    return rows.slice(0, 100).map((r) => {
      const dateVal = mapping.date ? r[mapping.date] : undefined
      const descVal = mapping.description ? r[mapping.description] : undefined
      const typeVal = mapping.type ? r[mapping.type] : undefined
      const amountVal = mapping.amount ? r[mapping.amount] : undefined
      const categoryVal = mapping.category ? r[mapping.category] : undefined

      const parsedType = normalizeType(typeVal) || defaultType || ""
      const parsedDate = parseDateFlexible(dateVal)
      const parsedAmount = parseCurrencyID(amountVal)
      const parsedCategory = (categoryVal && String(categoryVal).trim()) || defaultCategory || "Lainnya"

      return {
        date: parsedDate,
        description: descVal ? String(descVal) : "",
        type: parsedType,
        amount: parsedAmount,
        category: parsedCategory,
        _raw: r,
      }
    })
  }, [rows, mapping, defaultType, defaultCategory])

  const canImport = useMemo(() => {
    if (!mappedPreview.length) return false
    // At least required fields: description, amount (>0), type (or default), date
    return mappedPreview.some((p) => p.description && p.amount > 0 && p.type && p.date)
  }, [mappedPreview])

  const doImport = () => {
    setError("")
    setImporting(true)
    try {
      const cleaned: Omit<Transaction, "id">[] = mappedPreview
        .filter((p) => p.description && p.amount > 0 && p.type && p.date)
        .map((p) => ({
          date: p.date!,
          description: p.description,
          type: p.type as "debit" | "credit",
          amount: p.amount,
          category: p.category,
        }))

      if (cleaned.length === 0) {
        setError("Tidak ada baris yang valid untuk diimpor.")
        setImporting(false)
        return
      }

      onImport(cleaned)
      setInfo(`Berhasil mengimpor ${cleaned.length} transaksi.`)
    } catch (e: any) {
      console.error(e)
      setError("Terjadi kesalahan saat impor.")
    } finally {
      setImporting(false)
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5" />
            Impor Transaksi dari Excel/CSV
          </CardTitle>
          <CardDescription>
            Unggah file Excel (.xlsx/.xls) atau CSV dengan header. Sesuaikan mapping kolom, preview, lalu impor.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <div className="flex items-center gap-2">
              <Input
                type="file"
                accept=".csv, .xlsx, .xls"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) handleFile(file)
                }}
              />
              <Button asChild variant="outline">
                <a href="/templates/transactions-template.csv" download>
                  <Download className="h-4 w-4 mr-2" />
                  Download Template CSV
                </a>
              </Button>
            </div>
            {fileName && (
              <Badge variant="secondary" className="mt-1">
                {fileName}
              </Badge>
            )}
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          {info && !error && (
            <Alert>
              <CheckCircle2 className="h-4 w-4" />
              <AlertDescription>{info}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {headers.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Mapping Kolom</CardTitle>
            <CardDescription>Sesuaikan kolom dari file ke field aplikasi</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Tanggal</Label>
                <Select
                  value={mapping.date ?? "__none__"}
                  onValueChange={(v) => setMapping((m) => ({ ...m, date: v === "__none__" ? undefined : v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih kolom tanggal" />
                  </SelectTrigger>
                  <SelectContent>
                    {headers.map((h) => (
                      <SelectItem key={h} value={h}>
                        {h}
                      </SelectItem>
                    ))}
                    <SelectItem value="__none__">(Tidak ada)</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">Menerima format dd/mm/yyyy atau yyyy-mm-dd</p>
              </div>

              <div className="space-y-2">
                <Label>Deskripsi</Label>
                <Select
                  value={mapping.description ?? "__none__"}
                  onValueChange={(v) => setMapping((m) => ({ ...m, description: v === "__none__" ? undefined : v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih kolom deskripsi" />
                  </SelectTrigger>
                  <SelectContent>
                    {headers.map((h) => (
                      <SelectItem key={h} value={h}>
                        {h}
                      </SelectItem>
                    ))}
                    <SelectItem value="__none__">(Tidak ada)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Jenis (Debit/Kredit)</Label>
                <Select
                  value={mapping.type ?? "__none__"}
                  onValueChange={(v) => setMapping((m) => ({ ...m, type: v === "__none__" ? undefined : v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih kolom jenis" />
                  </SelectTrigger>
                  <SelectContent>
                    {headers.map((h) => (
                      <SelectItem key={h} value={h}>
                        {h}
                      </SelectItem>
                    ))}
                    <SelectItem value="__none__">(Tidak ada)</SelectItem>
                  </SelectContent>
                </Select>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label className="text-xs">Default Jenis</Label>
                    <Select
                      value={defaultType || "__none__"}
                      onValueChange={(v: "debit" | "credit" | "__none__") => setDefaultType(v === "__none__" ? "" : v)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih default" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">(Tidak ada)</SelectItem>
                        <SelectItem value="credit">Kredit (Pemasukan)</SelectItem>
                        <SelectItem value="debit">Debit (Pengeluaran)</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">Dipakai jika kolom jenis kosong/tidak ada</p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Jumlah</Label>
                <Select
                  value={mapping.amount ?? "__none__"}
                  onValueChange={(v) => setMapping((m) => ({ ...m, amount: v === "__none__" ? undefined : v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih kolom jumlah (Rp)" />
                  </SelectTrigger>
                  <SelectContent>
                    {headers.map((h) => (
                      <SelectItem key={h} value={h}>
                        {h}
                      </SelectItem>
                    ))}
                    <SelectItem value="__none__">(Tidak ada)</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">Bisa berformat Rp 10.000 atau 10,000.00</p>
              </div>

              <div className="space-y-2">
                <Label>Kategori</Label>
                <Select
                  value={mapping.category ?? "__none__"}
                  onValueChange={(v) => setMapping((m) => ({ ...m, category: v === "__none__" ? undefined : v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih kolom kategori" />
                  </SelectTrigger>
                  <SelectContent>
                    {headers.map((h) => (
                      <SelectItem key={h} value={h}>
                        {h}
                      </SelectItem>
                    ))}
                    <SelectItem value="__none__">(Tidak ada)</SelectItem>
                  </SelectContent>
                </Select>
                <div className="space-y-1">
                  <Label className="text-xs">Default Kategori</Label>
                  <Input
                    placeholder="Contoh: F&B, Operasional, Lainnya"
                    value={defaultCategory}
                    onChange={(e) => setDefaultCategory(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {mappedPreview.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Preview Data (maks 100 baris)</CardTitle>
            <CardDescription>
              Baris valid akan diimpor. Pastikan kolom sudah benar. Invalid akan dilewati otomatis.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tanggal</TableHead>
                    <TableHead>Deskripsi</TableHead>
                    <TableHead>Jenis</TableHead>
                    <TableHead>Kategori</TableHead>
                    <TableHead className="text-right">Jumlah (Rp)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mappedPreview.map((p, idx) => (
                    <TableRow key={idx}>
                      <TableCell className={p.date ? "" : "text-red-600"}>{p.date || "Invalid date"}</TableCell>
                      <TableCell className={p.description ? "" : "text-red-600"}>
                        {p.description || "Deskripsi kosong"}
                      </TableCell>
                      <TableCell
                        className={p.type ? (p.type === "credit" ? "text-green-600" : "text-red-600") : "text-red-600"}
                      >
                        {p.type ? (p.type === "credit" ? "Kredit" : "Debit") : "Jenis kosong"}
                      </TableCell>
                      <TableCell>{p.category}</TableCell>
                      <TableCell className={`text-right font-mono ${p.amount > 0 ? "" : "text-red-600"}`}>
                        {p.amount > 0 ? p.amount.toLocaleString("id-ID") : "0"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                Total baris terdeteksi: {rows.length}. Baris valid:{" "}
                {mappedPreview.filter((p) => p.description && p.amount > 0 && p.type && p.date).length}
              </div>
              <Button disabled={!canImport || importing} onClick={doImport} className="flex items-center gap-2">
                <Upload className="h-4 w-4" />
                {importing ? "Mengimpor..." : "Impor ke Transaksi"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

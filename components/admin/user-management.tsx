"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useAuth } from "@/contexts/auth-context"
import { Plus, Trash2, Users, AlertCircle } from "lucide-react"

export function UserManagement() {
  const { user, users, addUser, deleteUser } = useAuth()
  const [isAddingUser, setIsAddingUser] = useState(false)
  const [newUsername, setNewUsername] = useState("")
  const [error, setError] = useState("")

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    if (!newUsername.trim()) {
      setError("Username tidak boleh kosong")
      return
    }

    if (users.some((u) => u.username === newUsername.trim())) {
      setError("Username sudah digunakan")
      return
    }

    addUser({
      username: newUsername.trim(),
      role: "operator",
    })

    setNewUsername("")
    setIsAddingUser(false)
  }

  const handleDeleteUser = (userId: string) => {
    if (userId === user?.id) {
      setError("Tidak dapat menghapus akun sendiri")
      return
    }

    if (confirm("Apakah Anda yakin ingin menghapus user ini?")) {
      deleteUser(userId)
      setError("")
    }
  }

  const operators = users.filter((u) => u.role === "operator")

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Manajemen Operator
          </CardTitle>
          <CardDescription>Kelola akun operator untuk sistem keuangan</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex justify-between items-center mb-4">
            <div>
              <p className="text-sm text-muted-foreground">Total Operator: {operators.length}</p>
            </div>
            <Button onClick={() => setIsAddingUser(true)} disabled={isAddingUser}>
              <Plus className="h-4 w-4 mr-2" />
              Tambah Operator
            </Button>
          </div>

          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {isAddingUser && (
            <Card className="mb-4">
              <CardHeader>
                <CardTitle className="text-lg">Tambah Operator Baru</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAddUser} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="username">Username</Label>
                    <Input
                      id="username"
                      value={newUsername}
                      onChange={(e) => setNewUsername(e.target.value)}
                      placeholder="Masukkan username operator"
                      required
                    />
                    <p className="text-xs text-muted-foreground">Password default akan sama dengan username</p>
                  </div>

                  <div className="flex gap-2">
                    <Button type="submit">Tambah Operator</Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setIsAddingUser(false)
                        setNewUsername("")
                        setError("")
                      }}
                    >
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
                  <TableHead>Username</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Dibuat Tanggal</TableHead>
                  <TableHead>Dibuat Oleh</TableHead>
                  <TableHead className="w-[100px]">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((userData) => (
                  <TableRow key={userData.id}>
                    <TableCell className="font-medium">{userData.username}</TableCell>
                    <TableCell>
                      <Badge variant={userData.role === "admin" ? "default" : "secondary"}>
                        {userData.role === "admin" ? "Admin" : "Operator"}
                      </Badge>
                    </TableCell>
                    <TableCell>{new Date(userData.createdAt).toLocaleDateString("id-ID")}</TableCell>
                    <TableCell>
                      {userData.createdBy
                        ? users.find((u) => u.id === userData.createdBy)?.username || "Unknown"
                        : "System"}
                    </TableCell>
                    <TableCell>
                      {userData.role === "operator" && userData.id !== user?.id && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteUser(userData.id)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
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

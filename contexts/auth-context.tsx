"use client"

import type React from "react"
import { createContext, useContext, useState, useEffect } from "react"

export interface User {
  id: string
  username: string
  role: "admin" | "operator"
  createdAt: string
  createdBy?: string
}

export interface TransactionType {
  id: string
  name: string
  category: string
  type: "debit" | "credit"
  createdAt: string
}

interface AuthContextType {
  user: User | null
  users: User[]
  transactionTypes: TransactionType[]
  login: (username: string, password: string) => Promise<boolean>
  logout: () => void
  addUser: (userData: Omit<User, "id" | "createdAt">) => void
  deleteUser: (userId: string) => void
  addTransactionType: (typeData: Omit<TransactionType, "id" | "createdAt">) => void
  deleteTransactionType: (typeId: string) => void
  updateTransactionType: (typeId: string, typeData: Partial<TransactionType>) => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [users, setUsers] = useState<User[]>([])
  const [transactionTypes, setTransactionTypes] = useState<TransactionType[]>([])

  useEffect(() => {
    // Load data from localStorage
    const savedUser = localStorage.getItem("currentUser")
    const savedUsers = localStorage.getItem("users")
    const savedTransactionTypes = localStorage.getItem("transactionTypes")

    if (savedUser) {
      setUser(JSON.parse(savedUser))
    }

    if (savedUsers) {
      setUsers(JSON.parse(savedUsers))
    } else {
      // Initialize with default admin
      const defaultUsers = [
        {
          id: "1",
          username: "admin",
          role: "admin" as const,
          createdAt: new Date().toISOString(),
        },
      ]
      setUsers(defaultUsers)
      localStorage.setItem("users", JSON.stringify(defaultUsers))
    }

    if (savedTransactionTypes) {
      setTransactionTypes(JSON.parse(savedTransactionTypes))
    } else {
      // Initialize with default transaction types for PS rental business
      const defaultTypes = [
        // Pemasukan (Credit) - Rental Gaming
        {
          id: "1",
          name: "Rental PS Reguler",
          category: "Rental Gaming",
          type: "credit" as const,
          createdAt: new Date().toISOString(),
        },
        {
          id: "2",
          name: "Rental PS VIP",
          category: "Rental Gaming",
          type: "credit" as const,
          createdAt: new Date().toISOString(),
        },
        {
          id: "3",
          name: "Rental PS Private Room",
          category: "Rental Gaming",
          type: "credit" as const,
          createdAt: new Date().toISOString(),
        },
        // Pemasukan (Credit) - F&B
        {
          id: "4",
          name: "Nasi Goreng",
          category: "F&B",
          type: "credit" as const,
          createdAt: new Date().toISOString(),
        },
        {
          id: "5",
          name: "Mie Ayam",
          category: "F&B",
          type: "credit" as const,
          createdAt: new Date().toISOString(),
        },
        {
          id: "6",
          name: "Ayam Geprek",
          category: "F&B",
          type: "credit" as const,
          createdAt: new Date().toISOString(),
        },
        {
          id: "7",
          name: "Sate Ayam",
          category: "F&B",
          type: "credit" as const,
          createdAt: new Date().toISOString(),
        },
        {
          id: "8",
          name: "Es Teh Manis",
          category: "F&B",
          type: "credit" as const,
          createdAt: new Date().toISOString(),
        },
        {
          id: "9",
          name: "Es Jeruk",
          category: "F&B",
          type: "credit" as const,
          createdAt: new Date().toISOString(),
        },
        {
          id: "10",
          name: "Kopi",
          category: "F&B",
          type: "credit" as const,
          createdAt: new Date().toISOString(),
        },
        {
          id: "11",
          name: "Air Mineral",
          category: "F&B",
          type: "credit" as const,
          createdAt: new Date().toISOString(),
        },
        {
          id: "12",
          name: "Keripik",
          category: "F&B",
          type: "credit" as const,
          createdAt: new Date().toISOString(),
        },
        {
          id: "13",
          name: "Biskuit",
          category: "F&B",
          type: "credit" as const,
          createdAt: new Date().toISOString(),
        },
        {
          id: "14",
          name: "Permen",
          category: "F&B",
          type: "credit" as const,
          createdAt: new Date().toISOString(),
        },
        // Pemasukan (Credit) - Services & Events
        {
          id: "15",
          name: "Paket Membership Bulanan",
          category: "Membership",
          type: "credit" as const,
          createdAt: new Date().toISOString(),
        },
        {
          id: "16",
          name: "Event Turnamen Gaming",
          category: "Event",
          type: "credit" as const,
          createdAt: new Date().toISOString(),
        },
        {
          id: "17",
          name: "Private Party Gaming",
          category: "Event",
          type: "credit" as const,
          createdAt: new Date().toISOString(),
        },
        {
          id: "18",
          name: "Coaching Gaming",
          category: "Services",
          type: "credit" as const,
          createdAt: new Date().toISOString(),
        },
        // Pengeluaran (Debit) - Stok & Inventory
        {
          id: "19",
          name: "Pembelian Stok Makanan",
          category: "Pembelian Stok",
          type: "debit" as const,
          createdAt: new Date().toISOString(),
        },
        {
          id: "20",
          name: "Pembelian Stok Minuman",
          category: "Pembelian Stok",
          type: "debit" as const,
          createdAt: new Date().toISOString(),
        },
        {
          id: "21",
          name: "Pembelian Game Baru",
          category: "Pembelian Stok",
          type: "debit" as const,
          createdAt: new Date().toISOString(),
        },
        // Pengeluaran (Debit) - Operasional
        {
          id: "22",
          name: "Sewa Tempat",
          category: "Operasional",
          type: "debit" as const,
          createdAt: new Date().toISOString(),
        },
        {
          id: "23",
          name: "Bayar Listrik",
          category: "Utilitas",
          type: "debit" as const,
          createdAt: new Date().toISOString(),
        },
        {
          id: "24",
          name: "Bayar Internet",
          category: "Utilitas",
          type: "debit" as const,
          createdAt: new Date().toISOString(),
        },
        {
          id: "25",
          name: "Gaji Karyawan",
          category: "SDM",
          type: "debit" as const,
          createdAt: new Date().toISOString(),
        },
        // Pengeluaran (Debit) - Maintenance & Equipment
        {
          id: "26",
          name: "Maintenance PlayStation",
          category: "Maintenance",
          type: "debit" as const,
          createdAt: new Date().toISOString(),
        },
        {
          id: "27",
          name: "Maintenance AC & Elektronik",
          category: "Maintenance",
          type: "debit" as const,
          createdAt: new Date().toISOString(),
        },
        {
          id: "28",
          name: "Pembelian Peralatan Gaming",
          category: "Investasi",
          type: "debit" as const,
          createdAt: new Date().toISOString(),
        },
        {
          id: "29",
          name: "Upgrade Hardware PS",
          category: "Investasi",
          type: "debit" as const,
          createdAt: new Date().toISOString(),
        },
        // Pengeluaran (Debit) - Marketing & Others
        {
          id: "30",
          name: "Promosi & Marketing",
          category: "Marketing",
          type: "debit" as const,
          createdAt: new Date().toISOString(),
        },
        {
          id: "31",
          name: "Supplies Kantor",
          category: "Operasional",
          type: "debit" as const,
          createdAt: new Date().toISOString(),
        },
      ]
      setTransactionTypes(defaultTypes)
      localStorage.setItem("transactionTypes", JSON.stringify(defaultTypes))
    }
  }, [])

  const login = async (username: string, password: string): Promise<boolean> => {
    // Simple authentication - in real app, this would be server-side
    const foundUser = users.find((u) => u.username === username)

    // Default passwords: admin/admin, operator accounts use username as password
    const isValidPassword =
      (username === "admin" && password === "admin") || (foundUser?.role === "operator" && password === username)

    if (foundUser && isValidPassword) {
      setUser(foundUser)
      localStorage.setItem("currentUser", JSON.stringify(foundUser))
      return true
    }
    return false
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem("currentUser")
  }

  const addUser = (userData: Omit<User, "id" | "createdAt">) => {
    const newUser: User = {
      ...userData,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
      createdBy: user?.id,
    }

    const updatedUsers = [...users, newUser]
    setUsers(updatedUsers)
    localStorage.setItem("users", JSON.stringify(updatedUsers))
  }

  const deleteUser = (userId: string) => {
    const updatedUsers = users.filter((u) => u.id !== userId)
    setUsers(updatedUsers)
    localStorage.setItem("users", JSON.stringify(updatedUsers))
  }

  const addTransactionType = (typeData: Omit<TransactionType, "id" | "createdAt">) => {
    const newType: TransactionType = {
      ...typeData,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
    }

    const updatedTypes = [...transactionTypes, newType]
    setTransactionTypes(updatedTypes)
    localStorage.setItem("transactionTypes", JSON.stringify(updatedTypes))
  }

  const deleteTransactionType = (typeId: string) => {
    const updatedTypes = transactionTypes.filter((t) => t.id !== typeId)
    setTransactionTypes(updatedTypes)
    localStorage.setItem("transactionTypes", JSON.stringify(updatedTypes))
  }

  const updateTransactionType = (typeId: string, typeData: Partial<TransactionType>) => {
    const updatedTypes = transactionTypes.map((t) => (t.id === typeId ? { ...t, ...typeData } : t))
    setTransactionTypes(updatedTypes)
    localStorage.setItem("transactionTypes", JSON.stringify(updatedTypes))
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        users,
        transactionTypes,
        login,
        logout,
        addUser,
        deleteUser,
        addTransactionType,
        deleteTransactionType,
        updateTransactionType,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}

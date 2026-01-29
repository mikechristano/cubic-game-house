"use client"

import type React from "react"
import { createContext, useContext, useState, useEffect } from "react"
import { supabase } from "@/lib/supabase-client"
import * as bcrypt from "bcryptjs"

export interface User {
  id: string
  username: string
  role: "admin" | "operator"
  createdAt: string
}

export interface TransactionType {
  id: string
  name: string
  category: string
  type: "debit" | "credit"
  createdAt: string
}

export interface FnbMenuItem {
  id: string
  name: string
  price: number
  category: string
  created_at: string
}

interface AuthContextType {
  user: User | null
  users: User[]
  transactionTypes: TransactionType[]
  fnbMenuItems: FnbMenuItem[]
  login: (username: string, password: string) => Promise<boolean>
  logout: () => void
  addUser: (userData: Omit<User, "id" | "createdAt">, password?: string) => Promise<void>
  deleteUser: (userId: string) => Promise<void>
  addTransactionType: (typeData: Omit<TransactionType, "id" | "createdAt">) => Promise<void>
  deleteTransactionType: (typeId: string) => Promise<void>
  updateTransactionType: (typeId: string, typeData: Partial<TransactionType>) => Promise<void>
  addFnbMenu: (menuData: { name: string; price: number; category?: string }) => Promise<void>
  deleteFnbMenu: (menuId: string) => Promise<void>
  loadTransactionTypes: () => Promise<void>
  loadFnbMenuItems: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [users, setUsers] = useState<User[]>([])
  const [transactionTypes, setTransactionTypes] = useState<TransactionType[]>([])
  const [fnbMenuItems, setFnbMenuItems] = useState<FnbMenuItem[]>([])

  useEffect(() => {
    const initializeApp = async () => {
      // Initialize database tables
      try {
        const response = await fetch("/api/setup-db", { method: "POST" })
        console.log("[v0] Database setup response:", response.status)
      } catch (error) {
        console.error("[v0] Error setting up database:", error)
      }

      // Load current user from localStorage
      const savedUser = localStorage.getItem("currentUser")
      if (savedUser) {
        setUser(JSON.parse(savedUser))
      }

      // Load users from database
      await loadUsers()

      // Load transaction types from database
      await loadTransactionTypes()

      // Load FNB menu items from database
      await loadFnbMenuItems()
    }

    initializeApp()
  }, [])

  // Load users from database
  const loadUsers = async () => {
    try {
      const { data, error } = await supabase.from("users").select("*")

      if (error) {
        console.error("[v0] Error loading users:", error)
        return
      }

      if (data) {
        const users: User[] = data.map((u) => ({
          id: u.id,
          username: u.username,
          role: u.role,
          createdAt: u.created_at,
        }))

        setUsers(users)
      }
    } catch (error) {
      console.error("[v0] Error loading users:", error)
    }
  }

  const login = async (username: string, password: string): Promise<boolean> => {
    try {
      console.log("[v0] Login attempt for username:", username)

      // Query user dari Supabase tabel users berdasarkan username
      const { data: userData, error: userError } = await supabase
        .from("users")
        .select("*")
        .eq("username", username)
        .single()

      console.log("[v0] Database query result:", { userData, userError })

      if (userError || !userData) {
        console.error("[v0] User not found in database:", userError?.message || "Unknown error")
        return false
      }

      console.log("[v0] User found, comparing passwords")
      console.log("[v0] Password hash from DB:", userData.password_hash?.substring(0, 20) + "...")

      // Verify password dengan bcrypt
      const isPasswordValid = await bcrypt.compare(password, userData.password_hash)

      console.log("[v0] Password comparison result:", isPasswordValid)

      if (!isPasswordValid) {
        console.error("[v0] Invalid password for user:", username)
        return false
      }

      // Login berhasil
      const newUser: User = {
        id: userData.id,
        username: userData.username,
        role: userData.role,
        createdAt: userData.created_at,
      }

      console.log("[v0] Login successful for user:", username)
      setUser(newUser)
      localStorage.setItem("currentUser", JSON.stringify(newUser))
      return true
    } catch (error) {
      console.error("[v0] Login error:", error)
      return false
    }
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem("currentUser")
  }

  // DATABASE FUNCTIONS - Users Management
  const addUser = async (userData: Omit<User, "id" | "createdAt">, password?: string) => {
    try {
      console.log("[v0] Adding user:", userData.username)

      // Hash password - use provided password or default to username
      const passwordToHash = password || userData.username
      console.log("[v0] Hashing password...")
      const hashedPassword = await bcrypt.hash(passwordToHash, 10)

      // Insert to Supabase
      console.log("[v0] Inserting user to database...")
      const { data, error } = await supabase
        .from("users")
        .insert([
          {
            username: userData.username,
            password_hash: hashedPassword,
            role: userData.role,
          },
        ])
        .select()

      if (error) {
        console.error("[v0] Error adding user to database:", error)
        throw new Error(`Failed to add user: ${error.message}`)
      }

      console.log("[v0] User added successfully, reloading users list...")
      // Reload users from database to ensure we have the latest data
      await loadUsers()
    } catch (error) {
      console.error("[v0] Error adding user:", error)
      throw error
    }
  }

  const deleteUser = async (userId: string) => {
    try {
      console.log("[v0] Deleting user from database:", userId)

      // Delete from Supabase
      const { error } = await supabase.from("users").delete().eq("id", userId)

      if (error) {
        console.error("[v0] Error deleting user from database:", error)
        throw new Error(`Failed to delete user: ${error.message}`)
      }

      console.log("[v0] User deleted, reloading users list...")
      // Reload users from database
      await loadUsers()
    } catch (error) {
      console.error("[v0] Error deleting user:", error)
      throw error
    }
  }

  // DATABASE FUNCTIONS - FNB Menu Management
  const addFnbMenu = async (menuData: { name: string; price: number; category?: string }) => {
    try {
      const { data, error } = await supabase
        .from("fnb_menu")
        .insert([
          {
            name: menuData.name,
            price: menuData.price || 0,
            category: menuData.category || "Umum",
            is_active: true,
          },
        ])
        .select()

      if (error) {
        console.error("[v0] Error adding FNB menu:", error)
        return
      }

      if (data && data[0]) {
        // Reload transaction types with updated menu
        loadTransactionTypes()
      }
    } catch (error) {
      console.error("[v0] Error adding FNB menu:", error)
    }
  }

  const deleteFnbMenu = async (menuId: string) => {
    try {
      const { error } = await supabase.from("fnb_menu").delete().eq("id", menuId)

      if (error) {
        console.error("[v0] Error deleting FNB menu:", error)
        return
      }

      loadTransactionTypes()
    } catch (error) {
      console.error("[v0] Error deleting FNB menu:", error)
    }
  }

  // DATABASE FUNCTIONS - Transaction Types Management
  const addTransactionType = async (typeData: Omit<TransactionType, "id" | "createdAt">) => {
    try {
      // Insert to Supabase
      const { data, error } = await supabase
        .from("transaction_categories")
        .insert([
          {
            name: typeData.name,
            type: typeData.type,
          },
        ])
        .select()

      if (error) {
        console.error("[v0] Error adding transaction type to database:", error)
        return
      }

      if (data && data[0]) {
        const newType: TransactionType = {
          id: data[0].id,
          name: data[0].name,
          category: typeData.category,
          type: data[0].type,
          createdAt: data[0].created_at,
        }

        const updatedTypes = [...transactionTypes, newType]
        setTransactionTypes(updatedTypes)
        localStorage.setItem("transactionTypes", JSON.stringify(updatedTypes))
      }
    } catch (error) {
      console.error("[v0] Error adding transaction type:", error)
    }
  }

  const deleteTransactionType = async (typeId: string) => {
    try {
      // Delete from Supabase
      const { error } = await supabase.from("transaction_categories").delete().eq("id", typeId)

      if (error) {
        console.error("[v0] Error deleting transaction type from database:", error)
        return
      }

      const updatedTypes = transactionTypes.filter((t) => t.id !== typeId)
      setTransactionTypes(updatedTypes)
      localStorage.setItem("transactionTypes", JSON.stringify(updatedTypes))
    } catch (error) {
      console.error("[v0] Error deleting transaction type:", error)
    }
  }

  const updateTransactionType = async (typeId: string, typeData: Partial<TransactionType>) => {
    try {
      // Update in Supabase
      const { error } = await supabase
        .from("transaction_categories")
        .update({
          name: typeData.name,
          type: typeData.type,
        })
        .eq("id", typeId)

      if (error) {
        console.error("[v0] Error updating transaction type in database:", error)
        return
      }

      const updatedTypes = transactionTypes.map((t) => (t.id === typeId ? { ...t, ...typeData } : t))
      setTransactionTypes(updatedTypes)
      localStorage.setItem("transactionTypes", JSON.stringify(updatedTypes))
    } catch (error) {
      console.error("[v0] Error updating transaction type:", error)
    }
  }

  // Load transaction types from database
  const loadTransactionTypes = async () => {
    try {
      const { data, error } = await supabase.from("transaction_categories").select("*").order("created_at", { ascending: true })

      if (error) {
        console.error("[v0] Error loading transaction types:", error)
        return
      }

      if (data) {
        const types: TransactionType[] = data.map((t) => ({
          id: t.id,
          name: t.name,
          category: t.name, // Use name as category for now
          type: t.type,
          createdAt: t.created_at,
        }))

        setTransactionTypes(types)
      }
    } catch (error) {
      console.error("[v0] Error loading transaction types:", error)
    }
  }

  const loadFnbMenuItems = async () => {
    try {
      const { data, error } = await supabase.from("fnb_menu").select("*").order("created_at", { ascending: true })

      if (error) {
        console.error("[v0] Error loading FNB menu items:", error)
        return
      }

      if (data) {
        const menuItems: FnbMenuItem[] = data.map((m) => ({
          id: m.id,
          name: m.name,
          price: m.price,
          category: m.category,
          created_at: m.created_at,
        }))

        setFnbMenuItems(menuItems)
      }
    } catch (error) {
      console.error("[v0] Error loading FNB menu items:", error)
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        users,
        transactionTypes,
        fnbMenuItems,
        login,
        logout,
        addUser,
        deleteUser,
        addTransactionType,
        deleteTransactionType,
        updateTransactionType,
        addFnbMenu,
        deleteFnbMenu,
        loadTransactionTypes,
        loadFnbMenuItems,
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

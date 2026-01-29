import { supabase } from "./supabase-client"
import type { Transaction } from "@/app/page"

// TRANSACTIONS - Query from Supabase only
export async function addTransaction(transaction: Omit<Transaction, "id">, userId: string) {
  const { data, error } = await supabase
    .from("transactions")
    .insert([
      {
        user_id: userId,
        date: transaction.date,
        description: transaction.description,
        type: transaction.type,
        amount: transaction.amount,
        category: transaction.category,
      },
    ])
    .select()

  if (error) throw error
  return data
}

export async function getTransactions(userId: string) {
  const { data, error } = await supabase
    .from("transactions")
    .select("*")
    .eq("user_id", userId)
    .order("date", { ascending: false })

  if (error) throw error
  return data || []
}

export async function deleteTransaction(id: string) {
  const { error } = await supabase
    .from("transactions")
    .delete()
    .eq("id", id)

  if (error) throw error
}

export async function deleteAllTransactions(userId: string) {
  const { error } = await supabase
    .from("transactions")
    .delete()
    .eq("user_id", userId)

  if (error) throw error
}

export async function importTransactions(transactions: Array<Omit<Transaction, "id">>, userId: string) {
  const data = transactions.map((t) => ({
    user_id: userId,
    date: t.date,
    description: t.description,
    type: t.type,
    amount: t.amount,
    category: t.category,
  }))

  const { error } = await supabase.from("transactions").insert(data)

  if (error) throw error
}

// AUTH
export async function signUp(email: string, password: string) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
  })

  if (error) throw error
  return data
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) throw error
  return data
}

export async function signOut() {
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}

export async function getCurrentUser() {
  const { data } = await supabase.auth.getUser()
  return data.user
}

// FNB MENU
export async function getFnbMenu() {
  const { data, error } = await supabase
    .from("fnb_menu")
    .select("*")
    .eq("is_active", true)

  if (error) throw error
  return data || []
}

// ROOM TYPES
export async function getRoomTypes() {
  const { data, error } = await supabase
    .from("room_types")
    .select("*")
    .eq("is_active", true)

  if (error) throw error
  return data || []
}

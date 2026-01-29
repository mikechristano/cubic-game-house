import { supabase } from "@/lib/supabase-client"

export async function POST(request: Request) {
  try {
    console.log("[v0] Starting database setup...")

    // Check if users table exists by trying to query it
    const { data: existingAdmin, error: queryError } = await supabase
      .from("users")
      .select("id")
      .eq("username", "admin")
      .maybeSingle()

    console.log("[v0] Query result:", { existingAdmin, queryError })

    // If table doesn't exist, the error will indicate that
    // For now, just ensure admin user exists
    if (!queryError || !existingAdmin) {
      // Try to insert/update admin user
      const { error: upsertError } = await supabase.from("users").upsert(
        [
          {
            username: "admin",
            password_hash: "$2a$10$N9qo8uLOickgx2ZMRZoMyu9Kd7aq.FLGh8C7HKlh8aXEQPvGxdU4O",
            role: "admin",
          },
        ],
        { onConflict: "username" }
      )

      if (upsertError) {
        console.error("[v0] Error upserting admin:", upsertError)
      } else {
        console.log("[v0] Admin user ensured in database")
      }
    }

    return Response.json({ success: true, message: "Database check completed" })
  } catch (error) {
    console.error("[v0] Setup error:", error)
    return Response.json({ success: false, error: String(error) }, { status: 500 })
  }
}

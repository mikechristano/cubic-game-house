// File: cek-model.js
const { GoogleGenerativeAI } = require("@google/generative-ai");

// MASUKKAN API KEY BARU ANDA DI SINI (Hanya untuk tes)
const API_KEY = "AIzaSyDL7vVNpBab_cl_LPKP6DKbjhF2j-12XXU"; // <--- Ganti dengan Key dari AI Studio

async function listModels() {
  const genAI = new GoogleGenerativeAI(API_KEY);
  
  try {
    console.log("Menghubungi server Google...");
    // Minta daftar model yang tersedia untuk akun ini
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    
    // Kita coba generate text simple
    const result = await model.generateContent("Tes koneksi. Jawab 'Halo' jika berhasil.");
    const response = await result.response;
    console.log("✅ SUKSES! Model gemini-1.5-flash ditemukan.");
    console.log("Response:", response.text());
    
  } catch (error) {
    console.error("❌ ERROR TERJADI:");
    console.error(error.message);
    
    // Jika gagal, kita coba lihat model apa yang BOLEH dipakai
    console.log("\n--- Mencoba mengambil daftar model yang tersedia ---");
    // Note: List models tidak selalu tersedia via SDK direct method di versi lama, 
    // tapi kita lihat error message utamanya dulu.
  }
}

listModels();
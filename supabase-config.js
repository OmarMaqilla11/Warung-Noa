/* WARUNG NOA - SUPABASE */
const SUPABASE_URL = "https://wyrcnotyszdmhuafxnif.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_CWGBkobCPL9dLcjOi-4E4Q_FsK2zNGw";

if (window.supabase) {
    window.supabaseClient = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_ANON_KEY
    );
    console.log("Koneksi Supabase berhasil dibuat!");
} else {
    console.error("Supabase SDK belum berhasil dimuat.");
}
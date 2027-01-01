
/* =========================================
   WARUNG NOA - CUSTOMER JAVASCRIPT
========================================= */


/* 1. PENGATURAN */

const NOMOR_WHATSAPP = "6281310020266";

const supabaseClient = window.supabaseClient;

let daftarProduk = [];

let keranjang = [];

let kategoriAktif = "Semua";

try {
    const dataKeranjang = JSON.parse(
        localStorage.getItem("warungNoaKeranjang")
    );

    keranjang = Array.isArray(dataKeranjang) ? dataKeranjang : [];
} catch (error) {
    keranjang = [];
}


/* 2. MENGAMBIL ELEMEN HTML */

const productList = document.getElementById("productList");
const emptyProducts = document.getElementById("emptyProducts");
const searchInput = document.getElementById("searchInput");
const categoryList = document.getElementById("categoryList");

const homeRecommendations = document.getElementById("homeRecommendations");
const homeCheapProducts = document.getElementById("homeCheapProducts");

const cartItems = document.getElementById("cartItems");
const cartTotal = document.getElementById("cartTotal");
const cartCount = document.getElementById("cartCount");
const cartCountText = document.getElementById("cartCountText");
const checkoutButton = document.getElementById("checkoutButton");


/* 3. FORMAT RUPIAH */

function formatRupiah(angka) {
    return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        minimumFractionDigits: 0
    }).format(Number(angka) || 0);
}


/* 4. MENGAMANKAN TEKS HTML */

function escapeHTML(teks) {
    return String(teks ?? "").replace(/[&<>"']/g, karakter => {
        const daftar = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return daftar[karakter];
    });
}


/* 5. NAVIGASI HALAMAN */

function pindahHalaman(namaHalaman) {
    const halamanTujuan = document.getElementById(namaHalaman);

    if (!halamanTujuan || !halamanTujuan.classList.contains("app-page")) {
        return;
    }

    document.querySelectorAll(".app-page").forEach(halaman => {
        halaman.classList.remove("active-page");
    });

    halamanTujuan.classList.add("active-page");

    document.querySelectorAll(".nav-item").forEach(tombol => {
        tombol.classList.toggle(
            "active",
            tombol.dataset.page === namaHalaman
        );
    });

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

    if (namaHalaman === "keranjang") {
        tampilkanKeranjang();
    }
}

document.addEventListener("click", function(event) {
    const tombolHalaman = event.target.closest("[data-page]");

    if (!tombolHalaman) return;

    event.preventDefault();

    pindahHalaman(tombolHalaman.dataset.page);
});


/* 6. MENGAMBIL PRODUK DARI SUPABASE */

async function ambilProduk() {
    if (!supabaseClient) {
        tampilkanPesanProduk(
            "Koneksi Supabase belum tersedia. Periksa supabase-config.js."
        );
        return;
    }

    productList.innerHTML = `
        <p class="loading-message">Sedang memuat produk...</p>
    `;

    const { data, error } = await supabaseClient
        .from("products")
        .select("*")
        .eq("is_active", true)
        .gt("stock", 0)
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Gagal mengambil produk:", error);

        tampilkanPesanProduk(
            "Gagal memuat produk. Silakan coba lagi."
        );

        return;
    }

    daftarProduk = data || [];

    tampilkanProduk();
    tampilkanProdukBeranda();
    tampilkanKeranjang();
}


/* 7. PESAN KOSONG PRODUK */

function tampilkanPesanProduk(pesan) {
    productList.innerHTML = `
        <div class="empty-state">
            <span>📦</span>
            <h3>Produk belum tersedia</h3>
            <p>${escapeHTML(pesan)}</p>
        </div>
    `;
}


/* 8. MEMBUAT KARTU PRODUK */

function buatKartuProduk(produk) {
    const gambar = produk.image_url
        ? `
            <img
                src="${escapeHTML(produk.image_url)}"
                alt="${escapeHTML(produk.name)}"
                class="product-image"
                loading="lazy"
                onerror="this.style.display='none'; this.nextElementSibling.style.display='grid';"
            >
            <div class="product-image-placeholder" style="display:none;">
                🛍️
            </div>
        `
        : `
            <div class="product-image-placeholder">
                🛍️
            </div>
        `;

    return `
        <article class="product-card">

            ${gambar}

            <div class="product-info">

                <span class="product-category">
                    ${escapeHTML(produk.category)}
                </span>

                <h3 class="product-name">
                    ${escapeHTML(produk.name)}
                </h3>

                <p class="product-price">
                    ${formatRupiah(produk.price)}
                </p>

                <p class="product-stock">
                    Stok tersedia: ${Number(produk.stock)}
                </p>

                <button
                    type="button"
                    class="add-cart-button"
                    data-id="${escapeHTML(produk.id)}"
                >
                    + Tambah ke Keranjang
                </button>

            </div>

        </article>
    `;
}


/* 9. MENAMPILKAN KATALOG PRODUK */

function tampilkanProduk() {
    const kataKunci = searchInput.value
        .trim()
        .toLowerCase();

    const hasilFilter = daftarProduk.filter(produk => {
        const cocokNama = produk.name
            .toLowerCase()
            .includes(kataKunci);

        const cocokKategori =
            kategoriAktif === "Semua" ||
            produk.category === kategoriAktif;

        return cocokNama && cocokKategori;
    });

    productList.innerHTML = hasilFilter
        .map(produk => buatKartuProduk(produk))
        .join("");

    emptyProducts.classList.toggle(
        "hidden",
        hasilFilter.length !== 0
    );
}


/* 10. MENAMPILKAN PRODUK BERANDA */

function tampilkanProdukBeranda() {
    const produkRekomendasi = daftarProduk.slice(0, 4);

    const produkMurah = [...daftarProduk]
        .sort((a, b) => Number(a.price) - Number(b.price))
        .slice(0, 4);

    homeRecommendations.innerHTML = produkRekomendasi.length
        ? produkRekomendasi.map(buatKartuProduk).join("")
        : `
            <p class="empty-home-message">
                Belum ada rekomendasi produk.
            </p>
        `;

    homeCheapProducts.innerHTML = produkMurah.length
        ? produkMurah.map(buatKartuProduk).join("")
        : `
            <p class="empty-home-message">
                Belum ada produk tersedia.
            </p>
        `;
}


/* 11. PENCARIAN PRODUK */

searchInput.addEventListener("input", tampilkanProduk);


/* 12. FILTER KATEGORI */

categoryList.addEventListener("click", function(event) {
    const tombol = event.target.closest(".category-button");

    if (!tombol) return;

    kategoriAktif = tombol.dataset.category;

    document.querySelectorAll(".category-button").forEach(item => {
        item.classList.remove("active");
    });

    tombol.classList.add("active");

    tampilkanProduk();
});


/* 13. TOMBOL TAMBAH KE KERANJANG */

document.addEventListener("click", function(event) {
    const tombol = event.target.closest(".add-cart-button");

    if (!tombol) return;

    tambahKeKeranjang(tombol.dataset.id);
});


/* 14. MENAMBAHKAN PRODUK */

function tambahKeKeranjang(idProduk) {
    const produk = daftarProduk.find(
        item => String(item.id) === String(idProduk)
    );

    if (!produk) {
        alert("Produk tidak ditemukan.");
        return;
    }

    const itemKeranjang = keranjang.find(
        item => String(item.id) === String(idProduk)
    );

    if (itemKeranjang) {
        if (itemKeranjang.quantity >= Number(produk.stock)) {
            alert("Jumlah produk sudah mencapai batas stok.");
            return;
        }

        itemKeranjang.quantity++;
        itemKeranjang.stock = Number(produk.stock);
    } else {
        keranjang.push({
            id: produk.id,
            name: produk.name,
            price: Number(produk.price),
            image_url: produk.image_url || "",
            quantity: 1,
            stock: Number(produk.stock)
        });
    }

    simpanKeranjang();
    tampilkanKeranjang();
}


/* 15. MENYIMPAN KERANJANG */

function simpanKeranjang() {
    localStorage.setItem(
        "warungNoaKeranjang",
        JSON.stringify(keranjang)
    );
}


/* 16. MENAMPILKAN KERANJANG */

function tampilkanKeranjang() {
    if (keranjang.length === 0) {
        cartItems.innerHTML = `
            <div class="empty-state">
                <span>🛒</span>
                <h3>Keranjang masih kosong</h3>
                <p>Yuk, pilih produk yang kamu butuhkan.</p>
            </div>
        `;
    } else {
        cartItems.innerHTML = keranjang.map(item => `
            <div class="cart-item">

                <div>
                    <h4>${escapeHTML(item.name)}</h4>

                    <p>
                        ${formatRupiah(item.price * item.quantity)}
                    </p>
                </div>

                <div class="cart-controls">

                    <button
                        type="button"
                        class="quantity-button"
                        data-action="kurang"
                        data-id="${escapeHTML(item.id)}"
                        aria-label="Kurangi jumlah">
                        −
                    </button>

                    <span class="cart-quantity">
                        ${Number(item.quantity)}
                    </span>

                    <button
                        type="button"
                        class="quantity-button"
                        data-action="tambah"
                        data-id="${escapeHTML(item.id)}"
                        aria-label="Tambah jumlah">
                        +
                    </button>

                    <button
                        type="button"
                        data-action="hapus"
                        data-id="${escapeHTML(item.id)}">
                        Hapus
                    </button>

                </div>

            </div>
        `).join("");
    }

    hitungTotal();
}


/* 17. AKSI JUMLAH DAN HAPUS KERANJANG */

cartItems.addEventListener("click", function(event) {
    const tombol = event.target.closest("button");

    if (!tombol) return;

    const id = tombol.dataset.id;
    const aksi = tombol.dataset.action;

    const item = keranjang.find(
        produk => String(produk.id) === String(id)
    );

    if (!item) return;

    if (aksi === "tambah") {
        const produkTerbaru = daftarProduk.find(
            produk => String(produk.id) === String(id)
        );

        const stokTersedia = produkTerbaru
            ? Number(produkTerbaru.stock)
            : Number(item.stock);

        if (item.quantity >= stokTersedia) {
            alert("Stok produk tidak mencukupi.");
            return;
        }

        item.quantity++;
    }

    if (aksi === "kurang") {
        item.quantity--;

        if (item.quantity <= 0) {
            keranjang = keranjang.filter(
                produk => String(produk.id) !== String(id)
            );
        }
    }

    if (aksi === "hapus") {
        keranjang = keranjang.filter(
            produk => String(produk.id) !== String(id)
        );
    }

    simpanKeranjang();
    tampilkanKeranjang();
});


/* 18. MENGHITUNG TOTAL */

function hitungTotal() {
    const total = keranjang.reduce((jumlah, item) => {
        return jumlah + (
            Number(item.price) * Number(item.quantity)
        );
    }, 0);

    const jumlahProduk = keranjang.reduce((jumlah, item) => {
        return jumlah + Number(item.quantity);
    }, 0);

    cartTotal.textContent = formatRupiah(total);
    cartCount.textContent = jumlahProduk;
    cartCountText.textContent = `${jumlahProduk} produk`;

    checkoutButton.disabled = keranjang.length === 0;
}


/* 19. CHECKOUT WHATSAPP */

checkoutButton.addEventListener("click", function() {
    if (keranjang.length === 0) {
        alert("Keranjang masih kosong.");
        return;
    }

    let pesan = "Halo Warung Noa, saya ingin memesan:%0A%0A";

    let total = 0;

    keranjang.forEach((item, index) => {
        const subtotal = Number(item.price) * Number(item.quantity);

        total += subtotal;

        pesan += `${index + 1}. ${item.name}%0A`;
        pesan += `   Jumlah: ${item.quantity}%0A`;
        pesan += `   Harga: ${formatRupiah(subtotal)}%0A%0A`;
    });

    pesan += `Total belanja: ${formatRupiah(total)}%0A%0A`;
    pesan += "Mohon konfirmasi ketersediaan dan pesanan saya. Terima kasih.";

    const url = `https://wa.me/${NOMOR_WHATSAPP}?text=${pesan}`;

    window.open(url, "_blank", "noopener,noreferrer");
});


/* 20. JALANKAN WEBSITE */

tampilkanKeranjang();
ambilProduk();

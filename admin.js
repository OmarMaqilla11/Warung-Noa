
const supabaseClient = window.supabaseClient;

let produkAdmin = [];
let gambarLama = "";
const BATAS_STOK_MENIPIS = 5;

const loginSection = document.getElementById("loginSection");
const adminPanel = document.getElementById("adminPanel");
const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");
const logoutButton = document.getElementById("logoutButton");

const productForm = document.getElementById("productForm");
const productList = document.getElementById("productList");
const productMessage = document.getElementById("productMessage");

const productId = document.getElementById("productId");
const productName = document.getElementById("productName");
const productPrice = document.getElementById("productPrice");
const productCategory = document.getElementById("productCategory");
const productStock = document.getElementById("productStock");
const productDescription = document.getElementById("productDescription");
const productImage = document.getElementById("productImage");

const formTitle = document.getElementById("formTitle");
const cancelEdit = document.getElementById("cancelEdit");

const adminSearch = document.getElementById("adminSearch");
const adminCategoryFilter = document.getElementById("adminCategoryFilter");
const adminStatusFilter = document.getElementById("adminStatusFilter");

function rupiah(angka) {
    return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0
    }).format(Number(angka) || 0);
}

function teksAman(teks) {
    return String(teks ?? "").replace(/[&<>"']/g, karakter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[karakter]);
}

function tampilkanPesan(elemen, pesan, berhasil = false) {
    if (!elemen) return;

    elemen.textContent = pesan;
    elemen.style.color = berhasil ? "#16803c" : "#d62828";
}

async function cekAdmin(userId) {
    const { data, error } = await supabaseClient
        .from("admin_users")
        .select("user_id")
        .eq("user_id", userId)
        .maybeSingle();

    if (error) {
        console.error("Gagal memeriksa admin:", error);
        return false;
    }

    return Boolean(data);
}

async function cekSesi() {
    if (!supabaseClient) {
        tampilkanPesan(loginMessage, "Koneksi Supabase belum tersedia.");
        return;
    }

    const { data, error } = await supabaseClient.auth.getSession();

    if (error) {
        tampilkanPesan(loginMessage, error.message);
        return;
    }

    const user = data.session?.user;

    if (!user) {
        tampilkanLogin();
        return;
    }

    const adminValid = await cekAdmin(user.id);

    if (!adminValid) {
        await supabaseClient.auth.signOut();
        tampilkanLogin();
        tampilkanPesan(loginMessage, "Akun ini tidak memiliki akses admin.");
        return;
    }

    tampilkanDashboard();
    await ambilProduk();
}

function tampilkanLogin() {
    loginSection.hidden = false;
    adminPanel.hidden = true;
}

function tampilkanDashboard() {
    loginSection.hidden = true;
    adminPanel.hidden = false;
}

loginForm.addEventListener("submit", async event => {
    event.preventDefault();

    const email = document.getElementById("adminEmail").value.trim();
    const password = document.getElementById("adminPassword").value;

    const tombol = loginForm.querySelector('button[type="submit"]');

    if (tombol) tombol.disabled = true;
    tampilkanPesan(loginMessage, "Sedang masuk...", true);

    const { data, error } = await supabaseClient.auth.signInWithPassword({
        email,
        password
    });

    if (tombol) tombol.disabled = false;

    if (error) {
        tampilkanPesan(loginMessage, "Login gagal: " + error.message);
        return;
    }

    const adminValid = await cekAdmin(data.user.id);

    if (!adminValid) {
        await supabaseClient.auth.signOut();
        tampilkanPesan(loginMessage, "Akun ini tidak terdaftar sebagai admin.");
        return;
    }

    tampilkanDashboard();
    await ambilProduk();
});

logoutButton.addEventListener("click", async () => {
    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        alert("Gagal logout: " + error.message);
        return;
    }

    tampilkanLogin();
    loginForm.reset();
});

async function ambilProduk() {
    productList.innerHTML = "<p>Memuat produk...</p>";

    const { data, error } = await supabaseClient
        .from("products")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        console.error(error);
        productList.innerHTML = "<p>Gagal memuat produk.</p>";
        tampilkanPesan(productMessage, error.message);
        return;
    }

    produkAdmin = data || [];

    perbaruiStatistik();
    perbaruiFilterKategori();
    renderProdukAdmin();
}

function perbaruiStatistik() {
    const total = produkAdmin.length;
    const aktif = produkAdmin.filter(p => p.is_active).length;
    const menipis = produkAdmin.filter(
        p => Number(p.stock) > 0 && Number(p.stock) <= BATAS_STOK_MENIPIS
    ).length;
    const habis = produkAdmin.filter(p => Number(p.stock) <= 0).length;

    document.getElementById("totalProducts").textContent = total;
    document.getElementById("activeProducts").textContent = aktif;
    document.getElementById("lowStockProducts").textContent = menipis;
    document.getElementById("outOfStockProducts").textContent = habis;
}

function perbaruiFilterKategori() {
    const kategoriLama = adminCategoryFilter.value;

    const kategori = [...new Set(
        produkAdmin
            .map(p => p.category)
            .filter(Boolean)
    )].sort();

    adminCategoryFilter.innerHTML =
        '<option value="">Semua kategori</option>' +
        kategori.map(item =>
            `<option value="${teksAman(item)}">${teksAman(item)}</option>`
        ).join("");

    if (kategori.includes(kategoriLama)) {
        adminCategoryFilter.value = kategoriLama;
    }
}

function renderProdukAdmin() {
    const kataKunci = adminSearch.value.trim().toLowerCase();
    const kategoriDipilih = adminCategoryFilter.value;
    const statusDipilih = adminStatusFilter.value;

    const hasil = produkAdmin.filter(p => {
        const cocokNama = p.name.toLowerCase().includes(kataKunci);
        const cocokKategori = !kategoriDipilih || p.category === kategoriDipilih;

        let cocokStatus = true;

        if (statusDipilih === "aktif") {
            cocokStatus = p.is_active && Number(p.stock) > 0;
        } else if (statusDipilih === "nonaktif") {
            cocokStatus = !p.is_active;
        } else if (statusDipilih === "habis") {
            cocokStatus = Number(p.stock) <= 0;
        } else if (statusDipilih === "menipis") {
            cocokStatus =
                Number(p.stock) > 0 &&
                Number(p.stock) <= BATAS_STOK_MENIPIS;
        }

        return cocokNama && cocokKategori && cocokStatus;
    });

    if (hasil.length === 0) {
        productList.innerHTML = "<p>Produk tidak ditemukan.</p>";
        return;
    }

    productList.innerHTML = hasil.map(p => {
        const stok = Number(p.stock) || 0;

        let status = "Aktif";
        let statusClass = "active";

        if (stok <= 0 || !p.is_active) {
            status = "Nonaktif";
            statusClass = "inactive";
        } else if (stok <= BATAS_STOK_MENIPIS) {
            status = "Stok menipis";
            statusClass = "low";
        }

        const gambar = p.image_url
            ? `<img class="admin-product-image" src="${teksAman(p.image_url)}" alt="${teksAman(p.name)}" onerror="this.style.display='none'">`
            : `<div class="admin-product-image">No Image</div>`;

        return `
            <div class="admin-product-item" data-id="${teksAman(p.id)}">
                ${gambar}

                <div class="admin-product-info">
                    <h3>${teksAman(p.name)}</h3>
                    <p>${teksAman(p.category)}</p>
                    <strong>${rupiah(p.price)}</strong>
                    <p>Stok: ${stok}</p>
                    <span class="admin-status ${statusClass}">
                        ${status}
                    </span>
                </div>

                <div class="admin-product-actions">
                    <div class="stock-control">
                        <button type="button" data-action="stok-kurang" data-id="${teksAman(p.id)}">−</button>
                        <strong>${stok}</strong>
                        <button type="button" data-action="stok-tambah" data-id="${teksAman(p.id)}">+</button>
                    </div>

                    <button type="button" data-action="edit" data-id="${teksAman(p.id)}">
                        Edit
                    </button>

                    <button type="button" data-action="hapus" data-id="${teksAman(p.id)}">
                        Hapus
                    </button>
                </div>
            </div>
        `;
    }).join("");
}

adminSearch.addEventListener("input", renderProdukAdmin);
adminCategoryFilter.addEventListener("change", renderProdukAdmin);
adminStatusFilter.addEventListener("change", renderProdukAdmin);

async function ubahStok(id, perubahan) {
    const produk = produkAdmin.find(p => String(p.id) === String(id));
    if (!produk) return;

    const stokBaru = Math.max(0, Number(produk.stock) + perubahan);

    if (stokBaru === Number(produk.stock)) return;

    const tombolTerkait = productList.querySelectorAll(
        `button[data-id="${CSS.escape(String(id))}"]`
    );

    tombolTerkait.forEach(tombol => tombol.disabled = true);

    const { error } = await supabaseClient
        .from("products")
        .update({
            stock: stokBaru,
            is_active: stokBaru > 0
        })
        .eq("id", id);

    if (error) {
        alert("Gagal mengubah stok: " + error.message);
        tombolTerkait.forEach(tombol => tombol.disabled = false);
        return;
    }

    produk.stock = stokBaru;
    produk.is_active = stokBaru > 0;

    perbaruiStatistik();
    renderProdukAdmin();
}

productList.addEventListener("click", async event => {
    const tombol = event.target.closest("button[data-action]");
    if (!tombol) return;

    const id = tombol.dataset.id;
    const aksi = tombol.dataset.action;

    if (aksi === "stok-tambah") {
        await ubahStok(id, 1);
    } else if (aksi === "stok-kurang") {
        await ubahStok(id, -1);
    } else if (aksi === "edit") {
        mulaiEdit(id);
    } else if (aksi === "hapus") {
        await hapusProduk(id);
    }
});

function mulaiEdit(id) {
    const produk = produkAdmin.find(p => String(p.id) === String(id));
    if (!produk) return;

    productId.value = produk.id;
    productName.value = produk.name;
    productPrice.value = produk.price;
    productCategory.value = produk.category;
    productStock.value = produk.stock;
    productDescription.value = produk.description || "";

    gambarLama = produk.image_url || "";

    formTitle.textContent = "Edit Produk";
    cancelEdit.hidden = false;

    tampilkanPesan(productMessage, "Mode edit produk.", true);

    productForm.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

async function hapusProduk(id) {
    const produk = produkAdmin.find(p => String(p.id) === String(id));
    if (!produk) return;

    const yakin = confirm(`Hapus produk "${produk.name}"?`);
    if (!yakin) return;

    const { error } = await supabaseClient
        .from("products")
        .delete()
        .eq("id", id);

    if (error) {
        alert("Gagal menghapus produk: " + error.message);
        return;
    }

    produkAdmin = produkAdmin.filter(p => String(p.id) !== String(id));

    perbaruiStatistik();
    perbaruiFilterKategori();
    renderProdukAdmin();

    tampilkanPesan(productMessage, "Produk berhasil dihapus.", true);
}

async function unggahGambar(file) {
    if (!file) return gambarLama;

    const tipeDiizinkan = [
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/gif"
    ];

    if (!tipeDiizinkan.includes(file.type)) {
        throw new Error("Format gambar harus JPG, PNG, WebP, atau GIF.");
    }

    if (file.size > 5 * 1024 * 1024) {
        throw new Error("Ukuran gambar maksimal 5 MB.");
    }

    const ekstensi = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
        "image/gif": "gif"
    }[file.type];

    const namaFile = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ekstensi}`;

    const { error } = await supabaseClient.storage
        .from("produk")
        .upload(namaFile, file, {
            cacheControl: "3600",
            upsert: false,
            contentType: file.type
        });

    if (error) throw error;

    const { data } = supabaseClient.storage
        .from("produk")
        .getPublicUrl(namaFile);

    return data.publicUrl;
}

productForm.addEventListener("submit", async event => {
    event.preventDefault();

    const nama = productName.value.trim();
    const kategori = productCategory.value.trim();
    const harga = Number(productPrice.value);
    const stok = Number(productStock.value);
    const deskripsi = productDescription.value.trim();

    if (!nama || !kategori) {
        tampilkanPesan(productMessage, "Nama dan kategori wajib diisi.");
        return;
    }

    if (!Number.isFinite(harga) || harga < 0) {
        tampilkanPesan(productMessage, "Harga tidak valid.");
        return;
    }

    if (!Number.isInteger(stok) || stok < 0) {
        tampilkanPesan(productMessage, "Stok harus berupa angka bulat minimal 0.");
        return;
    }

    const tombolSimpan = productForm.querySelector('button[type="submit"]');

    if (tombolSimpan) tombolSimpan.disabled = true;

    tampilkanPesan(productMessage, "Sedang menyimpan produk...", true);

    try {
        const gambar = await unggahGambar(productImage.files[0]);

        const dataProduk = {
            name: nama,
            category: kategori,
            price: harga,
            stock: stok,
            description: deskripsi,
            image_url: gambar,
            is_active: stok > 0
        };

        let hasil;

        if (productId.value) {
            hasil = await supabaseClient
                .from("products")
                .update(dataProduk)
                .eq("id", productId.value);
        } else {
            hasil = await supabaseClient
                .from("products")
                .insert([dataProduk]);
        }

        if (hasil.error) throw hasil.error;

        productForm.reset();
        productId.value = "";
        gambarLama = "";

        formTitle.textContent = "Tambah Produk";
        cancelEdit.hidden = true;

        tampilkanPesan(productMessage, "Produk berhasil disimpan.", true);

        await ambilProduk();

    } catch (error) {
        console.error(error);
        tampilkanPesan(productMessage, "Gagal menyimpan: " + error.message);
    } finally {
        if (tombolSimpan) tombolSimpan.disabled = false;
    }
});

cancelEdit.addEventListener("click", () => {
    productForm.reset();
    productId.value = "";
    gambarLama = "";

    formTitle.textContent = "Tambah Produk";
    cancelEdit.hidden = true;

    tampilkanPesan(productMessage, "");
});

cekSesi();

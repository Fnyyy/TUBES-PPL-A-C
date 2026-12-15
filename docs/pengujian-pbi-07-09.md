\# Panduan Pengujian Fitur YouthHeal



\## 1. Pengelolaan Akun (PBI 07)



| No. | Skenario Pengujian | Hasil yang Diharapkan |

|---|---|---|

| 1 | Membuka halaman manajemen akun | Daftar akun ditampilkan |

| 2 | Menambahkan akun baru | Akun berhasil disimpan |

| 3 | Mengubah informasi akun | Informasi terbaru ditampilkan |

| 4 | Mencari akun berdasarkan kata kunci | Data sesuai pencarian ditampilkan |

| 5 | Memfilter akun aktif dan nonaktif | Data sesuai status ditampilkan |

| 6 | Menonaktifkan akun | Status akun berubah menjadi nonaktif |



\## 2. Role dan Permission (PBI 08)



| No. | Skenario Pengujian | Hasil yang Diharapkan |

|---|---|---|

| 1 | Membuka halaman manajemen role | Daftar role ditampilkan |

| 2 | Melihat detail permission | Hak akses setiap role ditampilkan |

| 3 | Mengubah permission | Perubahan hak akses tersimpan |

| 4 | Mengakses fitur tanpa permission | Akses ditolak oleh sistem |

| 5 | Mengakses fitur dengan permission | Pengguna dapat mengakses fitur sesuai haknya |



\## 3. Activity Logs (PBI 09)



| No. | Skenario Pengujian | Hasil yang Diharapkan |

|---|---|---|

| 1 | Membuka halaman activity logs | Riwayat aktivitas ditampilkan |

| 2 | Melakukan login | Aktivitas login tercatat |

| 3 | Melakukan logout | Aktivitas logout tercatat jika didukung sistem |

| 4 | Melihat daftar aktivitas | Informasi aktivitas ditampilkan |

| 5 | Memeriksa detail aktivitas | Informasi pengguna, aksi, dan waktu tersedia |



\## 4. Pengujian Integrasi



1\. Pastikan pengguna dapat login menggunakan akun yang valid.

2\. Pastikan sistem menampilkan halaman sesuai role pengguna.

3\. Pastikan permission diterapkan pada akses fitur.

4\. Pastikan aktivitas penting tercatat dalam activity logs.

5\. Pastikan pengguna yang tidak memiliki hak akses tidak dapat menggunakan fitur terproteksi.



\## 5. Catatan Pengujian



Pengujian dilakukan untuk memastikan fitur pengelolaan akun, pengaturan hak akses, dan pencatatan aktivitas berjalan sesuai kebutuhan sistem.



Status setiap skenario perlu diperbarui berdasarkan hasil pengujian aktual. Skenario yang belum diuji tidak boleh dinyatakan berhasil.


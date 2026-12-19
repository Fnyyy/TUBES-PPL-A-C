<?php

namespace Database\Seeders;

use App\Models\Faq;
use App\Models\Tag;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class FaqSeeder extends Seeder
{
    public function run(): void
    {
        $faqs = [
            [
                'question'   => 'Apakah identitas saya benar-benar dirahasiakan saat melapor?',
                'answer'     => 'Ya, 100% anonim. YouthHeal tidak mewajibkan nama asli, nomor induk siswa, maupun login akun untuk mengirim laporan. Anda hanya perlu menyimpan kode tiket rahasia 6 karakter untuk memantau tindak lanjut dari konselor.',
                'tag'        => 'Privasi & Keamanan',
                'sort_order' => 1,
                'is_active'  => true,
            ],
            [
                'question'   => 'Bagaimana cara melacak perkembangan laporan yang sudah saya kirim?',
                'answer'     => 'Buka menu Lacak Tiket lalu masukkan kode tiket 6 karakter yang Anda peroleh setelah mengirim laporan. Anda dapat melihat pembaruan status penanganan serta pesan balasan resmi dari Guru BK atau konselor YouthHeal.',
                'tag'        => 'Alur Pelaporan',
                'sort_order' => 2,
                'is_active'  => true,
            ],
            [
                'question'   => 'Bukti apa saja yang sebaiknya dilampirkan pada laporan perundungan?',
                'answer'     => 'Anda dapat melampirkan tangkapan layar percakapan, foto kejadian, atau dokumen pendukung berformat JPG, PNG, WebP, maupun PDF hingga 5 MB. Lampiran disimpan di ruang penyimpanan privat yang hanya dapat diakses konselor berwenang.',
                'tag'        => 'Bukti & Pendampingan',
                'sort_order' => 3,
                'is_active'  => true,
            ],
        ];

        foreach ($faqs as $item) {
            $tagName = $item['tag'];
            unset($item['tag']);

            $faq = Faq::updateOrCreate(
                ['question' => $item['question']],
                $item
            );

            // Kategori FAQ kini disimpan sebagai tag (lihat migrasi migrate_faq_category_to_tags)
            $tag = Tag::firstOrCreate(
                ['slug' => Str::slug($tagName)],
                ['name' => $tagName]
            );

            $faq->tags()->syncWithoutDetaching([$tag->id]);
        }
    }
}

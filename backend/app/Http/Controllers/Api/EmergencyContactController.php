<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;

class EmergencyContactController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            ['name' => 'SAPA 129', 'desc' => 'KemenPPPA - Pengaduan kekerasan pada anak & perempuan', 'phone' => '129', 'tel' => '129', 'note' => 'WhatsApp: 08111-129-129'],
            ['name' => 'SEJIWA (Kemenkes)', 'desc' => 'Layanan kesehatan jiwa & konseling psikologis', 'phone' => '119 ext 8', 'tel' => '119', 'note' => null],
            ['name' => 'TePSA', 'desc' => 'Telepon Sahabat Anak - Kemensos (24 jam)', 'phone' => '1500-771', 'tel' => '1500771', 'note' => null],
            ['name' => 'KPAI', 'desc' => 'Komisi Perlindungan Anak Indonesia', 'phone' => '021-31901556', 'tel' => '02131901556', 'note' => 'WhatsApp: 0811-1002-7727'],
            ['name' => 'Layanan Darurat Nasional', 'desc' => 'Semua keadaan darurat', 'phone' => '112', 'tel' => '112', 'note' => null],
            ['name' => 'Polisi', 'desc' => 'Kekerasan fisik, pemerasan, ancaman langsung', 'phone' => '110', 'tel' => '110', 'note' => null],
        ]);
    }
}
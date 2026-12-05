<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Institution;
use Illuminate\Http\JsonResponse;

class InstitutionController extends Controller
{
    /**
     * Daftar institusi mitra aktif untuk dropdown formulir laporan (PBI-01).
     * Hanya field yang aman untuk publik yang dikirim.
     */
    public function publicIndex(): JsonResponse
    {
        $institutions = Institution::where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'institution_type']);

        return response()->json(['data' => $institutions]);
    }
}

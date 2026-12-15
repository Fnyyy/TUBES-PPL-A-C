<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use Illuminate\Http\Request;

class ActivityLogController extends Controller
{
    /**
     * Menampilkan riwayat aktivitas sistem.
     */
    public function index(Request $request)
    {
        $query = ActivityLog::with('user:id,name,email')
            ->latest('created_at');

        // Filter berdasarkan jenis aktivitas.
        if ($request->filled('action')) {
            $query->where('action', $request->action);
        }

        // Filter berdasarkan email pengguna.
        if ($request->filled('user')) {
            $query->whereHas('user', function ($userQuery) use ($request) {
                $userQuery->where('email', 'like', '%' . $request->user . '%');
            });
        }

        $logs = $query->paginate(20);

        return response()->json([
            'message' => 'Riwayat aktivitas berhasil diambil.',
            'data' => $logs,
        ]);
    }
}

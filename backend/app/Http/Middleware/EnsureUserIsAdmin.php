<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if (!$user || ($user->role !== 'admin' && !$user->hasRole('super_admin'))) {
            return response()->json([
                'message' => 'Akses ditolak. Fitur ini hanya tersedia untuk admin.',
            ], 403);
        }

        return $next($request);
    }
}

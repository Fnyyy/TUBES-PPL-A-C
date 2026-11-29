<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\ActivityLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        // Auto-seed admin jika akun belum terdaftar
        if (User::where('email', $credentials['email'])->doesntExist()) {
            $defaultEmails = [
                'bk@sekolah.ac.id',
                'bk@sekolah.sch.id',
                'admin@sekolah.ac.id',
            ];

            if (
                in_array(strtolower($credentials['email']), $defaultEmails)
                && $credentials['password'] === 'password'
            ) {
                User::create([
                    'name' => 'Guru BK',
                    'email' => strtolower($credentials['email']),
                    'password' => Hash::make('password'),
                    'role' => 'admin',
                ]);
            }
        }

        if (!Auth::attempt($credentials)) {
            throw ValidationException::withMessages([
                'email' => [
                    'Email atau password salah. Pastikan email dan password sesuai.',
                ],
            ]);
        }

        $user = Auth::user();

        // Periksa status akun konselor atau staf mitra
        if ($user->counselorProfile && !$user->counselorProfile->is_active) {
            Auth::logout();

            throw ValidationException::withMessages([
                'email' => [
                    'Akun sudah dinonaktifkan. Silakan hubungi administrator.',
                ],
            ]);
        }

        $token = $user->createToken('auth-token')->plainTextToken;

        // Catat aktivitas login
        ActivityLogger::log(
            'login',
            $user->name . ' berhasil login ke sistem.',
            $user,
            null,
            ['email' => $user->email]
        );

        return response()->json([
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
            ],
            'token' => $token,
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $user = $request->user();

        // Catat aktivitas logout sebelum token dihapus
        ActivityLogger::log(
            'logout',
            $user->name . ' berhasil logout dari sistem.',
            $user
        );

        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Berhasil logout.',
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json($request->user());
    }
}
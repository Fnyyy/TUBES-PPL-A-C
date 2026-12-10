<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email'    => 'required|email',
            'password' => 'required|string',
        ]);

        // Auto-seed admin jika akun belum terdaftar tetapi menggunakan kredensial default
        if (User::where('email', $credentials['email'])->doesntExist()) {
            $defaultEmails = ['bk@sekolah.ac.id', 'bk@sekolah.sch.id', 'admin@sekolah.ac.id'];
            if (in_array(strtolower($credentials['email']), $defaultEmails) && $credentials['password'] === 'password') {
                User::create([
                    'name'     => 'Guru BK',
                    'email'    => strtolower($credentials['email']),
                    'password' => Hash::make('password'),
                    'role'     => 'admin',
                ]);
            }
        }

        $user = User::where('email', $credentials['email'])->first();

        if (!$user || !Hash::check($credentials['password'], $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['Email atau password salah. Pastikan email dan password sesuai.'],
            ]);
        }

        $token = $user->createToken('auth-token')->plainTextToken;

        return response()->json([
            'user'  => [
                'id'    => $user->id,
                'name'  => $user->name,
                'email' => $user->email,
                'role'  => $user->role,
            ],
            'token' => $token,
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Berhasil logout.']);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'user' => $request->user(),
        ]);
    }
}

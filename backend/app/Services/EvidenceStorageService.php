<?php

namespace App\Services;

use GdImage;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class EvidenceStorageService
{
    public function storeSanitized(UploadedFile $file): string
    {
        $extension = $this->resolveSafeExtension($file);
        $targetPath = 'reports/evidence/' . Str::uuid()->toString() . '.' . $extension;

        if ($extension === 'pdf') {
            Storage::disk('local')->putFileAs(
                'reports/evidence',
                $file,
                basename($targetPath)
            );

            return $targetPath;
        }

        $rawBytes = (string) file_get_contents($file->getRealPath());
        $cleanBytes = $this->stripImageMetadata($rawBytes, $extension);

        if ($cleanBytes !== null) {
            Storage::disk('local')->put($targetPath, $cleanBytes);

            return $targetPath;
        }

        Storage::disk('local')->putFileAs('reports/evidence', $file, basename($targetPath));

        return $targetPath;
    }

    private function resolveSafeExtension(UploadedFile $file): string
    {
        $guessed = strtolower((string) ($file->guessExtension() ?: $file->getClientOriginalExtension()));

        return match ($guessed) {
            'jpeg', 'jpg' => 'jpg',
            'png' => 'png',
            'webp' => 'webp',
            'pdf' => 'pdf',
            default => 'bin',
        };
    }

    private function stripImageMetadata(string $rawBytes, string $extension): ?string
    {
        if ($rawBytes === '' || !function_exists('imagecreatefromstring')) {
            return null;
        }

        $image = @imagecreatefromstring($rawBytes);
        if (!$image instanceof GdImage) {
            return null;
        }

        $encoded = $this->encodeGdImage($image, $extension);
        imagedestroy($image);

        return $encoded;
    }

    private function encodeGdImage(GdImage $image, string $extension): ?string
    {
        if (in_array($extension, ['png', 'webp'], true)) {
            $this->preserveAlpha($image);
        }

        ob_start();
        $written = match ($extension) {
            'jpg' => imagejpeg($image, null, 88),
            'png' => imagepng($image, null, 6),
            'webp' => function_exists('imagewebp') ? imagewebp($image, null, 88) : false,
            default => false,
        };
        $buffer = ob_get_clean();

        return ($written && is_string($buffer) && $buffer !== '') ? $buffer : null;
    }

    private function preserveAlpha(GdImage $image): void
    {
        imagealphablending($image, false);
        imagesavealpha($image, true);
    }
}

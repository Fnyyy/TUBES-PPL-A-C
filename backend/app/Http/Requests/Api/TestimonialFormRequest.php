<?php

namespace App\Http\Requests\Api;

use Illuminate\Foundation\Http\FormRequest;

abstract class TestimonialFormRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    protected function prepareForValidation(): void
    {
        $trimmed = [];

        foreach (['author_alias', 'content'] as $field) {
            $value = $this->input($field);
            if (is_string($value)) {
                $trimmed[$field] = trim($value);
            }
        }

        $this->merge($trimmed);
    }

    public function messages(): array
    {
        return [
            'author_alias.required' => 'Identitas samaran wajib diisi.',
            'author_alias.min' => 'Identitas samaran minimal 2 karakter.',
            'author_alias.max' => 'Identitas samaran maksimal 100 karakter.',
            'content.required' => 'Teks testimoni wajib diisi.',
            'content.min' => 'Teks testimoni minimal 10 karakter.',
            'content.max' => 'Teks testimoni maksimal 2000 karakter.',
            'published_at.required' => 'Tanggal publikasi wajib diisi.',
            'published_at.date' => 'Format tanggal publikasi tidak valid.',
            'publish_at.required' => 'Tanggal dan waktu publikasi wajib diisi.',
            'publish_at.date' => 'Format tanggal dan waktu publikasi tidak valid.',
            'featured.boolean' => 'Pilihan cerita unggulan tidak valid.',
            'is_draft.boolean' => 'Status draf tidak valid.',
        ];
    }
}

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EmergencyContact extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'phone_number',
        'service_type',
        'operating_hours',
        'description',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    protected static function boot(): void
    {
        parent::boot();

        static::creating(function (EmergencyContact $contact) {
            if (!empty($contact->phone_number)) {
                $contact->phone_number = static::normalizePhone((string) $contact->phone_number);
            }

            if (empty($contact->service_type)) {
                $contact->service_type = 'Layanan Darurat';
            }

            if (empty($contact->operating_hours)) {
                $contact->operating_hours = '24 Jam';
            }

            if (is_null($contact->is_active)) {
                $contact->is_active = true;
            }
        });

        static::updating(function (EmergencyContact $contact) {
            if ($contact->isDirty('phone_number') && !empty($contact->phone_number)) {
                $contact->phone_number = static::normalizePhone((string) $contact->phone_number);
            }
        });
    }

    public static function normalizePhone(string $rawPhone): string
    {
        $trimmed = trim($rawPhone);
        $cleaned = preg_replace('/[^0-9+]/', '', $trimmed) ?? $trimmed;

        if (str_starts_with($cleaned, '08')) {
            return '+62' . substr($cleaned, 1);
        }

        return $cleaned;
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    public function scopeByServiceType(Builder $query, string $serviceType): Builder
    {
        return $query->where('service_type', $serviceType);
    }

    public function getIsTwentyFourHoursAttribute(): bool
    {
        $hours = strtolower((string) $this->operating_hours);

        return str_contains($hours, '24 jam') || str_contains($hours, '24/7');
    }

    public function getTelLinkAttribute(): string
    {
        $digitsOnly = preg_replace('/[^0-9+]/', '', (string) $this->phone_number) ?? '';

        return 'tel:' . $digitsOnly;
    }
}
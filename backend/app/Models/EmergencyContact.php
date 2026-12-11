<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EmergencyContact extends Model
{
    use HasFactory;

    protected $table = 'emergency_contacts';

    protected $fillable = [
        'institution_name',
        'phone_number',
        'description',
        'operational_hours',
        'sort_order',
        'is_active',
    ];

    protected $casts = [
        'sort_order' => 'integer',
        'is_active' => 'boolean',
    ];

    protected $appends = [
        'is_twenty_four_hours',
        'tel_link',
    ];

    protected static function boot(): void
    {
        parent::boot();

        static::creating(function (EmergencyContact $contact) {
            if (!empty($contact->institution_name)) {
                $contact->institution_name = trim((string) $contact->institution_name);
            }

            if (!empty($contact->phone_number)) {
                $contact->phone_number = static::normalizePhone((string) $contact->phone_number);
            }

            if (is_null($contact->operational_hours) || trim((string) $contact->operational_hours) === '') {
                $contact->operational_hours = '24 Jam';
            } else {
                $contact->operational_hours = trim((string) $contact->operational_hours);
            }

            if (!is_null($contact->description)) {
                $trimmedDesc = trim((string) $contact->description);
                $contact->description = $trimmedDesc !== '' ? $trimmedDesc : null;
            }

            if (is_null($contact->sort_order) || (int) $contact->sort_order < 1) {
                $maxOrder = (int) static::query()->max('sort_order');
                $contact->sort_order = $maxOrder > 0 ? $maxOrder + 1 : 1;
            }

            if (is_null($contact->is_active)) {
                $contact->is_active = true;
            }
        });

        static::updating(function (EmergencyContact $contact) {
            if ($contact->isDirty('institution_name') && !empty($contact->institution_name)) {
                $contact->institution_name = trim((string) $contact->institution_name);
            }

            if ($contact->isDirty('phone_number') && !empty($contact->phone_number)) {
                $contact->phone_number = static::normalizePhone((string) $contact->phone_number);
            }

            if ($contact->isDirty('operational_hours')) {
                $hours = trim((string) ($contact->operational_hours ?? ''));
                $contact->operational_hours = $hours !== '' ? $hours : '24 Jam';
            }

            if ($contact->isDirty('description')) {
                $desc = trim((string) ($contact->description ?? ''));
                $contact->description = $desc !== '' ? $desc : null;
            }

            if ($contact->isDirty('sort_order') && (is_null($contact->sort_order) || (int) $contact->sort_order < 1)) {
                $contact->sort_order = 1;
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

        if (str_starts_with($cleaned, '+620')) {
            return '+62' . substr($cleaned, 4);
        }

        return $cleaned;
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    public function scopeOrdered(Builder $query): Builder
    {
        return $query
            ->orderBy('sort_order', 'asc')
            ->orderBy('institution_name', 'asc')
            ->orderBy('id', 'asc');
    }

    public function scopeSearchKeyword(Builder $query, string $keyword): Builder
    {
        $clean = trim($keyword);
        if ($clean === '') {
            return $query;
        }

        $operator = $query->getConnection()->getDriverName() === 'pgsql' ? 'ilike' : 'like';

        return $query->where(function (Builder $q) use ($clean, $operator) {
            $q->where('institution_name', $operator, "%{$clean}%")
                ->orWhere('phone_number', $operator, "%{$clean}%")
                ->orWhere('operational_hours', $operator, "%{$clean}%")
                ->orWhere('description', $operator, "%{$clean}%");
        });
    }

    public function getIsTwentyFourHoursAttribute(): bool
    {
        $hours = strtolower((string) $this->operational_hours);

        return str_contains($hours, '24 jam') || str_contains($hours, '24/7');
    }

    public function getTelLinkAttribute(): string
    {
        $digitsOnly = preg_replace('/[^0-9+]/', '', (string) $this->phone_number) ?? '';

        return 'tel:' . $digitsOnly;
    }
}
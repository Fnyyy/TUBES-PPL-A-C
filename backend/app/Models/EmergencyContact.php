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

    private const DEFAULT_OPERATIONAL_HOURS = '24 Jam';

    protected static function boot(): void
    {
        parent::boot();

        static::creating(fn (EmergencyContact $contact) => $contact->prepareForCreate());
        static::updating(fn (EmergencyContact $contact) => $contact->prepareForUpdate());
    }

    private function prepareForCreate(): void
    {
        $this->normalizeTextFields(['institution_name', 'phone_number', 'operational_hours', 'description']);

        if ($this->hasInvalidSortOrder()) {
            $this->sort_order = (int) static::query()->max('sort_order') + 1;
        }

        $this->is_active ??= true;
    }

    private function prepareForUpdate(): void
    {
        $dirtyFields = array_filter(
            ['institution_name', 'phone_number', 'operational_hours', 'description'],
            fn (string $field) => $this->isDirty($field)
        );

        $this->normalizeTextFields($dirtyFields);

        if ($this->isDirty('sort_order') && $this->hasInvalidSortOrder()) {
            $this->sort_order = 1;
        }
    }

    /**
     * @param  array<int, string>  $fields
     */
    private function normalizeTextFields(array $fields): void
    {
        foreach ($fields as $field) {
            match ($field) {
                'institution_name'  => $this->normalizeInstitutionName(),
                'phone_number'      => $this->normalizePhoneNumber(),
                'operational_hours' => $this->operational_hours = static::trimOrNull($this->operational_hours)
                    ?? self::DEFAULT_OPERATIONAL_HOURS,
                'description'       => $this->description = static::trimOrNull($this->description),
            };
        }
    }

    private function normalizeInstitutionName(): void
    {
        if (!empty($this->institution_name)) {
            $this->institution_name = trim((string) $this->institution_name);
        }
    }

    private function normalizePhoneNumber(): void
    {
        if (!empty($this->phone_number)) {
            $this->phone_number = static::normalizePhone((string) $this->phone_number);
        }
    }

    private function hasInvalidSortOrder(): bool
    {
        return is_null($this->sort_order) || (int) $this->sort_order < 1;
    }

    private static function trimOrNull(mixed $value): ?string
    {
        $trimmed = trim((string) ($value ?? ''));

        return $trimmed !== '' ? $trimmed : null;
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
<?php

namespace App\Services;

use App\Models\Category;
use App\Models\EmergencyContact;
use App\Models\SeverityLevel;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class MasterDataService
{
    public function listCategories(array $filters = []): Collection
    {
        $query = Category::query();

        if (!empty($filters['search'])) {
            $search = trim((string) $filters['search']);
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('slug', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        if (isset($filters['is_active']) && $filters['is_active'] !== '') {
            $isActive = filter_var(
                $filters['is_active'],
                FILTER_VALIDATE_BOOLEAN,
                FILTER_NULL_ON_FAILURE
            );
            if (!is_null($isActive)) {
                $query->where('is_active', $isActive);
            }
        }

        return $query->orderBy('name', 'asc')->orderBy('id', 'asc')->get();
    }

    public function createCategory(array $payload): Category
    {
        $name = trim((string) $payload['name']);
        $slug = !empty($payload['slug'])
            ? Str::slug((string) $payload['slug'])
            : Str::slug($name);

        return Category::create([
            'name' => $name,
            'slug' => $slug,
            'description' => isset($payload['description']) && trim((string) $payload['description']) !== ''
                ? trim((string) $payload['description'])
                : null,
            'is_active' => $payload['is_active'] ?? true,
        ]);
    }

    public function updateCategory(Category $category, array $payload): Category
    {
        if (array_key_exists('name', $payload)) {
            $category->name = trim((string) $payload['name']);
            if (empty($payload['slug'])) {
                $category->slug = Str::slug($category->name);
            }
        }

        if (!empty($payload['slug'])) {
            $category->slug = Str::slug((string) $payload['slug']);
        }

        if (array_key_exists('description', $payload)) {
            $category->description = !is_null($payload['description']) && trim((string) $payload['description']) !== ''
                ? trim((string) $payload['description'])
                : null;
        }

        if (array_key_exists('is_active', $payload)) {
            $category->is_active = (bool) $payload['is_active'];
        }

        $category->save();

        return $category;
    }

    public function listSeverityLevels(array $filters = []): Collection
    {
        $query = SeverityLevel::query();

        if (!empty($filters['search'])) {
            $search = trim((string) $filters['search']);
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%")
                    ->orWhere('badge_color', 'like', "%{$search}%");
            });
        }

        if (isset($filters['is_active']) && $filters['is_active'] !== '') {
            $isActive = filter_var(
                $filters['is_active'],
                FILTER_VALIDATE_BOOLEAN,
                FILTER_NULL_ON_FAILURE
            );
            if (!is_null($isActive)) {
                $query->where('is_active', $isActive);
            }
        }

        if (!empty($filters['min_order'])) {
            $query->where('level_order', '>=', (int) $filters['min_order']);
        }

        if (!empty($filters['max_order'])) {
            $query->where('level_order', '<=', (int) $filters['max_order']);
        }

        $direction = strtolower((string) ($filters['sort_dir'] ?? 'asc')) === 'desc'
            ? 'desc'
            : 'asc';

        return $query->orderBy('level_order', $direction)->orderBy('id', 'asc')->get();
    }

    public function reorderSeverityLevels(array $items): Collection
    {
        DB::transaction(function () use ($items) {
            foreach ($items as $item) {
                SeverityLevel::where('id', $item['id'])->update([
                    'level_order' => (int) $item['level_order'],
                ]);
            }
        });

        return SeverityLevel::query()->ordered()->get();
    }

    public function listEmergencyContacts(array $filters = [], bool $onlyActive = false): Collection
    {
        $query = EmergencyContact::query();

        if ($onlyActive) {
            $query->active();
        }

        if (!empty($filters['search'])) {
            $search = trim((string) $filters['search']);
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('phone_number', 'like', "%{$search}%")
                    ->orWhere('service_type', 'like', "%{$search}%")
                    ->orWhere('operating_hours', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        if (!empty($filters['service_type']) && $filters['service_type'] !== 'ALL') {
            $query->byServiceType(trim((string) $filters['service_type']));
        }

        if (!$onlyActive && isset($filters['is_active']) && $filters['is_active'] !== '') {
            $isActive = filter_var(
                $filters['is_active'],
                FILTER_VALIDATE_BOOLEAN,
                FILTER_NULL_ON_FAILURE
            );
            if (!is_null($isActive)) {
                $query->where('is_active', $isActive);
            }
        }

        $direction = strtolower((string) ($filters['sort_dir'] ?? 'asc')) === 'desc'
            ? 'desc'
            : 'asc';

        return $query->orderBy('name', $direction)->orderBy('id', 'asc')->get();
    }

    public function getMasterDataOverview(): array
    {
        $categories = Category::query()->get();
        $levels = SeverityLevel::query()->get();
        $contacts = EmergencyContact::query()->get();

        return [
            'categories' => [
                'total' => $categories->count(),
                'active' => $categories->where('is_active', true)->count(),
                'inactive' => $categories->where('is_active', false)->count(),
            ],
            'severity_levels' => [
                'total' => $levels->count(),
                'active' => $levels->where('is_active', true)->count(),
                'inactive' => $levels->where('is_active', false)->count(),
                'max_order' => $levels->max('level_order') ?? 0,
            ],
            'emergency_contacts' => [
                'total' => $contacts->count(),
                'active' => $contacts->where('is_active', true)->count(),
                'inactive' => $contacts->where('is_active', false)->count(),
                'twenty_four_hours' => $contacts->filter(
                    fn (EmergencyContact $item) => $item->is_twenty_four_hours
                )->count(),
            ],
        ];
    }
}
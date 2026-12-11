<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;

class StaffTestimonialResource extends PublicTestimonialResource
{
    public function toArray(Request $request): array
    {
        return parent::toArray($request) + [
            'status' => $this->computed_status,
            'deleted_at' => $this->deleted_at?->toISOString(),
            'author' => $this->user?->name,
        ];
    }
}

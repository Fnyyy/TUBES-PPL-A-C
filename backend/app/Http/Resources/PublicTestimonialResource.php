<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PublicTestimonialResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'author_alias' => $this->author_alias,
            'content' => $this->content,
            'published_at' => $this->published_at->format('Y-m-d'),
            'publish_at' => $this->publish_at?->toISOString(),
            'featured' => (bool) $this->featured,
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}

<?php

namespace App\Http\Requests\Api;

class StoreTestimonialRequest extends TestimonialFormRequest
{
    public function rules(): array
    {
        return [
            'author_alias' => 'required|string|min:2|max:100',
            'content' => 'required|string|min:10|max:2000',
            'published_at' => 'required|date',
            'publish_at' => 'sometimes|required|date',
            'featured' => 'sometimes|boolean',
            'is_draft' => 'sometimes|boolean',
        ];
    }
}

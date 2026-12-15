<?php

namespace App\Http\Requests\Api;

class UpdateTestimonialRequest extends TestimonialFormRequest
{
    public function rules(): array
    {
        return [
            'author_alias' => 'sometimes|required|string|min:2|max:100',
            'content' => 'sometimes|required|string|min:10|max:2000',
            'published_at' => 'sometimes|required|date',
            'publish_at' => 'sometimes|required|date',
            'featured' => 'sometimes|boolean',
            'is_draft' => 'sometimes|boolean',
        ];
    }
}

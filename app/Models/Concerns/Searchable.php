<?php

namespace App\Models\Concerns;

use Illuminate\Database\Eloquent\Builder;

/**
 * Text search over the columns in the model's SEARCHABLE constant.
 */
trait Searchable
{
    /**
     * Every word must be part of at least one of the columns.
     */
    public function scopeSearch(Builder $query, ?string $text): void
    {
        foreach (preg_split('/\s+/', (string) $text, -1, PREG_SPLIT_NO_EMPTY) as $word) {
            $query->where(function ($query) use ($word) {
                foreach (static::SEARCHABLE as $column) {
                    $query->orWhereLike($query->qualifyColumn($column), "%$word%");
                }
            });
        }
    }
}

<?php

namespace App\Models\Concerns;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

/**
 * One picture per record. Files are kept out of the public folder and served by ImageController,
 * so that the photos of the players are only seen by registered users.
 */
trait HasImage
{
    protected static function bootHasImage(): void
    {
        static::deleted(fn ($model) => $model->deleteImageFile($model->image));
    }

    /** The browser shrinks the pictures before sending them, so they are normally far below these limits */
    public static function imageRules(): array
    {
        return [
            'image' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:2048|dimensions:max_width=6000,max_height=6000',
            'remove_image' => 'nullable|boolean',
        ];
    }

    /** Saves the uploaded picture, or removes the current one if asked to. The request must be validated */
    public function saveImage(Request $request): void
    {
        $old = $this->image;

        if ($file = $request->file('image')) {
            $this->image = $file->store('images/' . $this->getTable());
        } elseif ($request->boolean('remove_image')) {
            $this->image = null;
        }

        if ($this->isDirty('image')) {
            $this->save();
            $this->deleteImageFile($old);
        }
    }

    public function imageUrl(): ?string
    {
        // Each file has its own name, so browsers can keep it until the picture changes
        return $this->image ? route($this->getTable() . '.image', [$this, 'v' => substr(md5($this->image), 0, 8)]) : null;
    }

    private function deleteImageFile(?string $path): void
    {
        if ($path) {
            DB::afterCommit(fn () => Storage::disk()->delete($path));
        }
    }
}

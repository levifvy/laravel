<?php

namespace App\Http\Controllers;

use App\Models\Player;
use App\Models\Team;
use Illuminate\Support\Facades\Storage;

class ImageController extends Controller
{
    public function team(Team $team)
    {
        return $this->send($team->image, 'public');
    }

    public function player(Player $player)
    {
        return $this->send($player->image, 'private');
    }

    private function send(?string $path, string $visibility)
    {
        abort_unless($path && Storage::disk()->exists($path), 404);

        return Storage::disk()->response($path, null, [
            'Cache-Control' => "$visibility, max-age=31536000, immutable",
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}

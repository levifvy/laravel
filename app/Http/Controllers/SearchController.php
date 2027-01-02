<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Game;
use App\Models\Player;
use App\Models\Team;
use Illuminate\Http\Request;

class SearchController extends Controller
{
    private const LIMIT = 10;

    public function __invoke(Request $request)
    {
        $q = trim((string) ($request->validate(['q' => 'nullable|string|max:100'])['q'] ?? ''));
        $limit = self::LIMIT;
        $groups = [];

        if ($q !== '') {
            $groups['teams'] = Team::with('category')->search($q)->orderBy('name')->take($limit)->get();
            $groups['categories'] = Category::withCount(['teams', 'entrants'])->search($q)->orderBy('name')->take($limit)->get();

            // The pages of players and games are only for registered users
            if ($request->user()) {
                $groups['players'] = Player::with('team.category')->search($q)->orderBy('name')->take($limit)->get();
                $groups['games'] = Game::with(['team1', 'team2', 'category', 'results'])
                    ->where(fn ($query) => $query
                        ->whereHas('team1', fn ($team) => $team->search($q))
                        ->orWhereHas('team2', fn ($team) => $team->search($q))
                        ->orWhereLike('venue', "%$q%"))
                    ->latest('game_date')->take($limit)->get();
            }
        }

        $total = collect($groups)->sum->count();

        return view('search', compact('q', 'groups', 'total', 'limit'));
    }
}

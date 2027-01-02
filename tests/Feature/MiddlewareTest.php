<?php

namespace Tests\Feature;

use App\Models\User;
use App\Providers\AppServiceProvider;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Middleware\TrustProxies;
use Illuminate\Http\Request;
use Tests\TestCase;

class MiddlewareTest extends TestCase
{
    use RefreshDatabase;

    protected function tearDown(): void
    {
        TrustProxies::flushState();
        Request::setTrustedHosts([]);

        parent::tearDown();
    }

    private function trust(?string $proxies): void
    {
        config(['app.trusted_proxies' => $proxies]);
        (new AppServiceProvider($this->app))->boot();
        $this->get('/', ['X-Forwarded-Proto' => 'https', 'X-Forwarded-Prefix' => '/other'])->assertOk();
    }

    public function test_forwarded_headers_are_only_used_from_trusted_proxies(): void
    {
        $this->trust(null);
        $this->assertFalse(request()->isSecure());

        $this->trust('10.0.0.1, 10.0.0.2');
        $this->assertFalse(request()->isSecure());

        $this->trust('10.0.0.1, 127.0.0.1');
        $this->assertTrue(request()->isSecure());
        $this->assertSame('', request()->getBaseUrl());

        $this->trust('*');
        $this->assertTrue(request()->isSecure());
    }

    public function test_production_only_answers_to_its_own_host(): void
    {
        config(['app.url' => 'https://football.example.com', 'app.trusted_proxies' => '*']);
        (new AppServiceProvider($this->app))->boot();
        $this->app['env'] = 'production';

        $this->get('https://football.example.com/login')->assertOk();
        $this->get('https://evil.example.org/login')->assertBadRequest();
        $this->get('https://football.example.com/login', ['X-Forwarded-Host' => 'evil.example.org'])->assertBadRequest();
    }

    public function test_the_api_accepts_sixty_requests_per_minute(): void
    {
        $this->actingAs(User::factory()->create(), 'sanctum');

        $this->getJson('/api/user')->assertOk()->assertHeader('X-RateLimit-Limit', 60)->assertHeader('X-RateLimit-Remaining', 59);
    }

    public function test_registered_users_are_sent_from_the_login_page_to_the_dashboard(): void
    {
        $this->actingAs(User::factory()->create())->get('/login')->assertRedirect('/dashboard');
    }
}

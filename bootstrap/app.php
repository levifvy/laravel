<?php

use App\Http\Middleware\SetLocale;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        // Without sessions or database, so that checking it doesn't keep the database awake
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // The limit is defined in AppServiceProvider
        $middleware->throttleApi();

        // First of all and with a plain cookie, so the errors of any other middleware are translated too
        $middleware->prepend(SetLocale::class);
        $middleware->encryptCookies(except: ['locale']);

        // Only the host of APP_URL and its subdomains, so nobody can get a password reset link that leads
        // to another site. It isn't checked in the local environment
        $middleware->trustHosts();

        // Which proxies are trusted depends on the configuration, which isn't loaded yet: see AppServiceProvider
        $middleware->trustProxies(headers: Request::HEADER_X_FORWARDED_FOR |
            Request::HEADER_X_FORWARDED_HOST |
            Request::HEADER_X_FORWARDED_PORT |
            Request::HEADER_X_FORWARDED_PROTO |
            Request::HEADER_X_FORWARDED_AWS_ELB);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        //
    })
    ->create();

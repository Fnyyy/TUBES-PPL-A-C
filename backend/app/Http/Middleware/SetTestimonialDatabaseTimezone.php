<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

class SetTestimonialDatabaseTimezone
{
    public function handle(Request $request, Closure $next): Response
    {
        $connection = DB::connection();

        if ($connection->getDriverName() === 'pgsql') {
            $connection->statement("SET TIME ZONE 'UTC'");
        }

        return $next($request);
    }
}

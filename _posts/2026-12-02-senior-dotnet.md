---
layout: post
title: "Senior .NET: Architecture, Internals, and Enterprise Practice"
date: 2026-12-02
categories: [.NET, Architecture]
tags: [CLR, Garbage Collection, ASP.NET Core, Entity Framework Core, Async, Dependency Injection, Microservices, Security, Performance]
---

# Senior .NET: Architecture, Internals, and Enterprise Practice

A working reference for senior .NET conversations: how the runtime manages memory, how modern .NET differs from the frameworks that came before it, and the patterns that hold up in production APIs, data access, and distributed systems.

## 1. CLR Architecture and Garbage Collection

The Common Language Runtime (CLR) is the execution engine of .NET. C# compiles to Intermediate Language (IL) plus metadata. At runtime, the JIT compiler (RyuJIT) turns that IL into native machine code. Alongside execution, the CLR owns threading, type safety, exception handling, and memory management.

### How collection works

The garbage collector is generational, mark-and-sweep, and compacting. It rests on the weak generational hypothesis: most objects die young.

| Heap | What lives here | How often it is collected |
| --- | --- | --- |
| Generation 0 | Newly allocated, short-lived objects such as locals | Frequently |
| Generation 1 | Survivors of Gen 0; a buffer between short-lived and long-lived objects | Less often |
| Generation 2 | Long-lived objects such as static data and caches | Infrequently (a full GC) |
| Large Object Heap | Objects of 85,000 bytes or more, allocated here to avoid expensive copies | During Gen 2 collections |

### Collection phases

1. **Mark.** Walk object graphs from GC roots (static fields, CPU registers, and stack locals) and mark everything still reachable.
2. **Sweep and relocate.** Reclaim memory held by unreachable objects.
3. **Compact.** Slide survivors together to remove fragmentation and update pointers. The Large Object Heap is not compacted by default unless you turn compaction on.

### Leaks and allocation pressure

Leaks in managed code are usually retained references, not forgotten `free` calls.

- Unsubscribe from events (`-=`). A long-lived publisher will keep every subscriber alive.
- Do not capture short-lived objects in long-lived closures or static fields.
- Dispose `IDisposable` resources with `using`.
- Cap static caches. An unbounded cache is a leak with a respectable name.

For hot paths, prefer `Span<T>` and `Memory<T>` for slicing without allocation, and `ArrayPool<T>` or `ObjectPool<T>` so buffers are reused instead of churning the Large Object Heap. Small immutable data often belongs in a `struct`. On multi-core web servers, enable Server GC:

```xml
<ServerGarbageCollection>true</ServerGarbageCollection>
```

## 2. .NET Framework, .NET Core, and Modern .NET

| | .NET Framework (1.0–4.8) | .NET Core (1.0–3.1) | Modern .NET (5+) |
| --- | --- | --- | --- |
| Platform | Windows only | Windows, Linux, macOS | Cross-platform, plus mobile and WebAssembly |
| Shape | Monolithic, machine-wide GAC | Modular NuGet packages, side-by-side installs | One platform, with Native AOT |
| Performance | Mature, slower startup and throughput | Kestrel, `Span<T>`, much higher throughput | Dynamic PGO, SIMD, leading startup and throughput |
| Lifecycle | Maintenance only; 4.8.1 is the last release | End of support | Annual releases; even versions are LTS, odd versions are STS |

### Migrating a legacy enterprise app

1. **Assess.** Run the .NET Upgrade Assistant and the API Portability Analyzer. Flag what will not come across cleanly: WCF server, Web Forms, `System.Web`, and `AppDomain`.
2. **Decouple.** Pull business logic into .NET Standard 2.0 libraries so the old runtime and the new one can share it during the move.
3. **Strangle, do not rewrite.** Put YARP in front and route migrated endpoints to the new .NET app. Leave unmigrated routes on the legacy app. `System.Web` adapters can carry session and auth across the boundary.
4. **Modernize the host.** Replace `web.config` with `appsettings.json`, swap legacy data libraries for current ones, and containerize on Linux when that cuts hosting cost.

## 3. Asynchronous Programming

`Task` and `Task<T>` are promises of a future result. `async` / `await` is compiler sugar that rewrites the method as a state machine. When `await` hits an incomplete task, it registers a continuation and returns the thread to the pool. The wait itself is I/O: the operating system signals completion through I/O completion ports, and no thread sits blocked. A pool thread then resumes at the saved state.

The Task Parallel Library covers CPU-bound work: `Parallel.ForEach`, `Parallel.ForEachAsync`, PLINQ, and `Task.WhenAll`.

### Deadlocks and starvation

**Sync-over-async.** Calling `.Result` or `.Wait()` on a task from a single-threaded `SynchronizationContext` (classic ASP.NET, or a UI thread) deadlocks. The thread blocks waiting for the task, and the continuation waits for that same thread. Go async all the way down. In library code, `ConfigureAwait(false)` avoids capturing the context.

**Thread pool starvation.** Blocking pool threads with `.Result` or `Thread.Sleep` under load drains the pool, so new work queues instead of running. Use `await Task.Delay`, keep I/O asynchronous, and watch Thread Pool Queue Length with `dotnet-counters`. A dump plus `!syncblk` or `!parallelstacks` shows who is stuck.

## 4. Dependency Injection Lifetimes

| Lifetime | Created | Typical use |
| --- | --- | --- |
| Transient | Every time it is requested | Lightweight, stateless services |
| Scoped | Once per request (the HTTP scope) | `DbContext`, per-request user context, unit of work |
| Singleton | Once for the process | Stateless services, caches, configuration, `IHttpClientFactory` |

### Captive dependencies

Injecting a scoped or transient service into a singleton traps the short-lived service for the life of the process. Stale data and thread-safety failures follow, especially with `DbContext`.

ASP.NET Core checks this in Development when scope validation is on. When a singleton such as a `BackgroundService` genuinely needs a scoped service, inject `IServiceScopeFactory` and create a scope at the point of use:

```csharp
using var scope = _scopeFactory.CreateScope();
var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
```

The container is in-process. A singleton cannot be shared mutable state across servers. Put that state in Redis or the database.

## 5. High-Performance HTTP APIs

Use Minimal APIs when you want the smallest overhead and a path to Native AOT. Use controllers when the codebase needs filters, conventions, and a large surface area. Return errors as [Problem Details (RFC 9457)](https://www.rfc-editor.org/rfc/rfc9457).

**Versioning.** `Asp.Versioning.Http` supports path (`/api/v1/orders`), header (`X-Api-Version`), and query-string versions, each with its own OpenAPI document.

**Caching.**

- `IMemoryCache` for small, static data on one instance.
- `IDistributedCache`, or `HybridCache` in .NET 9, backed by Redis when many instances must agree and cache stampedes must be absorbed.
- Output caching (`[OutputCache]`) stores whole responses and invalidates them by tag.

**Rate limiting.** The built-in middleware (`System.Threading.RateLimiting`) covers fixed window, sliding window, token bucket, and concurrency limits, partitioned by IP, user id, or API key.

**Auth.** JWT bearer authentication (`AddJwtBearer`) plus policy-based authorization (`AddAuthorizationBuilder`) that evaluates claims, roles, and custom `IAuthorizationRequirement` handlers.

**Throughput.** Compress responses with Brotli or Gzip. Use System.Text.Json source generators so serialization does not reflect. Prefer HTTP/2 or HTTP/3. Stream large payloads with `IAsyncEnumerable<T>` instead of buffering them.

## 6. Entity Framework Core Performance

**N+1 queries.** Leave lazy loading off in APIs. Eager-load with `Include` and `ThenInclude`, or project with `Select` so only the columns you need leave the database. When several collection includes would multiply rows, `AsSplitQuery` breaks the cartesian product into separate queries.

**Tracking.** Read-only queries should use `AsNoTracking`, or `AsNoTrackingWithIdentityResolution` when the same entity can appear more than once and you still want a single instance.

**Hot queries.** `EF.CompileAsyncQuery` caches the translation of a query you run constantly. Indexes should match `WHERE` and `ORDER BY`. If a predicate runs in memory after the SQL returns, you are paying for client evaluation; keep the filter translatable.

**Transactions.** `SaveChangesAsync` already wraps a single unit of work in a transaction. For several steps that must commit or roll back together:

```csharp
await using var transaction = await context.Database.BeginTransactionAsync();
```

Enable `EnableRetryOnFailure` for transient errors from cloud SQL.

**Large volumes.** `ExecuteUpdateAsync` and `ExecuteDeleteAsync` (EF Core 7+) run set-based SQL without materializing entities. For bulk reads, stream with `AsAsyncEnumerable`. For tens of thousands of writes, turn off `AutoDetectChangesEnabled` and batch, or use `SqlBulkCopy` or a bulk extension.

## 7. Microservices

**Edge.** YARP or Ocelot is the single entry point: TLS termination, routing, aggregation, auth offload, and rate limiting.

**Calls between services.**

- Synchronous and internal: gRPC (Protobuf over HTTP/2) for low latency and a generated contract. REST for clients outside the mesh.
- Asynchronous: RabbitMQ, Azure Service Bus, or Kafka, usually behind MassTransit or NServiceBus, so services publish events instead of calling each other directly.

**Consistency.** Skip two-phase commit across services. Model the business process as a saga, either choreographed with events or orchestrated with a MassTransit state machine, and define a compensating action for each step that can fail. Pair the saga with a transactional outbox so the database write and the outgoing message commit together. Delivery is at least once; consumers must be idempotent. The system is eventually consistent.

**Failure.** `Microsoft.Extensions.Http.Resilience` (Polly) is the standard place for exponential backoff with jitter, circuit breakers, timeouts, and bulkhead isolation.

## 8. Language Features That Show Up in Real Systems

**Delegates and events.** `Func<>` and `Action<>` are type-safe function pointers. Events are the publish/subscribe form. Middleware pipelines, domain-event dispatch, and callback hooks are all this idea.

**Generics.** One implementation, many types, with static checking and no boxing when `T` is a value type. Constraints (`where T : class, new()`) narrow what `T` may be; they are not what removes the boxing. Repositories, `Result<T>`, and MediatR handlers (`IRequestHandler<TRequest, TResponse>`) are the everyday shapes.

**LINQ and expression trees.** LINQ over `IEnumerable<T>` runs in memory. LINQ over `IQueryable<T>` builds an expression tree (`Expression<Func<T, bool>>`) that a provider such as EF Core translates to SQL. The same trees drive dynamic filters and rule engines.

**Reflection and source generators.** Reflection inspects and invokes types at runtime. It is slow and hostile to Native AOT. Incremental source generators emit the code at compile time instead. Auto-registration, mappers, and attribute-driven validation have largely moved this way.

**`Span<T>` and `ref struct`.** A span is a stack-only view over contiguous memory: an array, a string, or unmanaged memory. Parsers and cryptographic code use it to stay off the heap. A `ref struct` cannot be boxed or stored on the managed heap, which is what makes the safety guarantee hold.

## 9. Securing ASP.NET Core in the Cloud

**OAuth 2.0, OpenID Connect, and JWT.** OAuth 2.0 is delegated authorization: an access token says what the caller may do. OpenID Connect sits on top of it and authenticates the user with an ID token. A JWT is a signed, stateless token. The API checks issuer, audience, lifetime, and the signature against the identity provider's JWKS endpoint.

**Secrets.** Do not put secrets in source or in `appsettings.json`. Use a managed identity and read Azure Key Vault with `AddAzureKeyVault`. The same identity should authenticate to Azure SQL and Service Bus, so there is no password to rotate in config.

**Transport.** Force HTTPS (`UseHttpsRedirection`) and HSTS (`UseHsts`). Disable TLS 1.0 and 1.1. Lock CORS to known origins. `AllowAnyOrigin` combined with credentials is rejected by browsers and is the wrong policy even when a workaround seems to work.

**The usual web bugs.**

- SQL injection: parameterized queries through EF Core or Dapper. Do not concatenate SQL.
- XSS: Razor encodes by default. Add a Content-Security-Policy header, and mark cookies `HttpOnly`, `Secure`, and `SameSite=Strict`.
- CSRF: anti-forgery tokens (`[ValidateAntiForgeryToken]`) on cookie-authenticated form posts. Bearer tokens in an `Authorization` header are not sent automatically by the browser, so they are not the same CSRF surface.

## 10. Production Troubleshooting

Start from evidence, then change one thing.

1. **Isolate the resource.** Traces, metrics, and logs should say whether you are bound on CPU, memory, network, or the database before anyone opens a profiler.
2. **Capture on the live process.** `dotnet-counters`, `dotnet-trace`, `dotnet-gcdump`, and `dotnet-dump` attach without a restart.
3. **Fix against a recording.** Read the trace or dump offline, apply a narrow change, and re-check under load with k6 or JMeter.

| Symptom | Usual causes | Where to look |
| --- | --- | --- |
| High CPU | Tight loops, catastrophic regex backtracking, heavy JSON, constant Gen 2 collections | `dotnet-trace` in PerfView or the Visual Studio profiler; `% Time in GC` from `dotnet-counters` |
| High memory | Unbounded caches, event-handler leaks, Large Object Heap traffic, pinned buffers | `dotnet-gcdump` or `dotnet-dump` in Visual Studio or dotMemory; follow the retention path |
| Slow requests | Thread pool starvation, slow downstream calls, lock contention | OpenTelemetry into Application Insights, Jaeger, or Grafana Tempo; Thread Pool Queue Length and lock contention counters |
| Slow database | Missing indexes, N+1 queries, parameter sniffing, an exhausted connection pool | EF Core logging or an interceptor, MiniProfiler, Query Store, or Extended Events and the actual plan |

The order matters. A memory dump will not explain a missing index, and a query plan will not explain a thread pool that has been blocked by `.Result`. Match the tool to the resource you already isolated.

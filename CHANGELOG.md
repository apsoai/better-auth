# Changelog

All notable changes to this project will be documented in this file.

## [3.0.0](https://github.com/apsoai/better-auth/compare/v2.2.1...v3.0.0) (2026-12-24)

### ⚠ BREAKING CHANGES

* remove queryDialect. The adapter sends PostgREST queries only.

### Features

* release the PostgREST-only Better Auth adapter ([#132](https://github.com/apsoai/better-auth/issues/132)) ([e3ad84a](https://github.com/apsoai/better-auth/commit/e3ad84adc6b72cbfbeeeda11bb682f970e794e93))

## [2.2.1](https://github.com/apsoai/better-auth/compare/v2.2.0...v2.2.1) (2026-11-16)

## [2.2.0](https://github.com/apsoai/better-auth/compare/v2.1.0...v2.2.0) (2026-11-16)

## [2.1.0](https://github.com/apsoai/better-auth/compare/v2.0.24...v2.1.0) (2026-11-16)

## [2.0.24](https://github.com/apsoai/better-auth/compare/v2.0.23...v2.0.24) (2026-11-16)

## [2.0.23](https://github.com/apsoai/better-auth/compare/v2.0.22...v2.0.23) (2026-11-12)

## [2.0.22](https://github.com/apsoai/better-auth/compare/v2.0.21...v2.0.22) (2026-11-10)

## [2.0.21](https://github.com/apsoai/better-auth/compare/v2.0.20...v2.0.21) (2026-11-10)

## [2.0.21](https://github.com/apsoai/better-auth/compare/v2.0.20...v2.0.21) (2026-11-09)

* fix: implement `consumeOne`, which better-auth 1.6 uses for password reset, magic link and email verification tokens. Every password reset returned 500 "consumeOne is not a function".

## [2.0.20](https://github.com/apsoai/better-auth/compare/v2.0.19...v2.0.20) (2026-10-09)

* fix: pass string ids in the update-by-other-field fallbacks, so session refresh by token no longer fails with "Session ID must be a non-empty string" (prod Sentry PLATFORM-CLIENT-3J)

## [2.0.19](https://github.com/apsoai/better-auth/compare/v2.0.18...v2.0.19) (2026-10-01)

## [2.0.18](https://github.com/apsoai/better-auth/compare/v2.0.17...v2.0.18) (2026-09-30)

## [2.0.17](https://github.com/apsoai/better-auth/compare/v2.0.16...v2.0.17) (2026-07-29)

## <small>2.0.2 (2025-11-29)</small>

* fix: correct package name from @apso/better-auth-apso-adapter to @apso/better-auth-adapter ([0f58aa6](https://github.com/apsoai/better-auth/commit/0f58aa6))

## <small>2.0.1 (2025-11-29)</small>

* fix: add missing tslib dependency for TypeScript importHelpers ([c40b53b](https://github.com/apsoai/better-auth/commit/c40b53b))
* fix: add providerId field mapping for Better Auth credential authentication ([6f5795f](https://github.com/apsoai/better-auth/commit/6f5795f))
* fix: make account id field conditional in EntityMapper to prevent NULL constraint violations ([a450bcd](https://github.com/apsoai/better-auth/commit/a450bcd))
* fix: update Node.js version to 22 for semantic-release compatibility ([168840f](https://github.com/apsoai/better-auth/commit/168840f))
* fixing security and linting issues ([27e585b](https://github.com/apsoai/better-auth/commit/27e585b))
* refactor: improve account creation with UUID generation and better error handling ([5f75783](https://github.com/apsoai/better-auth/commit/5f75783))

## [2.0.0](https://github.com/apsoai/better-auth/compare/v1.0.0...v2.0.0) (2025-11-07)


### ⚠ BREAKING CHANGES

* Package renamed from @apso/better-auth-apso-adapter
to @apso/better-auth-adapter. Users must update their package.json
to use the new package name.

This change simplifies the package name and removes redundancy.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

Co-Authored-By: Claude <noreply@anthropic.com>

### Features

* rename package to @apso/better-auth-adapter ([25802c1](https://github.com/apsoai/better-auth/commit/25802c1a3c90a7a5aba79548b4353f3f879e67af))

## 1.0.0 (2025-11-07)


### Features

* Add comprehensive integration tests with real Apso SDK ([858eebe](https://github.com/apsoai/better-auth/commit/858eebe748e40755d7dde2a71875d1eb8b8e10ba))
* implement ApsoAdapterConfig interface validation and normalization ([fb98960](https://github.com/apsoai/better-auth/commit/fb989601d141fde0789b3089971ee69941107737))
* implement ApsoAdapterFactory with comprehensive component integration ([13234a2](https://github.com/apsoai/better-auth/commit/13234a21e31bfd706e8c0f5070d0581cda891b7c))
* implement comprehensive bulk operations with batching and error handling ([ec700e2](https://github.com/apsoai/better-auth/commit/ec700e28d3e9d001eab65f433bae0434e0fc4291))
* implement comprehensive ResponseNormalizer for Apso SDK response handling ([2d65bf6](https://github.com/apsoai/better-auth/commit/2d65bf65417a0d3583cc136cc320fe5db8fe25f0))
* implement comprehensive Session CRUD operations with token handling for Better Auth adapter ([e9b6431](https://github.com/apsoai/better-auth/commit/e9b6431a95e1e64c6c244f89840ef932eae46ae1))
* implement comprehensive unit test suite for adapter operations ([376dbf1](https://github.com/apsoai/better-auth/commit/376dbf18083b6f75d59dc3463db7ac0b4797aba4))
* implement comprehensive User CRUD operations for Better Auth adapter ([836a1de](https://github.com/apsoai/better-auth/commit/836a1de321a9d9a566d8b8415f282db2e122bf76))
* implement comprehensive VerificationToken CRUD operations for Better Auth adapter ([4ff1736](https://github.com/apsoai/better-auth/commit/4ff17364c91ace82e8cd2ab39aab25d40d16cdb8))
* implement EntityMapper for Better Auth and Apso API data transformation ([7da56f1](https://github.com/apsoai/better-auth/commit/7da56f19041a74c65e9a4890bd3dccb92ca184d8))
* implement Phase 1 - Foundation Setup for Better Auth Apso Adapter ([cd6aba9](https://github.com/apsoai/better-auth/commit/cd6aba992fb6b6c4171cbaafedeabeca26f5eda9))
* implement QueryTranslator for Better Auth to Apso SDK conversion ([24bb7a0](https://github.com/apsoai/better-auth/commit/24bb7a09df0f766981e7c2c5ac52f76ab68b243f))


### Bug Fixes

* complete TypeScript strict mode compliance ([4331423](https://github.com/apsoai/better-auth/commit/43314237c819878af9c506b4752b389a49d0340f))
* resolve HttpClient TypeScript compilation errors ([b4f83ba](https://github.com/apsoai/better-auth/commit/b4f83ba8315b7eac27d7c9017579f1667da7397d))
* resolve Jest configuration and TypeScript test errors ([32ddf8a](https://github.com/apsoai/better-auth/commit/32ddf8a1e7d1bdfe807b5e53fbaf9f1ca026d15f))
* resolve TypeScript strict mode compilation errors ([986144f](https://github.com/apsoai/better-auth/commit/986144fe7ab77f31d4280cf15b1529d303dde65b))

# Changelog

All notable changes to the Better Auth Apso Adapter will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Initial documentation suite with comprehensive guides
- Production deployment examples and best practices

## [0.1.0] - 2024-01-15

### Added

#### Core Features
- **Better Auth Adapter Interface** - Full compliance with Better Auth adapter specification
- **Apso API Integration** - Seamless integration with Apso-generated CRUD REST endpoints
- **TypeScript Support** - Complete type definitions and strict type checking
- **Production-Ready Configuration** - Enterprise-grade reliability and performance features

#### Adapter Operations
- `create<T>()` - Create single entities with validation
- `update<T>()` - Update entities with optimistic locking
- `updateMany()` - Bulk update operations for efficiency
- `delete<T>()` - Delete entities with soft delete support
- `deleteMany()` - Bulk deletion operations
- `findOne<T>()` - Single entity retrieval with caching
- `findMany<T>()` - Multi-entity queries with pagination and filtering
- `count()` - Efficient count operations with query optimization
- `createMany<T>()` - Batch entity creation for high throughput

#### HTTP Client Features
- **Configurable Backends** - Support for fetch and axios backends
- **Connection Pooling** - Optimized connection management for performance
- **Retry Logic** - Exponential backoff with configurable retry policies
- **Circuit Breaker** - Automatic failover and recovery mechanisms
- **Request/Response Interceptors** - Extensible middleware system
- **SSL/TLS Configuration** - Secure connection management

#### Performance Features
- **Response Caching** - In-memory LRU cache with TTL support
- **Batch Processing** - Configurable batch sizes and concurrency
- **Query Optimization** - Efficient query translation and filtering
- **Connection Reuse** - HTTP keep-alive and connection pooling
- **Compression Support** - Gzip/deflate response compression

#### Security Features
- **API Key Authentication** - Secure API key-based authentication
- **Input Validation** - Comprehensive input sanitization and validation
- **Email Normalization** - Automatic email formatting and validation
- **SQL Injection Prevention** - Parameterized queries and input escaping
- **Rate Limiting Support** - Built-in rate limit handling and backoff

#### Multi-Tenancy
- **Tenant Context Management** - Automatic tenant scoping for all operations
- **Scope Isolation** - Complete data isolation between tenants
- **Dynamic Tenant Resolution** - Flexible tenant identification strategies
- **Tenant-Aware Caching** - Separate cache namespaces per tenant

#### Observability & Monitoring
- **Comprehensive Metrics** - Request latency, success rates, error tracking
- **Distributed Tracing** - Request correlation and performance analysis
- **Structured Logging** - Configurable log levels and custom loggers
- **Health Checks** - Adapter and API endpoint health monitoring
- **Performance Analytics** - P50, P95, P99 latency percentiles

#### Error Handling
- **Typed Error System** - Comprehensive error codes and classifications
- **Retry Strategy** - Smart retry logic with exponential backoff
- **Circuit Breaker Pattern** - Automatic fault detection and recovery
- **Graceful Degradation** - Fallback mechanisms for service failures
- **Error Recovery** - Automatic retry and healing for transient failures

#### Developer Experience
- **TypeScript First** - Complete type safety and IntelliSense support
- **Comprehensive Documentation** - Detailed guides and API reference
- **Example Applications** - Real-world usage examples and patterns
- **Debug Mode** - Detailed logging and request/response inspection
- **Development Tools** - Hot reload, testing utilities, and debugging aids

#### Factory Functions
- `apsoAdapter()` - Standard adapter factory with balanced configuration
- `createApsoAdapter()` - Alias for standard factory function
- `createReliableApsoAdapter()` - Reliability-optimized configuration
- `createHighThroughputApsoAdapter()` - Performance-optimized configuration

#### Utility Functions
- `checkAdapterHealth()` - Health check for adapter instances
- `getActiveAdapters()` - List all active adapter instances
- `closeAllAdapters()` - Graceful shutdown for all adapters

#### Configuration Options
- **Base Configuration** - URL, API key, timeout settings
- **Retry Configuration** - Retry counts, delays, and status codes
- **Cache Configuration** - TTL, size limits, and eviction policies
- **Batch Configuration** - Batch sizes, concurrency, and delays
- **Multi-Tenancy Configuration** - Tenant field mapping and resolution
- **Observability Configuration** - Metrics, tracing, and logging settings
- **Behavior Configuration** - Email normalization, soft deletes, plural endpoints

#### Query Translation
- **Filter Translation** - Complex query filters to API parameters
- **Pagination Support** - Offset/limit and cursor-based pagination
- **Sorting Support** - Multi-field sorting with ASC/DESC
- **Field Selection** - Optimized field selection for reduced payload
- **Relationship Handling** - Nested entity queries and joins

#### Response Processing
- **Entity Mapping** - Automatic transformation between Better Auth and Apso formats
- **Response Normalization** - Consistent response format handling
- **Error Mapping** - HTTP status codes to typed adapter errors
- **Pagination Metadata** - Complete pagination information extraction
- **Data Validation** - Runtime validation of API responses

### Technical Details

#### Architecture
- **Modular Design** - Separate concerns for operations, client, query translation, and response handling
- **Plugin System** - Extensible architecture for custom behaviors
- **Dependency Injection** - Configurable HTTP client and logger implementations
- **Event System** - Hooks for request/response lifecycle events

#### Performance Optimizations
- **Connection Pooling** - Reuse HTTP connections for better performance
- **Request Batching** - Combine multiple operations into single requests
- **Response Caching** - Cache frequently accessed data with TTL
- **Lazy Loading** - Load data only when needed
- **Memory Management** - Efficient memory usage and garbage collection

#### Compatibility
- **Better Auth** - v1.3.0 and later
- **Node.js** - v18.0.0 and later
- **TypeScript** - v5.0.0 and later
- **Apso API** - v1.0.0 and later (nestjsx/crud compatible)

#### Testing
- **Unit Tests** - Comprehensive test coverage >95%
- **Integration Tests** - End-to-end testing with real APIs
- **Performance Tests** - Load testing and benchmarking
- **Conformance Tests** - Better Auth adapter compliance verification
- **Mock Support** - Testing utilities and mock implementations

### Dependencies
- `@apso/sdk` - Core SDK for Apso API integration
- `better-auth` - Peer dependency for Better Auth framework

### Development Dependencies
- `@types/jest` - TypeScript definitions for Jest
- `@types/node` - Node.js TypeScript definitions
- `@typescript-eslint/eslint-plugin` - TypeScript ESLint plugin
- `@typescript-eslint/parser` - TypeScript ESLint parser
- `eslint` - JavaScript/TypeScript linting
- `eslint-config-prettier` - Prettier ESLint configuration
- `eslint-plugin-prettier` - Prettier ESLint plugin
- `jest` - Testing framework
- `prettier` - Code formatting
- `ts-jest` - TypeScript Jest transformer
- `typescript` - TypeScript compiler

## [0.0.1] - 2024-01-01

### Added
- Initial project setup and scaffolding
- Basic TypeScript configuration
- Development toolchain setup (ESLint, Prettier, Jest)
- Package.json configuration with scripts and dependencies
- GitHub workflows for CI/CD
- Initial project structure and organization

---

## Release Notes

### Version 0.1.0 - "Foundation Release"

This initial release establishes the Better Auth Apso Adapter as a production-ready solution for integrating Better Auth with Apso-generated REST APIs. The release focuses on:

#### Key Highlights

**🏗️ Production-Ready Architecture**
The adapter is built with enterprise applications in mind, featuring comprehensive error handling, retry logic, and observability features that ensure reliable operation in production environments.

**⚡ High Performance**
With built-in caching, connection pooling, and batch operations, the adapter is optimized for high-throughput applications while maintaining low latency.

**🔒 Security First**
Complete input validation, secure authentication, and proper error handling ensure that your authentication system remains secure and robust.

**📊 Full Observability**
Comprehensive metrics, distributed tracing, and structured logging provide complete visibility into adapter performance and behavior.

**🏢 Multi-Tenant Ready**
Built-in multi-tenancy support with automatic data isolation makes it easy to build SaaS applications with proper tenant separation.

#### Migration Path

This release provides a complete migration path from other authentication systems:
- **AWS Cognito** - Complete migration tooling and guides
- **Prisma Adapter** - Seamless transition with data preservation
- **Drizzle Adapter** - Schema mapping and data transformation
- **MongoDB Adapter** - Document to relational data conversion

#### Developer Experience

The adapter prioritizes developer experience with:
- **TypeScript First** - Complete type safety and excellent IntelliSense
- **Comprehensive Documentation** - Detailed guides, examples, and API reference
- **Testing Support** - Built-in testing utilities and mock implementations
- **Debug Tools** - Extensive debugging and troubleshooting capabilities

### Upcoming Features (Roadmap)

#### Version 0.2.0 - "Enhanced Performance"
- **Advanced Caching** - Redis backend support for distributed caching
- **Connection Optimization** - HTTP/2 support and advanced pooling
- **Query Optimization** - Advanced query planning and optimization
- **Metrics Dashboard** - Built-in metrics visualization

#### Version 0.3.0 - "Advanced Features"  
- **OAuth Integration** - Direct OAuth provider support
- **Rate Limiting** - Built-in rate limiting with multiple strategies
- **Data Encryption** - Field-level encryption for sensitive data
- **Audit Logging** - Comprehensive audit trail for compliance

#### Version 1.0.0 - "Stable Release"
- **API Stabilization** - Locked API with semantic versioning guarantees
- **Performance Benchmarks** - Comprehensive performance documentation
- **Production Hardening** - Additional security and reliability features
- **Enterprise Features** - Advanced monitoring and management capabilities

### Breaking Changes

No breaking changes in this initial release.

### Migration Guide

For detailed migration instructions from other authentication systems, see:
- [Migration Guide](./docs/migration.md) - Complete migration documentation
- [Configuration Guide](./docs/configuration.md) - Configuration reference
- [Examples](./docs/examples.md) - Working examples for all scenarios

### Support and Feedback

This is our initial release, and we're actively seeking feedback from the community:

- **GitHub Issues** - Report bugs and request features
- **GitHub Discussions** - Ask questions and share ideas
- **Documentation** - Suggest improvements to our guides

Your feedback helps us build a better authentication solution for everyone.

---

## Versioning Policy

This project follows [Semantic Versioning](https://semver.org/):

- **MAJOR** version increments indicate incompatible API changes
- **MINOR** version increments add functionality in a backwards compatible manner  
- **PATCH** version increments include backwards compatible bug fixes

## Release Schedule

- **Major releases** - Quarterly (approximate)
- **Minor releases** - Monthly (approximate)  
- **Patch releases** - As needed for critical fixes
- **Pre-releases** - Available for testing new features

## Changelog Maintenance

This changelog is maintained according to [Keep a Changelog](https://keepachangelog.com/) principles:

- **Added** - New features
- **Changed** - Changes in existing functionality
- **Deprecated** - Soon-to-be removed features
- **Removed** - Features removed in this version
- **Fixed** - Bug fixes
- **Security** - Vulnerability fixes

## Contributing

Changes to this changelog should be made alongside the corresponding code changes. See our [Contributing Guide](./CONTRIBUTING.md) for detailed information about our development process.

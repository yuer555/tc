# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# 语言要求
全程会话用中文

## Project Overview

AI-Driven Project Delivery System (AI项目交付流程系统) is an enterprise-grade system that automates the entire project delivery workflow from idea to delivery using AI and Specification-Driven Development (SDD).

**Architecture**: Three-layer system (Frontend: Vue 3 | Middleware: Node.js/TypeScript | Backend: Java Spring Boot)

**Current Status**: 100% core functionality complete (9 milestones finished)

## Essential Commands

### Setup & Dependencies

```bash
# Initialize database (one-time)
mysql -u root -p < database/init.sql

# Or using Docker Compose (recommended)
docker-compose up -d

# Install Node.js middleware dependencies
cd nodejs-middleware && npm install && cd ..
```

### Build & Compile

```bash
# Backend: Compile Maven project
cd backend && mvn clean compile && cd ..

# Middleware: Build TypeScript
cd nodejs-middleware && npm run build && cd ..

# Backend: Full build with tests (if test files exist)
cd backend && mvn clean package && cd ..
```

### Run & Development

```bash
# Start all services (recommended - handles Docker, DB init, services)
./scripts/start-all.sh

# Or start services individually:

# Backend only (port 8080)
cd backend && mvn spring-boot:run

# Middleware only (port 3000, requires backend running)
cd nodejs-middleware && npm run dev

# Stop all services
./scripts/stop-all.sh

# View logs
tail -f backend/logs/backend.log
tail -f nodejs-middleware/logs/middleware.log
```

### Database & Environment

```bash
# Database services via Docker Compose
docker-compose up -d        # Start MySQL (3306) and Redis (6379)
docker-compose down         # Stop services

# Check environment setup
./scripts/check-env.sh

# Backend configuration: database connection via environment variables
# Edit or create backend/.env:
DB_HOST=localhost
DB_PORT=3306
DB_NAME=ai_delivery
DB_USERNAME=root
DB_PASSWORD=rootpassword
REDIS_HOST=localhost
REDIS_PORT=6379
```

### Common Development Tasks

```bash
# Backend: Run specific service or controller (no standard test files found)
# Verify API endpoints using:
curl http://localhost:8080/swagger-ui/index.html

# Middleware: Run linter
cd nodejs-middleware && npm run lint

# Middleware: Run tests
cd nodejs-middleware && npm test

# Check service health
curl http://localhost:8080/actuator/health      # Backend health
curl http://localhost:3000/health               # Middleware health
```

## Codebase Architecture

### Backend (Java Spring Boot)

**Key Packages** (`backend/src/main/java/com/aidelivery/`):

- **`sdd/`** - SDD (Specification-Driven Development) core module
  - `annotations/` - @Requires, @Ensures, @Invariant, @FormalSpec annotations
  - `aspect/` - AspectJ AOP implementation for runtime verification
  - `engine/` - SpEL expression parser and verification engine
  - `exception/` - SddViolationException and subclasses
  - `compliance/` - SDD compliance checking and reporting
  - `example/` - BankAccountExample demonstrating SDD usage
  - `service/` - SDD verification service

- **`controller/`** - REST API endpoints
  - SddDemoController - Demonstration endpoints for SDD
  - ProjectController, IdeaController, PrdController, etc. (CRUD endpoints)

- **`service/`** - Business logic layer
  - Service interfaces and implementations for all domain entities

- **`config/`** - Spring configuration
  - Database, Redis, MyBatis-Plus, AspectJ configuration

- **`common/`** - Shared utilities
  - `result/` - Result<T> response wrapper, ResultCode enums
  - `exception/` - GlobalExceptionHandler, BusinessException
  - `enums/` - Domain enums (ProjectStatus, IdeaSource, etc.)
  - `constant/` - Application constants
  - `util/` - Utility classes

- **`workflow/`** - Workflow engine
  - `state/` - Workflow state management
  - `stage/` - Pipeline stages (Idea → PRD → Design → Task → Testing → Delivery)
  - `event/` - Event-driven workflow triggers

- **`infrastructure/`** - Infrastructure layer
  - `cache/` - Redis cache management

**Database**: MySQL 8.0+ with 12 core tables + views + stored procedures
- Connection: HikariCP pool, url from environment variables (DB_HOST, DB_PORT, DB_NAME, DB_USERNAME, DB_PASSWORD)

**Key Dependencies**:
- Spring Boot 3.2.0
- MyBatis-Plus 3.5.5 (automatic CRUD)
- AspectJ 1.9.21 (AOP verification)
- FastJSON2 2.0.45 (JSON processing)
- Hutool 5.8.24 (utilities)

### Middleware (Node.js TypeScript)

**Directory** (`nodejs-middleware/src/`):

- **Main** - Express.js application setup, routing, middleware configuration
- **AI Integration** - Claude and OpenAI API adapters
- **Prompt Templates** - PRD generation, technical design, task decomposition, test case generation, code generation
- **WebSocket** - Real-time streaming responses
- **Controllers** - Request handlers for AI operations
- **Utilities** - Helper functions for prompt engineering and context management

**Key Dependencies**:
- Express 4.18.2
- TypeScript 5.3.3
- @anthropic-ai/sdk (Claude API)
- openai 4.20.1 (OpenAI API)
- ws 8.14.2 (WebSocket)
- Axios (HTTP client)

**Environment** (`nodejs-middleware/.env`):
- CLAUDE_API_KEY - Claude API credentials
- OPENAI_API_KEY - OpenAI API credentials
- BACKEND_URL - Backend service URL (default: http://localhost:8080)

### Frontend (Vue 3)

**Status**: Minimal setup (directory exists, not yet fully implemented)

**Location**: `frontend/` directory

## SDD (Specification-Driven Development) Integration

The system implements SDD throughout the development pipeline:

**Key Annotations** (in backend code):
```java
@FormalSpec(description="...", version="1.0", critical=true)
@Invariant("condition")              // Class-level invariant
@Requires("precondition")            // Method precondition
@Ensures("postcondition")            // Method postcondition
```

**Features**:
- SpEL expression support (conditions can reference fields and parameters)
- `old()` function to reference pre-execution state
- `result` keyword for postcondition return value checks
- Multiple severity levels (WARNING, ERROR, CRITICAL)
- Automatic verification via AspectJ at runtime
- SDD compliance reporting and statistics

**Example Usage**: See `com.aidelivery.sdd.example.BankAccountExample` for complete demonstration

## Important Design Patterns

1. **Three-Layer Architecture**:
   - Frontend (Vue): UI presentation only
   - Middleware (Node.js): AI integration, prompt engineering, streaming
   - Backend (Java): Core business logic, SDD verification, data persistence

2. **AI Multi-Model Orchestration**:
   - Different models for different task types (Claude for long reasoning, GPT-4 for code)
   - Intelligent routing and fallback strategies
   - Cost tracking and optimization

3. **Workflow Engine**:
   - State machine-driven pipeline
   - Human review checkpoints
   - SDD verification gates
   - Event-based trigger system

4. **Data Model**:
   - JSON fields for flexible document structures (PRD, designs, specifications)
   - Temporal tracking (created_at, updated_at)
   - Soft deletes (deleted flag)
   - SDD specification embedded in each domain entity

## Directory Structure

```
tc/
├── backend/                    Java Spring Boot application
│   ├── pom.xml
│   ├── src/main/java/com/aidelivery/
│   ├── src/main/resources/
│   │   └── application.yml    Database, Redis, MyBatis config
│   ├── logs/                  Application logs
│   └── .env                   Environment variables (optional)
├── nodejs-middleware/          Node.js TypeScript middleware
│   ├── package.json
│   ├── src/
│   ├── dist/                  Compiled JavaScript
│   ├── logs/                  Middleware logs
│   └── .env                   API keys and config
├── frontend/                   Vue 3 application (minimal)
├── database/
│   ├── init.sql               Database schema initialization
│   ├── demo_data.sql          Demo data for testing
│   └── README.md              Database documentation
├── scripts/
│   ├── start-all.sh           One-click startup (Docker + services)
│   ├── start-backend.sh
│   ├── start-middleware.sh
│   ├── stop-all.sh
│   ├── stop-backend.sh
│   ├── stop-middleware.sh
│   └── check-env.sh           Environment verification
├── docs/                       Project documentation
│   ├── MILESTONE_*.md         Completion reports
│   ├── IMPLEMENTATION_PROGRESS.md
│   ├── QUICK_START.md
│   └── FILES_CREATED.md
├── docker-compose.yml         MySQL and Redis services
├── README.md                  Main project documentation
├── START_HERE.md              Quick start guide
├── PROJECT_SUMMARY.md         Detailed technical summary
└── CLAUDE.md                  This file
```

## Key Workflow

1. **Project Creation**: User creates project and inputs idea
2. **PRD Generation**: AI generates Product Requirement Document with SDD formal specification
3. **Technical Design**: AI creates architecture and API design with SDD constraints
4. **Task Decomposition**: AI breaks down into individual tasks with dependencies and SDD specs
5. **Test Generation**: AI creates test cases including SDD verification test cases
6. **Code Generation**: AI generates code with SDD annotations injected
7. **Runtime Verification**: AspectJ verifies SDD conditions at runtime
8. **Delivery Report**: System generates compliance report and delivery documentation

## Common Modification Patterns

**Adding New Endpoints**:
1. Create DTO in `backend/src/main/java/com/aidelivery/dto/`
2. Create Service in `backend/src/main/java/com/aidelivery/service/`
3. Create Controller in `backend/src/main/java/com/aidelivery/controller/`
4. Map database entity in mapper (MyBatis-Plus auto-generated)

**Adding SDD Verification**:
1. Add @Invariant, @Requires, @Ensures annotations to class/methods
2. Use SpEL expressions for conditions
3. AspectJ automatically intercepts and verifies at runtime
4. Check statistics via `/api/sdd/demo/statistics` endpoint

**Extending AI Integration**:
1. Add prompt template in middleware
2. Create controller method to handle request
3. Call AI adapter (Claude or OpenAI)
4. Stream response via WebSocket to frontend

## Debugging & Troubleshooting

**Service Not Starting**:
```bash
# Check environment setup
./scripts/check-env.sh

# Verify Docker services
docker-compose ps

# Check logs
tail -f backend/logs/backend.log
tail -f nodejs-middleware/logs/middleware.log
```

**Database Connection Issues**:
```bash
# Test MySQL connection
docker-compose exec mysql mysql -u root -prootpassword -e "SELECT 1;"

# Check database exists
docker-compose exec mysql mysql -u root -prootpassword -e "USE ai_delivery; SHOW TABLES;"
```

**Port Conflicts**:
- Backend uses port 8080
- Middleware uses port 3000
- MySQL uses port 3306
- Redis uses port 6379

Check with: `lsof -i :PORT_NUMBER`

## Notes

- The project is 100% complete for core functionality as of milestone 9
- Frontend development is optional; backend provides full REST API
- SDD verification is production-ready and can be toggled on/off
- All services log to `logs/` directories within their respective folders
- Demo data is available via `./scripts/start-all.sh` interactive setup

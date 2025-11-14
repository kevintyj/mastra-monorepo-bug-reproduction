# Mastra Monorepo Workspace Dependency Resolution Issue

**Minimal reproduction** of Mastra bundler failing to resolve nested workspace dependencies with subpath exports and barrel imports.

## Issue Summary

When running `mastra dev` in a pnpm monorepo, the bundler fails when **a workspace package imports from another workspace package** that uses subpath exports pointing to barrel files.

**Error:**
```
Error [ERR_MODULE_NOT_FOUND]: Cannot find module 
'/path/to/packages/queue/src/handlers/message.handler' 
imported from /path/to/packages/queue/src/handlers/index.ts
```

**Root Cause:** Mastra's bundler fails to resolve local re-exports within barrel files when accessed via subpath exports in **nested workspace dependencies**.

## Dependency Chain

```
packages/ai (Mastra instance)
  └─> @repo/wrapper
       └─> @repo/queue/handlers (subpath export → barrel file - TRIGGERS BUG)
            └─> message.handler.ts (re-exported by barrel)
```

### Exact Conditions to Trigger Bug:
1. ✅ **Nested dependency**: Mastra package imports from workspace package A, which imports from workspace package B
2. ✅ **Subpath export**: Package B has subpath export (e.g., `@repo/queue/handlers`)
3. ✅ **Barrel import**: Subpath points to `index.ts` that re-exports local files

### What Does NOT Trigger Bug:
- ❌ Direct imports from Mastra package (even with subpath + barrel)
- ❌ Dots in filenames (irrelevant)
- ❌ Barrel exports without subpaths

## Reproduction Steps

1. **Install dependencies**:
   ```bash
   pnpm install
   ```

2. **Run the dev command**:
   ```bash
   pnpm --filter @repo/ai dev
   ```

3. **Observe the error**: Mastra bundler will fail with:
   ```
   Error [ERR_MODULE_NOT_FOUND]: Cannot find module 
   '/Users/.../packages/queue/src/handlers/message.handler' 
   imported from /Users/.../packages/queue/src/handlers/index.ts
   ```

## Why It Fails

When Mastra's bundler processes **nested workspace dependencies**, it:
1. ✅ Correctly resolves the subpath export to the barrel file (`handlers/index.ts`)
2. ❌ **Fails to resolve the barrel's local re-exports** (e.g., `./message.handler`)
3. Attempts to import source files **without the `.ts` extension** at runtime
4. Throws `ERR_MODULE_NOT_FOUND`

## Expected Behavior

Mastra should resolve the complete import chain, including local re-exports within barrel files, when processing nested workspace dependencies.

## Actual Behavior

The bundler only fails with **nested dependencies**:
- **FAILS**: Mastra package → workspace package A → workspace package B (with subpath + barrel)
- **WORKS**: Mastra package → workspace package B (with subpath + barrel) directly

## Repository Structure

```
packages/
├── ai/           # Mastra instance
│   └── src/mastra/index.ts    # Imports from @repo/wrapper
├── wrapper/      # Intermediate package (triggers bug)
│   └── src/index.ts           # Imports from @repo/queue/handlers
└── queue/        # Package with subpath + barrel
    ├── package.json           # Defines "./handlers" subpath export
    └── src/handlers/
        ├── index.ts           # Barrel file (re-exports)
        └── message.handler.ts # Actual implementation
```

## Tested Environment

- Package Manager: pnpm 10.15.0
- Mastra: alpha (latest)
- Node.js: 24.6.0
- Workspace Structure: Turborepo + pnpm workspaces

## Workarounds

### Option 1: Remove Intermediate Package
Import directly from the Mastra package:
```typescript
// In packages/ai/src/mastra/index.ts
import { MessageHandler } from "@repo/queue/handlers";  // ✅ Works
```

### Option 2: Use Root Imports
```typescript
import { MessageHandler } from "@repo/queue";  // ✅ Works
```

### Option 3: Direct Subpath Exports (No Barrel)
```json
{
  "exports": {
    "./handlers/message": "./src/handlers/message.handler.ts"
  }
}
```

# @inzpro/rich-content

The shared rich content format: a versioned Tiptap/ProseMirror JSON schema used by the backend, editors and renderers ([ADR-0019](../../docs/adr/0019-versioned-rich-content.md)). [docs/rich-content.md](../../docs/rich-content.md) describes the format and the web renderer.

**Runtime:** Universal JavaScript.

- `rich-content` holds `RichContent`, the version 1 schema every write decodes with, whose type is a shallow brand that only a decode produces (read the nodes through `AnyRichContentNode`), and `AnyRichContent`, the permissive shape renderers decode so that content from a newer schema still reaches them. It also has `paragraphs` for converting plain text and `imageAssetIds`.
- `to-markdown` renders content as Markdown for agents with Tiptap's static renderer, and `from-markdown` reads it back, failing with `UnsupportedMarkdown` that names every element the schema has no place for ([Markdown](../../docs/rich-content.md#markdown)).
- `fixtures` holds one valid document per node and an unsupported-node document. Every renderer tests against them.

It holds no React, no HTTP contracts and no asset storage: the contract that carries asset addresses is `ResolvedRichContent` in `@inzpro/api-contracts/modules/learning-content/responses`.

## Usage

```ts
import { RichContent } from '@inzpro/rich-content/rich-content'
```

## Dependencies

Follow the workspace dependency directions in [policy.ts](../tools/src/oxlint/architecture-policy.ts). The [architecture guide](../../docs/architecture.md) explains package placement, test exceptions, wildcard exports, and verification.

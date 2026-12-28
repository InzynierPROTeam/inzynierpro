# Rich content

How explanations and, later, oral answers are stored, validated and rendered. The decision is [ADR-0019](adr/0019-versioned-rich-content.md); the format lives in [`@inzpro/rich-content`](../packages/rich-content/README.md).

## Format

Content is Tiptap/ProseMirror JSON wrapped with its schema version: `{ "version": 1, "doc": { "type": "doc", "content": [...] } }`. An editor loads `doc` directly. Version 1 allows:

| Node                                            | Shape                                                                                  |
| ----------------------------------------------- | -------------------------------------------------------------------------------------- |
| `paragraph`                                     | Optional `text` content.                                                               |
| `heading`                                       | `attrs.level` 2, 3 or 4; the page and dialog titles own level 1.                       |
| `text`                                          | Non-empty `text`, optional `marks` of `bold`, `italic`, `superscript` and `subscript`. |
| `bulletList`, `orderedList`                     | One or more `listItem`; an ordered list may set `attrs.start`.                         |
| `listItem`, `blockquote`                        | One or more block nodes.                                                               |
| `table`, `tableRow`, `tableHeader`, `tableCell` | Rows of header or body cells; a cell may set `colspan` and `rowspan`.                  |
| `image`                                         | `attrs.assetId`, non-empty `attrs.alt` and `attrs.caption` (text or `null`).           |

Images reference a row of `content_assets` (storage key, media type, width, height, size in bytes). Content never embeds image data.

## Writing

Writes decode content with `Schema.decodeEffect(RichContent)`: unknown nodes and marks fail, and attributes outside the schema are not kept. The technical seed converts its plain-text explanations with `paragraphs` and decodes them the same way. Inside the write transaction the learning-content repository rejects an image whose asset is not stored (`UnknownContentAsset`). Content is stored as `jsonb`.

## Reading

Responses carry `ResolvedRichContent`: the stored content plus an `assets` list of `ContentAssetAddress`, each referenced asset's `url`. Files live in a private S3-compatible bucket behind the learning-content `FileStorage` port (ADR-0017): MinIO locally and in tests, Cloudflare R2 when deployed. The S3 adapter uses `PutObject`, `GetObject`, `HeadObject`, `DeleteObject` and presigned `GetObject` and `PutObject`, all supported by R2.

A handler signs addresses only after its read has authorized the content: path access, and published or session content the learner may see. Mappers stay pure and take the addresses as an argument; the handler wraps them with `withContentAssetAddresses(contentsOf, toResponse)`, so one response signs once. `signContentAssetAddresses` collects the image asset IDs of the returned content (for a quiz check, only once it is answered), reads their storage keys in one query and signs a `GET` address valid for one hour. An asset without a stored row keeps `url: null`; when the addresses cannot be signed, the response keeps every `url` `null` and the API logs a warning, so the content stays readable with placeholders. The contract decodes content with the permissive `AnyRichContent`, so a client older than the content still receives it.

The technical seed uploads its diagram from `packages/backend/src/seed/assets` and records it in `content_assets`.

## Image upload

Editors upload images straight from the browser to the bucket, under the `content:edit` permission:

1. `POST /api/v1/admin/content-assets/uploads` with the `mediaType` (PNG, JPEG or WebP) and the `size` in bytes, up to 5 MB, returns the `assetId`, a signed `uploadUrl` valid for 15 minutes and its expiry.
2. The browser sends the file with `PUT` to `uploadUrl`, with `content-type` set to the declared media type. The signature covers the media type and the size, so the bucket refuses another one.
3. `POST /api/v1/admin/content-assets/uploads/{assetId}/confirmation`, within an hour of the request, reads the stored file, takes its media type and dimensions (as shown, after EXIF rotation) from its bytes and records the row in `content_assets`. It returns the asset with a signed `url`. Confirming a recorded asset returns it again. A missing, oversized or unsupported file is refused with `content_upload_rejected`, and an unknown or expired upload with `content_upload_not_found`.

The browser uploads to `content-uploads/{assetId}`; confirmation copies the verified bytes to a new key under `content-assets/{assetId}/`, so a later `PUT` to the same signed address cannot change a recorded image. Every object is recorded in `pending_files` before it is written, and recording the asset removes that entry in the same transaction. The worker's hourly purge removes entries older than 24 hours with their objects ([background-jobs.md](background-jobs.md#queues)). A recorded asset stays.

## Markdown

Agents read and write content as Markdown (ADR-0033); it is never stored. `toMarkdown` and `fromMarkdown` in `@inzpro/rich-content` convert it, and supported content survives the round trip.

| Content                                   | Markdown                                                                                                        |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Heading, levels 2 to 4                    | `##` to `####`                                                                                                  |
| Bold, italic                              | `**x**`, `*x*`, or `<strong>` and `<em>` where delimiters would not be read as emphasis                         |
| Superscript, subscript                    | `<sup>x</sup>`, `<sub>x</sub>`                                                                                  |
| Lists, quotes                             | `-`, `1.`, `>`                                                                                                  |
| Table with one header row and plain cells | A pipe table                                                                                                    |
| Any other table                           | `<table>`, `<tr>`, `<th>` and `<td>` with `colspan` and `rowspan`, cell content in Markdown between blank lines |
| Image                                     | A Markdown image on its own line, its source `asset:` with the asset ID and its title the caption               |
| Empty paragraph                           | `<p></p>`                                                                                                       |

Code, links, strikethrough, horizontal rules, line breaks, task lists, headings of other levels, other HTML and images without an asset reference are refused. The parser walks the tokens of `marked`, the parser under Tiptap's Markdown support, because that support drops what it cannot map.

## Web editor

`RichTextEditor` in `@inzpro/ui/components/rich-text-editor` edits the format above on Tiptap; see the [UI package](../packages/ui/README.md#rich-text-editor).

## Web renderer

`RichText` in `@inzpro/ui/components/rich-text` renders the nodes above inside `typeset typeset-docs`, so the shared [Typeset](https://ui.shadcn.com/docs/typeset) styles in `packages/ui/src/styles/typeset.css` lay out the HTML and every web client gets the same typography. Header rows go in `thead`, and tables sit in `typeset-scroll`. The renderer never drops content silently:

- an image without an address shows a placeholder with its alternative text, and its caption;
- an unknown node, or a known node with attributes it cannot use, shows "Ten fragment nie może zostać wyświetlony w tej wersji aplikacji." in its place, inline within a paragraph;
- text with an unknown mark keeps its text without that formatting.

The placeholder and the message carry `data-slot`, so Typeset leaves their own styles alone. The tests render the shared fixtures from `@inzpro/rich-content/fixtures`, one per node plus an unsupported node. A new renderer tests against the same fixtures, and adding a node adds a fixture.

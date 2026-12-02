# Project documentation

[中文README](../README.md) · [English README](../README.en.md) · [Current manual and 70 screenshots](studio/61-当前系统使用手册与完整截图.md) · [Documentation index](studio/README.md)

The independent Web canvas is deployed as **168.1**. Its completed acceptance and exact limits are in [document 60](studio/60-连接退出反馈与目录容错优化.md); physical-phone and real writing-provider checks remain resource-dependent. [Git/README audit 62](studio/62-README与Git交付完整性复核.md) covers branch and file completeness. Older HOLD records refer to their own historical acceptance scope.

Build the current product from `web/` in managed mode and follow the [current deployment guide](studio/21-独立画布部署与使用.md). The deployed canvas serves static files and does not require this optional Next.js documentation server. The original API remains independent. Local Docker, WSL and virtual machines are prohibited.

## Optional upstream documentation site

The following is retained upstream documentation-site information, not the canvas startup procedure.

This is a Next.js application generated with
[Create Fumadocs](https://github.com/fuma-nama/fumadocs).

It runs as a server-backed Next.js docs site and is configured for standalone
output. Route handlers such as search and LLM text remain available at runtime.

Run development server:

```bash
bun run dev
```

Build and run local production server:

```bash
bun run build
bun run start
```

## Explore

In the project, you can see:

- `lib/source.ts`: Code for content source adapter, `loader()` provides the interface to access your content.
- `lib/layout.shared.tsx`: Shared options for layouts, optional but preferred to keep.

| Route                     | Description                                            |
| ------------------------- | ------------------------------------------------------ |
| `app/(home)`              | The route group for your landing page and other pages. |
| `app/docs`                | The documentation layout and pages.                    |
| `app/api/search/route.ts` | The Route Handler for search.                          |

### Fumadocs MDX

A `source.config.ts` config file has been included, you can customise different
options like frontmatter schema.

Read the [Introduction](https://fumadocs.dev/docs/mdx) for further details.

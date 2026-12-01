# Upstream UI sources

The view markup, icons and styles in this folder are adapted from woniuniuniu/dsh-media-desk 2.7.2, commit d51464345705489b942bdcec242375ee3930c2b6 (MIT). `styles.css` is copied byte-for-byte. The local desk/i18n adapters call the existing browser stores and APIs; no DSH host or plugin runtime is installed.

The scoped host token sheet derives from deepseek-ai/deepseek-harness commit 841f76d3c51966375ebed9b25512ebce4ac02079 (MIT), base.css/design-platform.css/corner-shape.css/gradient-shadow-text.css. Its only selector changes scope host root/body styles to `.dsh-host`, keeping other routes isolated.

Both MIT notices are retained in web/public/licenses/. Additional review, local storage, language and explicit-generation controls preserve this project's data and request contracts.

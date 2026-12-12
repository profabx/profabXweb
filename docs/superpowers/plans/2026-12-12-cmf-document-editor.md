# CMF document editor redesign

Requested outcome: replace the basic CMF editor with Feishu-style document layout and block interactions. Preserve existing documents and public read-only permissions. Explicit save continues to publish; typing only saves a recoverable local draft.

1. Replace browser execCommand with a schema-based Tiptap editor, bundled locally by the existing Vite build. Support rich paste, history, headings, lists, links, images, tables, text color/highlight and alignment.
2. Provide document header/status, quiet page canvas, heading outline, persistent toolbar, selection bubble, left block add/action controls, searchable keyboard-operated slash menu, inline dialogs and unsaved-navigation protection.
3. Keep the existing content tree API and extend its strict schema for safe formatting attributes. Render these identically in public/admin readers. Backups and optimistic conflict checks remain authoritative.
4. Test rich formatting roundtrip and unsafe input rejection; browser-test block insertion, selection formatting, undo, tables, save/cancel, draft recovery and public permissions without publishing test text. Run regression tests and both builds.
5. Mirror the local management site, publish dated changes and verify CI and deployed resources. Do not open a user preview or replace customer data during tests.

Feishu reference: https://www.feishu.cn/hc/zh-CN/articles/360049067898 and https://www.feishu.cn/hc/zh-CN/articles/360044024994. Collaboration/comments/account permissions are outside the local CMF editor scope and must not be represented as implemented.

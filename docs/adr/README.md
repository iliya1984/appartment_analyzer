# Architecture decision records

| #    | Decision                                                                             | Status             |
| ---- | ------------------------------------------------------------------------------------ | ------------------ |
| 0001 | [App at repo root, legacy site kept in `legacy/`](0001-app-location.md)              | Accepted           |
| 0002 | [Data stays a typed module generated from the workbook](0002-data-source.md)         | Superseded by 0008 |
| 0003 | [Personal list in localStorage, legacy-compatible](0003-my-list-storage.md)          | Accepted           |
| 0004 | [Drop the Claude artifact runtime integration](0004-drop-claude-runtime.md)          | Accepted           |
| 0005 | [three.js upgraded r128 → r187 with legacy look](0005-threejs-upgrade.md)            | Accepted           |
| 0006 | [SheetJS from the vendor CDN, lazy-loaded](0006-sheetjs-source.md)                   | Accepted           |
| 0007 | [Toolchain version pins](0007-toolchain-pins.md)                                     | Accepted           |
| 0008 | [The apartment data lives in MySQL, served by a read API](0008-mysql-data-source.md) | Accepted           |
| 0009 | [User data in MySQL: the API writes apartment notes](0009-apartment-notes.md)        | Accepted           |

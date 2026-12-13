# 日誌發文小抄

## 新增一篇文章（3 步驟）

1. 從 `_templates/` 複製 `post.md`（或電影心得用的 `movie.md`）到 `content/journal/`。
2. 重新命名成英文網址 slug，例如：`content/journal/my-first-post.md`（網址就會是 `/journal/my-first-post`）。
3. 編輯內容，寫完後把開頭的 `draft: true` 刪掉（或改成 `false`），commit 並 push 就會自動發佈。

## 規則提醒

- `content/journal/_templates/` 與 `_` 開頭的檔名、`README.md` 都不會發佈到網站上。
- `cat` 支援五種分類：`diary`（日記）、`web`（技術分享）、`ai`（AI）、`unbox`（開箱）、`movie`（電影）。
- 圖片請放進 `public/journal/`，文章內用 `![圖片說明](/journal/檔名.jpg)` 引用即可。
- 閱讀時間（分鐘）若沒在 frontmatter 填 `read`，系統會自動依字數估算。

# 日誌發文小抄

文章網址使用 **6 碼隨機短碼**（例如 `/journal/k8m2x9`），檔案名稱可以照自己方便整理的習慣取（例如 `2026-12-13-hhkb.md`），之後就算改檔名也不會讓舊連結失效。

## 方式一：在本機電腦發文（推薦）

```bash
# 建立一般文章草稿（自動帶入今天日期與隨機 6 碼 id）
npm run new-post

# 指定檔名關鍵字（會建立 2026-12-13-hhkb.md）
npm run new-post -- hhkb

# 建立電影心得草稿
npm run new-post -- --movie dune
```

寫完後把開頭的 `draft: true` 刪掉（或改 `false`），commit 並 push 就會自動發佈。

## 方式二：用手機或別台電腦遠端發文

1. 直接在 GitHub 網頁版／GitHub App 進到 `content/journal/`，新增或上傳 `.md` 檔。
2. 開頭的 `id` **可以留空或不寫**——push 到 `main` 後，GitHub Action 會自動幫它補上固定 6 碼短碼並存回 Repo，接著網站就會自動部署上線。

## 規則提醒

- `content/journal/_templates/` 與 `_` 開頭的檔名、`README.md` 都不會發佈到網站上。
- `cat` 支援五種分類：`diary`（日記）、`web`（技術分享）、`ai`（AI）、`unbox`（開箱）、`movie`（電影）。
- 圖片請放進 `public/journal/`，文章內用 `![圖片說明](/journal/檔名.jpg)` 引用即可。
- 閱讀時間（分鐘）若沒在 frontmatter 填 `read`，系統會自動依字數估算。

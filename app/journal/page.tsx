import JournalRiver from "@/components/JournalRiver";
import { getAllPosts } from "@/lib/posts";

export const metadata = {
  title: "日誌",
  description: "開發筆記、AI 實驗、開箱心得與生活隨手記，依時間排列並支援分類篩選。",
};

export default function JournalPage() {
  const posts = getAllPosts();
  return <JournalRiver posts={posts} />;
}

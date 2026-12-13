import JournalRiver from "@/components/JournalRiver";
import { getAllPosts } from "@/lib/posts";

export const revalidate = 60;

export const metadata = {
  title: "日誌",
  description: "生活隨手記、開箱心得與偶爾整理的筆記，依時間排列並支援分類篩選。",
};

export default async function JournalPage() {
  const posts = await getAllPosts();
  return <JournalRiver posts={posts} />;
}

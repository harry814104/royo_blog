import JourneyBrowse from "@/components/JourneyBrowse";
import { getAllJourneys } from "@/lib/journeys-db";

export const revalidate = 60;

export const metadata = {
  title: "旅遊行程",
  description: "排好的自由行行程與走過的路線整理，支援關鍵字搜尋、篩選與地圖瀏覽。",
};

export default async function JourneyPage() {
  const journeys = await getAllJourneys();
  return <JourneyBrowse journeys={journeys} />;
}

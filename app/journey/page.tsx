import JourneyBrowse from "@/components/JourneyBrowse";
import { JOURNEYS } from "@/lib/journeys";

export const metadata = {
  title: "旅遊行程",
  description: "排好的自由行行程與走過的路線整理，支援關鍵字搜尋、篩選與地圖瀏覽。",
};

export default function JourneyPage() {
  return <JourneyBrowse journeys={JOURNEYS} />;
}

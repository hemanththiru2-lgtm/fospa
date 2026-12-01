import { getHomepageData } from "@/services/catalog";
import { HomeView } from "@/components/home/home-view";

export default function HomePage() {
  const data = getHomepageData();

  return (
    <HomeView
      categories={data.categories}
      collections={data.collections}
      newArrivals={data.newArrivals}
      bestSellers={data.bestSellers}
    />
  );
}

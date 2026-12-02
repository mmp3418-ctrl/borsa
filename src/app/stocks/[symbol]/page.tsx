import { StockDetailsPage } from "@/site/stock-details-page";

interface PageProps {
  params: Promise<{ symbol: string }>;
}

export default async function StockPage({ params }: PageProps) {
  const { symbol } = await params;
  return <StockDetailsPage symbol={decodeURIComponent(symbol)} />;
}

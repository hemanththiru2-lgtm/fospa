import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { fetchProductBySlug, fetchProducts, getRelatedProducts } from "@/services/catalog";
import { ProductDetailView } from "@/components/catalog/product-detail-view";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await fetchProductBySlug(slug);
  if (!product) {
    return { title: "Product Not Found" };
  }
  return {
    title: product.name,
    description: product.description,
  };
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await fetchProductBySlug(slug);

  if (!product) {
    notFound();
  }

  let related = getRelatedProducts(product, 4);
  try {
    const res = await fetchProducts({ genderGroup: product.genderGroup, pageSize: 5 });
    const filtered = res.items.filter((p) => p.id !== product.id).slice(0, 4);
    if (filtered.length > 0) {
      related = filtered;
    }
  } catch {
    // keep fallback related
  }

  return <ProductDetailView product={product} relatedProducts={related} />;
}

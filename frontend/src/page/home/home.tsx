// src/page/home/home.tsx
import CategoryCarousel from './component/categoryCarousel';
import ProductCarousel from './component/productCarousel';
import BrandsSection from './component/brandsSection';

export default function Home() {
  return (
    <>
      <CategoryCarousel />
      <ProductCarousel />
      <BrandsSection />
    </>
  );
}
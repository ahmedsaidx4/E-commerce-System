import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export default function ProductImageGallery({ images = [], productName, sku }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const availableImages = images.filter(Boolean);
  const currentIndex = availableImages.length ? selectedIndex % availableImages.length : 0;
  const selectedImage = availableImages[currentIndex];
  const move = (direction) => setSelectedIndex((current) => (current + direction + availableImages.length) % availableImages.length);

  return (
    <div className="product-gallery" aria-label="صور المنتج">
      <div className="product-gallery__stage">
        {selectedImage
          ? <img src={selectedImage} alt={`${productName}، صورة ${currentIndex + 1} من ${availableImages.length}`} />
          : <div className="product-detail__placeholder"><span>E-Shop</span><small>تفاصيل تستاهل</small></div>}
        {availableImages.length > 1 && <>
          <button type="button" className="gallery-arrow gallery-arrow--previous" aria-label="الصورة السابقة" onClick={() => move(-1)}><ChevronRight /></button>
          <button type="button" className="gallery-arrow gallery-arrow--next" aria-label="الصورة التالية" onClick={() => move(1)}><ChevronLeft /></button>
          <span className="gallery-counter" aria-live="polite">{currentIndex + 1} / {availableImages.length}</span>
        </>}
        <span className="visual-note">قطعة مختارة بعناية / {sku || "٠١"}</span>
      </div>
      {availableImages.length > 1 && <div className="product-gallery__thumbs" aria-label="اختيار صورة">
        {availableImages.map((image, index) => <button key={`${image}-${index}`} type="button" aria-label={`عرض الصورة ${index + 1}`} aria-pressed={currentIndex === index} onClick={() => setSelectedIndex(index)}>
          <img src={image} alt="" />
        </button>)}
      </div>}
    </div>
  );
}

import { useRef, useState } from "react";
import { upload } from "@imagekit/javascript";
import { api } from "../lib/api";

const MAX_IMAGES = 8;
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export default function ProductImageUploader({ images, onChange, disabled = false, onBusyChange = () => {} }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");

  const selectFiles = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length) return;
    setMessage("");
    if (images.length + files.length > MAX_IMAGES) {
      setMessage(`الحد الأقصى ${MAX_IMAGES} صور للمنتج.`);
      return;
    }
    const invalid = files.find((file) => !ALLOWED_TYPES.has(file.type) || file.size > MAX_BYTES);
    if (invalid) {
      setMessage("ارفع صور JPG أو PNG أو WEBP، وحجم كل صورة لا يتجاوز ٥MB.");
      return;
    }

    setBusy(true);
    onBusyChange(true);
    try {
      const uploaded = [];
      for (let index = 0; index < files.length; index += 1) {
        const file = files[index];
        const auth = (await api.get("/admins/images/upload-auth")).data;
        const safeName = file.name.normalize("NFKD").replace(/[^a-zA-Z0-9.-]/g, "_").slice(-90) || "product-image";
        const result = await upload({
          file,
          fileName: `${crypto.randomUUID()}-${safeName}`,
          folder: "/e-shop/products",
          useUniqueFileName: true,
          token: auth.token,
          expire: auth.expire,
          signature: auth.signature,
          publicKey: auth.publicKey,
          onProgress: (event) => setProgress(Math.round(((index + event.loaded / event.total) / files.length) * 100)),
        });
        if (!result.url) throw new Error("تم رفع الصورة لكن لم يصل رابطها من خدمة الصور.");
        uploaded.push(result.url);
        onChange([...images, ...uploaded]);
      }
      setMessage(`تم رفع ${uploaded.length} ${uploaded.length === 1 ? "صورة" : "صور"}.`);
    } catch (error) {
      setMessage(error.message || "فشل رفع الصور. جرّب مرة تانية.");
    } finally {
      setBusy(false);
      onBusyChange(false);
      setProgress(0);
    }
  };

  return (
    <div className="product-image-uploader">
      <span className="uploader-label">صور المنتج ({images.length}/{MAX_IMAGES})</span>
      <div className="uploader-actions">
        <input ref={inputRef} className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={selectFiles} disabled={disabled || busy || images.length >= MAX_IMAGES} />
        <button className="table-action" type="button" onClick={() => inputRef.current?.click()} disabled={disabled || busy || images.length >= MAX_IMAGES}>
          {busy ? `جاري الرفع ${progress}%` : "اختيار صور"}
        </button>
        <small>JPG · PNG · WEBP، حتى ٥MB للصورة</small>
      </div>
      {busy && <progress className="uploader-progress" value={progress} max="100" aria-label="تقدم رفع الصور" />}
      {message && <p className="uploader-message" role="status">{message}</p>}
      {images.length > 0 && <div className="uploaded-images">{images.map((url, index) => <figure key={`${url}-${index}`}>
        <img src={url} alt={`صورة المنتج ${index + 1}`} />
        <button className="table-action" type="button" onClick={() => onChange(images.filter((_, imageIndex) => imageIndex !== index))} disabled={disabled || busy} aria-label={`حذف صورة المنتج ${index + 1}`}>حذف</button>
      </figure>)}</div>}
    </div>
  );
}

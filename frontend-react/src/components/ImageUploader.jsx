import { useRef, useState } from 'react';
import { ImagePlus, Loader2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { uploadImage } from '../lib/api';

/**
 * Uploads images to the backend and reports back their URLs.
 * Used for product galleries (multiple) and profile photos (single).
 */
export default function ImageUploader({ images = [], onChange, max = 8, label = 'Images' }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);

  const pick = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    const room = max - images.length;
    if (room <= 0) {
      toast.error(`You can add at most ${max} images`);
      return;
    }
    setBusy(true);
    try {
      const uploaded = [];
      for (const file of files.slice(0, room)) {
        const { url } = await uploadImage(file);
        uploaded.push(url);
      }
      onChange([...images, ...uploaded]);
      toast.success(`${uploaded.length} image${uploaded.length > 1 ? 's' : ''} uploaded`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <span className="label">
        {label} <span className="font-normal text-ink-500">({images.length}/{max})</span>
      </span>
      <div className="flex flex-wrap gap-2">
        {images.map((url, i) => (
          <div key={url} className="relative h-20 w-20 overflow-hidden rounded-md border border-ink-200 bg-white">
            <img src={url} alt="" className="h-full w-full object-contain p-1" />
            {i === 0 && (
              <span className="absolute inset-x-0 bottom-0 bg-ink-900/75 py-0.5 text-center text-2xs text-white">
                Main
              </span>
            )}
            <button
              type="button"
              onClick={() => onChange(images.filter((u) => u !== url))}
              className="absolute right-0.5 top-0.5 rounded-full bg-ink-900/70 p-0.5 text-white hover:bg-danger-600"
              aria-label="Remove image"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ))}

        {images.length < max && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="grid h-20 w-20 place-items-center rounded-md border border-dashed border-ink-300 text-ink-500 hover:border-ink-400 hover:bg-ink-50"
          >
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple={max > 1}
        hidden
        onChange={pick}
      />
      <p className="hint">JPG, PNG, WEBP or AVIF, up to 5 MB each. The first image is the main photo.</p>
    </div>
  );
}

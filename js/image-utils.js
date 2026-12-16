export const MAX_IMAGE_BYTES = 1 * 1024 * 1024; // 1 MB

/**
 * Validates that an uploaded file is an image <= 1 MB, then resizes & compresses
 * it to a lightweight JPEG Base64 data URL safe for Firestore / Realtime DB.
 */
export function processImageUpload(file, { maxWidth = 720, quality = 0.72 } = {}) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No file selected'));
      return;
    }

    if (!file.type.startsWith('image/')) {
      reject(new Error('Please upload a PNG, JPG, or WebP image'));
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      reject(new Error('Image must be 1 MB or smaller'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const compressedBase64 = canvas.toDataURL('image/jpeg', quality);
        resolve(compressedBase64);
      };
      img.src = reader.result;
    };

    reader.readAsDataURL(file);
  });
}   
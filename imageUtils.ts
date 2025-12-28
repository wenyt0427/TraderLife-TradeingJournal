/**
 * 圖片處理工具類
 * 專門用於交易截圖的預壓縮處理
 */

export const compressImage = async (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        
        // 智能縮放：限制最大維度為 2000px，保留交易圖表細節
        const maxDim = 2000;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height *= maxDim / width;
            width = maxDim;
          } else {
            width *= maxDim / height;
            height = maxDim;
          }
        }
        
        canvas.width = width;
        canvas.height = height;
        
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context not available'));
          return;
        }

        // 使用高品質繪製設定
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);
        
        /**
         * 轉換為 WebP 格式 (0.85 品質)
         * WebP 在相同畫質下比 PNG/JPG 小 30-60%
         * 如果瀏覽器不支援 WebP，會自動回退到 image/jpeg
         */
        const dataUrl = canvas.toDataURL('image/webp', 0.85);
        resolve(dataUrl);
      };
      
      img.onerror = () => reject(new Error('Image failed to load'));
    };
    
    reader.onerror = () => reject(new Error('FileReader failed'));
  });
};

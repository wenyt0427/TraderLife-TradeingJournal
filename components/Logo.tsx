
import React from 'react';

interface LogoProps {
  className?: string;
  size?: number;
  color?: string; 
  isWhite?: boolean; // 新增：是否強制顯示為白色
}

/**
 * TraderLife Logo Component
 * 支援透過 isWhite 屬性將黑色 Logo 轉化為白色（使用 CSS Filter）
 */
const TraderLifeLogo: React.FC<LogoProps> = ({ className, size = 24, isWhite = false }) => {
  // --- 使用者自定義區域 ---
  const logoSource = "https://raw.githubusercontent.com/wenyt0427/wennnn/main/Gemini_Generated_Image_dl62h6dl62h6dl62%20(1)%20(1)%20(2).png"; 
  // ----------------------

  return (
    <div 
      className={`flex items-center justify-center overflow-hidden ${className}`}
      style={{ width: size, height: size }}
    >
      <img 
        src={logoSource} 
        alt="TraderLife Logo"
        className="w-full h-full object-contain"
        crossOrigin="anonymous"
        loading="eager"
        style={{ 
          // 如果是白色模式，使用濾鏡：先變全黑(brightness 0)再反轉(invert 1)即得純白
          filter: isWhite ? 'brightness(0) invert(1)' : 'none' 
        }}
        onError={(e) => {
          console.error("Logo failed to load from:", logoSource);
          const target = e.target as HTMLImageElement;
          target.style.display = 'none';
          const parent = target.parentElement;
          if (parent) {
            parent.innerHTML = `<div class="font-black ${isWhite ? 'text-white' : 'text-blue-600'} flex items-center justify-center" style="font-size: ${size * 0.4}px; width: ${size}px; height: ${size}px; border: 2px solid currentColor; border-radius: 25%;">TL</div>`;
          }
        }}
      />
    </div>
  );
};

export default TraderLifeLogo;

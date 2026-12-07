'use client';

import React, { useEffect, useRef, useState } from 'react';

interface ResponsiveCertificateScalerProps {
  children: React.ReactNode;
  designWidth?: number;
  maxWidth?: number;
}

/**
 * Scales the A4 landscape certificate cleanly to fit narrow mobile viewports
 * without horizontal scrolling, while keeping the child DOM element's native
 * layout intact for high-resolution html2canvas PDF capture.
 */
export const ResponsiveCertificateScaler: React.FC<ResponsiveCertificateScalerProps> = ({
  children,
  designWidth = 900,
  maxWidth = 1050,
}) => {
  const outerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState<number>(designWidth);

  useEffect(() => {
    const el = outerRef.current;
    if (!el) return;

    const update = () => {
      const next = el.clientWidth;
      if (next > 0) setContainerWidth(next);
    };

    update();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }

    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const shouldScale = containerWidth > 0 && containerWidth < designWidth;
  const scale = shouldScale ? containerWidth / designWidth : 1;
  const targetWidth = shouldScale ? designWidth : Math.min(containerWidth || maxWidth, maxWidth);
  const targetHeight = Math.round((targetWidth / 1.414) * scale);

  return (
    <div ref={outerRef} className="w-full overflow-hidden">
      <div
        className="mx-auto print-certificate-only"
        style={{
          width: shouldScale ? `${containerWidth}px` : `${targetWidth}px`,
          height: shouldScale ? `${targetHeight}px` : 'auto',
          position: 'relative',
        }}
      >
        <div
          style={
            shouldScale
              ? {
                  width: `${designWidth}px`,
                  transform: `scale(${scale})`,
                  transformOrigin: 'top left',
                }
              : {
                  width: '100%',
                }
          }
        >
          {children}
        </div>
      </div>
    </div>
  );
};

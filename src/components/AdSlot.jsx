import React, { useEffect, useState } from "react";

/**
 * AdSlot Component
 * Enforces fixed dimensions to eliminate Cumulative Layout Shift (CLS).
 * Swaps to mobile-friendly sizes on small viewports.
 */
export default function AdSlot({ size, slotId }) {
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Compute layout dimensions based on size and screen width
  let width = "300px";
  let height = "250px";
  let label = "Medium Rectangle";

  if (size === "leaderboard") {
    if (isMobile) {
      // Mobile leaderboard banner
      width = "320px";
      height = "50px";
      label = "Mobile Leaderboard";
    } else {
      // Desktop leaderboard
      width = "728px";
      height = "90px";
      label = "Leaderboard";
    }
  } else if (size === "large-rectangle") {
    width = "336px";
    height = "280px";
    label = "Large Rectangle";
  }

  useEffect(() => {
    if (slotId && window.adsbygoogle) {
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch (e) {
        console.error("AdSense script load error:", e);
      }
    }
  }, [slotId, isMobile]);

  // Dev placeholder (when slotId is not configured)
  if (!slotId) {
    return (
      <div 
        style={{ width, height }}
        className="mx-auto my-6 flex flex-col items-center justify-center bg-gray-100 border border-dashed border-gray-300 rounded text-gray-400 select-none overflow-hidden transition-all duration-200"
      >
        <span className="text-[9px] tracking-wider text-gray-400 uppercase font-bold mb-0.5">Sponsor Ad</span>
        <span className="text-[11px] font-semibold">{label} ({width} &times; {height})</span>
      </div>
    );
  }

  // Production AdSense tag
  return (
    <div 
      style={{ width, height }} 
      className="mx-auto my-6 flex items-center justify-center overflow-hidden"
    >
      <ins
        className="adsbygoogle"
        style={{ display: "inline-block", width, height }}
        data-ad-client="ca-pub-YOUR_ADSENSE_PUBLISHER_ID_HERE"
        data-ad-slot={slotId}
      ></ins>
    </div>
  );
}

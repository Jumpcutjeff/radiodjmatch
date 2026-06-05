import React, { useEffect, useState } from "react";

// --- Custom Ad Inventory ---
const horizontalAds = [
  {
    imageUrl: "https://www.radiodjmatch.com/ads/shop2_horz.jpg",
    linkUrl: "https://studio.radiodjdude.com/shop",
    altText: "Save time and boost creativity with cool radio tools!",
  },
  {
    imageUrl: "https://www.radiodjmatch.com/ads/xxx80s_horiz.jpg",
    linkUrl: "https://xxx80s.com",
    altText: "Totally rad 80s music on XXX80s.com!",
  },
];

const squareAds = [
  {
    imageUrl: "https://www.radiodjmatch.com/ads/shop1_sqr.jpg",
    linkUrl: "https://studio.radiodjdude.com/shop",
    altText: "Save time and boost creativity with cool radio tools!",
  },
  {
    imageUrl: "https://www.radiodjmatch.com/ads/xxx80s_sqr.jpg",
    linkUrl: "https://xxx80s.com",
    altText: "Totally rad 80s music on XXX80s.com!",
  },
];

/**
 * AdSlot Component
 * Enforces fixed dimensions to eliminate Cumulative Layout Shift (CLS).
 * Swaps to mobile-friendly sizes on small viewports.
 * Displays rotating house ads if no slotId is provided.
 */
export default function AdSlot({ size, slotId }) {
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  
  // Stagger the starting ad index based on the slot size.
  // This avoids React Strict Mode double-render issues with global counters.
  const [currentAdIndex, setCurrentAdIndex] = useState(() => {
    if (size === "leaderboard") return 0;
    if (size === "medium-rectangle") return 1;
    if (size === "large-rectangle") return 2;
    return Math.floor(Math.random() * 2);
  });

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Ad Rotation logic (every 10 seconds)
  useEffect(() => {
    if (slotId) return; // Don't rotate if we're using real AdSense ads
    
    const interval = setInterval(() => {
      setCurrentAdIndex((prevIndex) => prevIndex + 1);
    }, 10000); // 10 seconds
    
    return () => clearInterval(interval);
  }, [slotId]);

  // Compute layout dimensions based on size and screen width
  let width = "300px";
  let height = "250px";
  let isHorizontal = false;

  if (size === "leaderboard") {
    isHorizontal = true;
    if (isMobile) {
      // Mobile leaderboard banner
      width = "320px";
      height = "50px";
    } else {
      // Desktop leaderboard
      width = "728px";
      height = "90px";
    }
  } else if (size === "large-rectangle") {
    width = "336px";
    height = "280px";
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

  // Custom House Ads (when slotId is not configured)
  if (!slotId) {
    const adsArray = isHorizontal ? horizontalAds : squareAds;
    // Use modulo to safely wrap around the index
    const activeAd = adsArray[currentAdIndex % adsArray.length];

    return (
      <div 
        style={{ width, height }}
        className="mx-auto my-6 flex items-center justify-center overflow-hidden bg-gray-50 rounded"
      >
        <a 
          href={activeAd.linkUrl} 
          target="_blank" 
          rel="noopener noreferrer"
          className="block w-full h-full"
        >
          <img 
            src={activeAd.imageUrl} 
            alt={activeAd.altText} 
            className="w-full h-full object-cover transition-opacity duration-500" 
          />
        </a>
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

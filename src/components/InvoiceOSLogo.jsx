import React from "react";

export default function InvoiceOSLogo({ className = "w-7 h-7" }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="InvoiceOS Emblem"
    >
      <defs>
        <linearGradient id="invoiceos-emblem-grad" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8B5CF6" />
          <stop offset="55%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>
      </defs>

      {/* Rounded emblem frame */}
      <rect x="2" y="2" width="36" height="36" rx="10" fill="url(#invoiceos-emblem-grad)" />

      {/* Stylized invoice document silhouette with folded corner */}
      <path
        d="M12.5 9.5C11.3954 9.5 10.5 10.3954 10.5 11.5V28.5C10.5 29.6046 11.3954 30.5 12.5 30.5H25.5C26.6046 30.5 27.5 29.6046 27.5 28.5V15.5L21.5 9.5H12.5Z"
        fill="white"
        fillOpacity="0.96"
      />
      <path
        d="M21.5 9.5V13.5C21.5 14.6046 22.3954 15.5 23.5 15.5H27.5L21.5 9.5Z"
        fill="#DDD6FE"
      />

      {/* Ledger lines inside invoice */}
      <rect x="14" y="18.2" width="9.5" height="2" rx="1" fill="#7C3AED" />
      <rect x="14" y="22.2" width="6.5" height="2" rx="1" fill="#A78BFA" />
      <rect x="14" y="26.2" width="4.5" height="2" rx="1" fill="#C4B5FD" />

      {/* Verified AI Spark / Check badge at bottom-right */}
      <circle cx="26.8" cy="26.8" r="6.2" fill="#0F172A" stroke="white" strokeWidth="1.6" />
      <path
        d="M24.3 26.8L26.0 28.5L29.4 25.0"
        stroke="#34D399"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

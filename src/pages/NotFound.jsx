import React from "react";
import { Link } from "react-router-dom";
import { Radio, AlertOctagon, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-8">
      <div className="bg-red-50 border border-red-200 text-red-650 h-16 w-16 rounded-2xl flex items-center justify-center mb-6 shadow-xs animate-bounce">
        <AlertOctagon size={32} />
      </div>
      <h1 className="text-4xl font-extrabold text-primary-navy font-display mb-2">404 - Static Lost</h1>
      <p className="text-gray-500 text-sm max-w-md mb-8">
        We couldn't tune into the page you're looking for. It might have been moved, deleted, or doesn't exist.
      </p>
      <Link
        to="/"
        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-primary-navy hover:bg-slate-800 text-white rounded-xl text-sm font-semibold shadow transition-colors cursor-pointer"
      >
        <ArrowLeft size={16} />
        Return to Homepage
      </Link>
    </div>
  );
}

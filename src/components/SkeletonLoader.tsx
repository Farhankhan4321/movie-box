import React from 'react';

export const VideoGridSkeleton: React.FC = () => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="rounded-2xl bg-white/5 border border-white/10 overflow-hidden animate-pulse">
          <div className="aspect-video bg-white/10 w-full" />
          <div className="p-4 space-y-3">
            <div className="flex space-x-3">
              <div className="w-10 h-10 rounded-full bg-white/10 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-white/10 rounded w-3/4" />
                <div className="h-3 bg-white/10 rounded w-1/2" />
              </div>
            </div>
            <div className="h-3 bg-white/10 rounded w-1/3 pt-1" />
          </div>
        </div>
      ))}
    </div>
  );
};

export const ShortsSkeleton: React.FC = () => {
  return (
    <div className="w-full max-w-md mx-auto aspect-[9/16] rounded-3xl bg-slate-900 border border-white/10 relative overflow-hidden animate-pulse flex flex-col justify-end p-6 space-y-4">
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
      <div className="space-y-2 relative z-10 w-2/3">
        <div className="h-5 bg-white/10 rounded w-3/4" />
        <div className="h-4 bg-white/10 rounded w-1/2" />
        <div className="h-3 bg-white/10 rounded w-full" />
      </div>
      <div className="absolute right-4 bottom-24 flex flex-col space-y-6 items-center">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="w-12 h-12 rounded-full bg-white/10" />
        ))}
      </div>
    </div>
  );
};

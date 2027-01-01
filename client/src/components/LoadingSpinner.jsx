import { Coffee } from 'lucide-react';

export function LoadingSpinner({ label = 'Brewing something special...', fullScreen = false, light = false }) {
  const content = (
    <div className="flex flex-col items-center justify-center gap-3 py-8">
      <div className="relative flex items-center justify-center">
        <div
          className={`w-14 h-14 rounded-full border-2 border-t-transparent animate-spin ${
            light ? 'border-gold-300/70' : 'border-caramel-500'
          }`}
        />
        <Coffee
          className={`w-6 h-6 absolute ${light ? 'text-cream-100' : 'text-espresso-800'}`}
          strokeWidth={1.8}
        />
      </div>
      {label && (
        <p className={`text-sm font-medium tracking-wide ${light ? 'text-cream-200' : 'text-espresso-700'}`}>
          {label}
        </p>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cream-100 bg-cafe-grain px-4">
        {content}
      </div>
    );
  }
  return content;
}

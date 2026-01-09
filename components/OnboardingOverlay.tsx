import React, { useState } from 'react';
import { BookOpen, TrendingUp, AlertTriangle, ShieldCheck, ArrowRight } from 'lucide-react';

interface OnboardingOverlayProps {
  onComplete: () => void;
}

const slides = [
    {
        icon: BookOpen,
        color: "text-blue-500",
        title: "Learn to Invest",
        desc: "Master stocks and ETFs without risking a single cent of real money."
    },
    {
        icon: TrendingUp,
        color: "text-green-500",
        title: "Real Market Data",
        desc: "Trade with real historical prices from major German exchanges like Xetra."
    },
    {
        icon: ShieldCheck,
        color: "text-indigo-500",
        title: "Safe Environment",
        desc: "A fully simulated bank depot. Make mistakes here so you don't make them in real life."
    },
    {
        icon: AlertTriangle,
        color: "text-orange-500",
        title: "Survive Crises",
        desc: "Travel back to 2008 or 2020. Can your portfolio survive the crash?"
    },
    {
        icon: ArrowRight,
        color: "text-purple-500",
        title: "Your Journey Starts",
        desc: "Create an account to save your progress and become a confident investor."
    }
];

const OnboardingOverlay: React.FC<OnboardingOverlayProps> = ({ onComplete }) => {
  const [step, setStep] = useState(0);

  const handleNext = () => {
      if (step < slides.length - 1) {
          setStep(step + 1);
      } else {
          onComplete();
      }
  };

  const SlideIcon = slides[step].icon;

  return (
    <div className="fixed inset-0 z-[100] bg-white flex flex-col items-center justify-center p-6 animate-in fade-in duration-500">
        <div className="max-w-md w-full text-center space-y-8">
            
            {/* Progress Dots */}
            <div className="flex justify-center gap-2 mb-8">
                {slides.map((_, i) => (
                    <div key={i} className={`h-2 rounded-full transition-all duration-300 ${i === step ? 'w-8 bg-gray-900' : 'w-2 bg-gray-200'}`} />
                ))}
            </div>

            {/* Icon */}
            <div className={`mx-auto w-32 h-32 rounded-3xl bg-gray-50 flex items-center justify-center mb-6 animate-in zoom-in duration-500 key-${step}`}>
                <SlideIcon size={64} className={slides[step].color} />
            </div>

            {/* Content */}
            <div className="space-y-4 animate-in slide-in-from-bottom-4 duration-500 key-content-${step}">
                <h1 className="text-3xl font-black text-gray-900 tracking-tight">{slides[step].title}</h1>
                <p className="text-lg text-gray-500 font-medium leading-relaxed">{slides[step].desc}</p>
            </div>

            {/* Action */}
            <div className="pt-8">
                <button 
                    onClick={handleNext}
                    className="w-full py-4 bg-gray-900 text-white font-bold rounded-xl text-lg shadow-xl hover:scale-[1.02] active:scale-95 transition-all"
                >
                    {step === slides.length - 1 ? "Start Investing" : "Next"}
                </button>
                {step < slides.length - 1 && (
                    <button onClick={onComplete} className="mt-4 text-gray-400 text-sm font-bold hover:text-gray-600">
                        Skip Intro
                    </button>
                )}
            </div>
        </div>
    </div>
  );
};

export default OnboardingOverlay;

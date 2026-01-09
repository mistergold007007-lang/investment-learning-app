import React from 'react';
import { Check, Lock, Star, Flag } from 'lucide-react';
import { CHAPTERS } from '../constants';
import { UserProgress, Lesson } from '../types';

interface LearnViewProps {
  progress: UserProgress;
  onStartLesson: (lesson: Lesson) => void;
}

const LearnView: React.FC<LearnViewProps> = ({ progress, onStartLesson }) => {
  return (
    <div className="flex flex-col items-center py-8 pb-32 px-4 animate-in fade-in duration-500">
      
      {/* Daily Goal / Header */}
      <div className="w-full max-w-md mb-8 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex justify-between items-center mb-2">
             <h2 className="font-black text-xl">Daily Goal</h2>
             <span className="bg-white/20 px-2 py-1 rounded text-xs font-bold">
                 {progress.lessonsCompletedToday}/2 Lessons
             </span>
          </div>
          <div className="w-full bg-black/20 rounded-full h-2 mb-2">
              <div 
                  className="bg-white h-2 rounded-full transition-all duration-500" 
                  style={{ width: `${Math.min(100, (progress.lessonsCompletedToday / 2) * 100)}%` }}
              ></div>
          </div>
          <p className="text-xs font-medium text-white/80">Keep your {progress.streakDays} day streak alive!</p>
      </div>

      {CHAPTERS.map((chapter, cIndex) => {
        // Strict Chapter Locking Logic
        let isChapterLocked = false;
        if (cIndex > 0) {
            const prevChapter = CHAPTERS[cIndex - 1];
            // Check if ALL lessons in previous chapter are completed
            const allPrevLessonsDone = prevChapter.lessons.every(l => progress.completedLessons.includes(l.lessonId));
            if (!allPrevLessonsDone) {
                isChapterLocked = true;
            }
        }

        return (
            <div key={chapter.chapterId} className={`w-full max-w-md mb-8 transition-opacity duration-300 ${isChapterLocked ? 'opacity-50 grayscale' : 'opacity-100'}`}>
            
            {/* Chapter Header */}
            <div className="mb-6 px-4 flex justify-between items-start">
                <div>
                    <h2 className="text-xl font-black text-gray-800 tracking-tight">{chapter.title}</h2>
                    <p className="text-sm text-gray-500 font-medium">{chapter.description}</p>
                </div>
                {isChapterLocked && <Lock className="text-gray-400 mt-1" size={20} />}
            </div>

            <div className="flex flex-col items-center gap-6">
                {chapter.lessons.map((lesson, lIndex) => {
                const isCompleted = progress.completedLessons.includes(lesson.lessonId);
                
                // Lesson Locking Logic (Strict Linear)
                let isLocked = true;
                
                if (isChapterLocked) {
                    isLocked = true;
                } else if (isCompleted) {
                    isLocked = false;
                } else if (lIndex === 0) {
                    // First lesson of unlocked chapter is always open
                    isLocked = false;
                } else {
                    // Subsequent lessons require previous lesson to be done
                    const prevLessonId = chapter.lessons[lIndex - 1].lessonId;
                    if (progress.completedLessons.includes(prevLessonId)) {
                        isLocked = false;
                    }
                }

                // Visual styling
                const baseColor = isCompleted ? 'bg-green-500' : isLocked ? 'bg-gray-200' : 'bg-green-500';
                const shadowColor = isCompleted ? 'border-green-700' : isLocked ? 'border-gray-300' : 'border-green-700';
                const offsetClass = lIndex % 2 === 0 ? '-translate-x-0' : 'translate-x-0'; 
                
                return (
                    <div key={lesson.lessonId} className={`relative flex flex-col items-center ${offsetClass}`}>
                    {/* Connector Line */}
                    {lIndex < chapter.lessons.length - 1 && (
                        <div className="absolute top-12 h-10 w-2 bg-gray-200 -z-10 rounded-full" />
                    )}
                    
                    <button
                        disabled={isLocked && !isCompleted}
                        onClick={() => onStartLesson(lesson)}
                        className={`
                            w-20 h-20 rounded-full flex items-center justify-center relative
                            border-b-4 active:border-b-0 active:translate-y-1 transition-all duration-150
                            ${baseColor} ${shadowColor}
                        `}
                    >
                        {isCompleted ? (
                            <Check size={32} className="text-white stroke-[4]" />
                        ) : isLocked ? (
                            <Lock size={24} className="text-gray-400" />
                        ) : (
                            <Star size={32} className="text-white fill-white" />
                        )}
                        
                        {/* Feature Badge */}
                        {lesson.unlocksFeature && !isCompleted && !isLocked && (
                            <div className="absolute -top-2 -right-2 bg-yellow-400 text-yellow-900 p-1.5 rounded-full shadow-sm animate-bounce">
                                <Flag size={12} fill="currentColor" />
                            </div>
                        )}
                    </button>
                    
                    <div className="mt-2 text-center">
                        <span className={`text-sm font-bold ${isLocked ? 'text-gray-400' : 'text-gray-700'}`}>
                            {lesson.title}
                        </span>
                    </div>
                    </div>
                );
                })}
            </div>
            </div>
        );
      })}
    </div>
  );
};

export default LearnView;

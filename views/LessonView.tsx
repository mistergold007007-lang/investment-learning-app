import React, { useState, useEffect } from 'react';
import { X, CheckCircle, XCircle, Heart } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Lesson, Question, QuestionType } from '../types';

interface LessonViewProps {
  lesson: Lesson;
  currentHearts: number;
  onComplete: (score: number) => void;
  onWrongAnswer: () => void;
  onClose: () => void;
}

const LessonView: React.FC<LessonViewProps> = ({ lesson, currentHearts, onComplete, onWrongAnswer, onClose }) => {
  // Initialize queue with lesson questions
  const [questionQueue, setQuestionQueue] = useState<Question[]>([]);
  const [activeQIndex, setActiveQIndex] = useState(0); 
  
  // State for current interaction (Generalized for multiple types)
  const [selectedOption, setSelectedOption] = useState<string | null>(null); // MC, CHART, TF, DECISION
  const [selectedMulti, setSelectedMulti] = useState<string[]>([]); // MULTI_SELECT
  const [clozeState, setClozeState] = useState<{[key: number]: string}>({}); // CLOZE: { index: optionId }
  
  // Matching State
  const [matchLeft, setMatchLeft] = useState<string | null>(null);
  const [matchRight, setMatchRight] = useState<string | null>(null);
  const [solvedPairs, setSolvedPairs] = useState<string[]>([]); // IDs of solved items (left and right)
  const [shuffledPairs, setShuffledPairs] = useState<{id: string, text: string, type: 'left'|'right', pairId: string}[]>([]);

  const [isChecked, setIsChecked] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [feedback, setFeedback] = useState('');

  // Init Queue
  useEffect(() => {
    setQuestionQueue([...lesson.questions]);
  }, [lesson]);

  // Init Matching Pairs Shuffle when question changes to MATCHING
  const currentQ = questionQueue[activeQIndex];
  
  useEffect(() => {
      if (currentQ?.type === QuestionType.MATCHING && currentQ.pairs) {
          const items = currentQ.pairs.flatMap((p, idx) => [
              { id: `l_${idx}`, text: p.left, type: 'left' as const, pairId: `p_${idx}` },
              { id: `r_${idx}`, text: p.right, type: 'right' as const, pairId: `p_${idx}` }
          ]);
          // Shuffle
          setShuffledPairs(items.sort(() => Math.random() - 0.5));
          setSolvedPairs([]);
          setMatchLeft(null);
          setMatchRight(null);
      }
      // Reset other states
      setSelectedOption(null);
      setSelectedMulti([]);
      setClozeState({});
      setIsChecked(false);
      setIsCorrect(false);
      setFeedback('');
  }, [currentQ]);

  if (questionQueue.length === 0 || !currentQ) return null;

  // Calculate visual progress
  const progressPercent = Math.min(100, ((activeQIndex) / lesson.questions.length) * 100);

  // --- Logic Handlers ---

  const handleMatchClick = (item: {id: string, type: 'left'|'right', pairId: string}) => {
      if (solvedPairs.includes(item.id) || isChecked) return; // Prevent clicks if already failed/solved
      
      if (item.type === 'left') {
          if (matchLeft === item.id) setMatchLeft(null); // toggle off
          else {
              setMatchLeft(item.id);
              if (matchRight) checkMatch(item.id, matchRight);
          }
      } else {
          if (matchRight === item.id) setMatchRight(null); // toggle off
          else {
              setMatchRight(item.id);
              if (matchLeft) checkMatch(matchLeft, item.id);
          }
      }
  };

  const checkMatch = (leftId: string, rightId: string) => {
      const leftItem = shuffledPairs.find(i => i.id === leftId);
      const rightItem = shuffledPairs.find(i => i.id === rightId);
      
      if (leftItem && rightItem && leftItem.pairId === rightItem.pairId) {
          // Success match
          const newSolved = [...solvedPairs, leftId, rightId];
          setSolvedPairs(newSolved);
          setMatchLeft(null);
          setMatchRight(null);
          
          // Check if all solved
          if (newSolved.length >= shuffledPairs.length) {
              setIsCorrect(true);
              setIsChecked(true); // Auto-complete matching when done
          }
      } else {
          // Fail match - STRICT MODE: Any mismatch fails the lesson
          onWrongAnswer();
          setMatchLeft(null);
          setMatchRight(null);
          
          setIsCorrect(false);
          setIsChecked(true);
          setFeedback("Incorrect match. Lesson failed.");
      }
  };

  const handleClozeClick = (optionId: string, optionText: string) => {
      // Find first empty slot
      const textParts = currentQ.text.split(/(\{\{.*?\}\})/g);
      let slotIndex = 0;
      let firstEmptyIndex = -1;
      
      textParts.forEach((part, idx) => {
          if (part.startsWith('{{')) {
             if (!clozeState[slotIndex]) {
                 if (firstEmptyIndex === -1) firstEmptyIndex = slotIndex;
             }
             slotIndex++;
          }
      });

      if (firstEmptyIndex !== -1) {
          setClozeState(prev => ({ ...prev, [firstEmptyIndex]: optionText }));
      }
  };

  const handleClozeRemove = (index: number) => {
      const newState = { ...clozeState };
      delete newState[index];
      setClozeState(newState);
  };

  const handleCheck = () => {
    let correct = false;

    if (currentQ.type === QuestionType.MULTI_SELECT) {
        const correctIds = currentQ.options?.filter(o => o.isCorrect).map(o => o.id) || [];
        const allSelectedCorrect = selectedMulti.every(id => correctIds.includes(id));
        const allCorrectSelected = correctIds.every(id => selectedMulti.includes(id));
        correct = allSelectedCorrect && allCorrectSelected && selectedMulti.length > 0;
    } 
    else if (currentQ.type === QuestionType.CLOZE) {
        // Parse correct answers from text
        const correctAnswers: string[] = [];
        const parts = currentQ.text.split(/(\{\{.*?\}\})/g);
        parts.forEach(p => {
            if (p.startsWith('{{')) {
                correctAnswers.push(p.replace(/\{\{|\}\}/g, ''));
            }
        });
        
        // Verify user inputs match correct answers order
        let allCorrect = true;
        correctAnswers.forEach((ans, idx) => {
            if (clozeState[idx] !== ans) allCorrect = false;
        });
        correct = allCorrect && Object.keys(clozeState).length === correctAnswers.length;
    }
    else if (currentQ.type === QuestionType.MATCHING) {
        // Matching is checked interactively, but just in case
        correct = solvedPairs.length === shuffledPairs.length;
    }
    else {
        // Standard single choice (MC, CHART, DECISION, TRUE_FALSE)
        const option = currentQ.options?.find(o => o.id === selectedOption);
        correct = option?.isCorrect || false;
        setFeedback(option?.feedback || '');
    }
    
    setIsCorrect(correct);
    setIsChecked(true);
    
    if (!correct) {
        onWrongAnswer();
        setFeedback(currentQ.options?.find(o => o.isCorrect)?.feedback || "Incorrect answer.");
    }
  };

  const handleNext = () => {
    if (!isCorrect) {
        // STRICT FAILURE FLOW: Any incorrect answer redirects to menu
        onClose();
        return;
    }
    
    const nextIndex = activeQIndex + 1;
    if (nextIndex < questionQueue.length) {
        setActiveQIndex(nextIndex);
    } else {
        // All Correct
        onComplete(lesson.xpReward);
    }
  };

  // --- Render Helpers ---

  const renderContent = () => {
      switch (currentQ.type) {
          case QuestionType.MATCHING:
              return (
                  <div className="grid grid-cols-2 gap-4 mt-8">
                      {shuffledPairs.map(item => {
                          const isSolved = solvedPairs.includes(item.id);
                          const isSelected = matchLeft === item.id || matchRight === item.id;
                          if (isSolved) return <div key={item.id} className="h-24" />; // Placeholder to keep layout

                          return (
                              <button
                                key={item.id}
                                disabled={isChecked} 
                                onClick={() => handleMatchClick(item)}
                                className={`
                                    h-24 p-2 rounded-xl border-2 font-bold text-sm flex items-center justify-center transition-all
                                    ${isSelected ? 'bg-indigo-100 border-indigo-500 text-indigo-800' : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'}
                                    ${isChecked && !isSolved ? 'opacity-50 cursor-not-allowed' : ''}
                                `}
                              >
                                  {item.text}
                              </button>
                          )
                      })}
                  </div>
              );

          case QuestionType.CLOZE:
              const parts = currentQ.text.split(/(\{\{.*?\}\})/g);
              let inputIdx = 0;
              return (
                  <div className="mt-8">
                      <div className="bg-gray-50 p-6 rounded-2xl text-lg font-bold leading-loose text-gray-800 mb-8">
                          {parts.map((part, i) => {
                              if (part.startsWith('{{')) {
                                  const idx = inputIdx++;
                                  const val = clozeState[idx];
                                  return (
                                      <button 
                                        key={i} 
                                        disabled={isChecked}
                                        onClick={() => handleClozeRemove(idx)}
                                        className={`
                                            inline-block min-w-[80px] px-3 mx-1 border-b-2 text-center transition-colors
                                            ${val ? 'text-indigo-600 border-indigo-600 bg-indigo-50 rounded-t' : 'border-gray-300 bg-white text-transparent'}
                                        `}
                                      >
                                          {val || '___'}
                                      </button>
                                  );
                              }
                              return <span key={i}>{part}</span>;
                          })}
                      </div>
                      
                      {/* Word Bank */}
                      <div className="flex flex-wrap gap-3 justify-center">
                          {currentQ.options?.map(opt => {
                              const isUsed = Object.values(clozeState).includes(opt.text);
                              return (
                                <button
                                    key={opt.id}
                                    disabled={isUsed || isChecked}
                                    onClick={() => handleClozeClick(opt.id, opt.text)}
                                    className={`
                                        px-4 py-3 rounded-xl border-2 font-bold shadow-sm transition-all
                                        ${isUsed ? 'opacity-0 pointer-events-none' : 'bg-white border-gray-200 text-gray-700 hover:scale-105'}
                                    `}
                                >
                                    {opt.text}
                                </button>
                              )
                          })}
                      </div>
                  </div>
              );

          case QuestionType.CHART:
              return (
                  <div className="space-y-6">
                      <div className="h-64 w-full bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
                          <ResponsiveContainer width="100%" height="100%">
                              <AreaChart data={currentQ.chartData || []}>
                                  <defs>
                                      <linearGradient id="colorVal" x1="0" y1="0" x2="0" y2="1">
                                          <stop offset="5%" stopColor="#8884d8" stopOpacity={0.3}/>
                                          <stop offset="95%" stopColor="#8884d8" stopOpacity={0}/>
                                      </linearGradient>
                                  </defs>
                                  <XAxis dataKey="label" hide />
                                  <YAxis hide domain={['auto', 'auto']} />
                                  <Tooltip />
                                  <Area type="monotone" dataKey="value" stroke="#8884d8" fillOpacity={1} fill="url(#colorVal)" strokeWidth={3} />
                              </AreaChart>
                          </ResponsiveContainer>
                      </div>
                      {renderOptions()}
                  </div>
              );

          default:
              return renderOptions();
      }
  };

  const renderOptions = () => (
    <div className="space-y-3 mt-4">
        {currentQ.options?.map((option) => {
            const isMulti = currentQ.type === QuestionType.MULTI_SELECT;
            const isSel = isMulti ? selectedMulti.includes(option.id) : selectedOption === option.id;
            
            return (
                <button
                    key={option.id}
                    disabled={isChecked}
                    onClick={() => {
                        if (isMulti) {
                            setSelectedMulti(prev => prev.includes(option.id) ? prev.filter(id => id !== option.id) : [...prev, option.id]);
                        } else {
                            setSelectedOption(option.id);
                        }
                    }}
                    className={`
                        w-full p-4 rounded-xl border-2 text-left font-bold transition-all flex justify-between items-center
                        ${isChecked && option.isCorrect 
                            ? 'bg-green-100 border-green-500 text-green-800' 
                            : ''
                        }
                        ${isChecked && isSel && !option.isCorrect 
                            ? 'bg-red-100 border-red-500 text-red-800' 
                            : ''
                        }
                        ${!isChecked && isSel 
                            ? 'bg-blue-50 border-blue-400 text-blue-800' 
                            : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                        }
                    `}
                >
                    <span>{option.text}</span>
                    {isChecked && option.isCorrect && <CheckCircle className="text-green-600" size={20} />}
                    {isChecked && isSel && !option.isCorrect && <XCircle className="text-red-500" size={20} />}
                </button>
            )
        })}
    </div>
  );

  return (
    <div className="fixed inset-0 z-[60] bg-white flex flex-col animate-in slide-in-from-bottom duration-300">
      
      {/* Header */}
      <div className="px-4 py-4 flex items-center gap-4 border-b border-gray-100">
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={24} />
        </button>
        <div className="flex-1 h-3 bg-gray-200 rounded-full overflow-hidden">
            <div 
                className="h-full bg-green-500 transition-all duration-500 ease-out"
                style={{ width: `${progressPercent}%` }}
            />
        </div>
        <div className="flex items-center text-red-500 font-bold">
            <Heart size={20} className="fill-red-500 mr-1" />
            {currentHearts}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6 pb-40">
        <h2 className="text-2xl font-black text-gray-800 mb-2">{currentQ.text}</h2>
        {renderContent()}
      </div>

      {/* Footer */}
      <div className={`
        fixed bottom-0 w-full p-4 border-t transition-colors duration-300 pb-safe
        ${isChecked ? (isCorrect ? 'bg-green-100 border-green-200' : 'bg-red-100 border-red-200') : 'bg-white border-gray-200'}
      `}>
        <div className="max-w-md mx-auto">
            {isChecked && (
                <div className="mb-4 flex gap-3 animate-in fade-in slide-in-from-bottom-2">
                    <div className={`p-1 rounded-full h-fit ${isCorrect ? 'bg-white text-green-500' : 'bg-white text-red-500'}`}>
                        {isCorrect ? <CheckCircle size={24} /> : <XCircle size={24} />}
                    </div>
                    <div>
                        <h3 className={`font-black text-lg ${isCorrect ? 'text-green-800' : 'text-red-800'}`}>
                            {isCorrect ? 'Excellent!' : 'Not quite right'}
                        </h3>
                        <p className={`text-sm ${isCorrect ? 'text-green-700' : 'text-red-700'}`}>
                            {feedback || (isCorrect ? "Great job!" : "Correct answer shown above.")}
                        </p>
                    </div>
                </div>
            )}
            
            <button
                onClick={isChecked ? handleNext : handleCheck}
                disabled={!selectedOption && selectedMulti.length === 0 && Object.keys(clozeState).length === 0 && !isChecked && currentQ.type !== QuestionType.MATCHING}
                className={`
                    w-full py-3.5 rounded-xl font-black text-white uppercase tracking-wide text-sm shadow-sm
                    transition-all active:scale-95 active:shadow-none
                    ${isChecked 
                        ? (isCorrect ? 'bg-green-500 border-b-4 border-green-700' : 'bg-red-500 border-b-4 border-red-700') 
                        : 'bg-green-500 border-b-4 border-green-700'
                    }
                    ${(!selectedOption && selectedMulti.length === 0 && Object.keys(clozeState).length === 0 && !isChecked && currentQ.type !== QuestionType.MATCHING) ? 'opacity-50 cursor-not-allowed border-gray-400 bg-gray-300 text-gray-500' : ''}
                `}
            >
                {isChecked ? (isCorrect ? 'Continue' : 'Exit Lesson') : 'Check'}
            </button>
        </div>
      </div>
    </div>
  );
};

export default LessonView;

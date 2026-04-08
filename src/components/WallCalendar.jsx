import React, { useState, useEffect, useRef } from 'react';
import { 
  format, 
  addMonths, 
  subMonths, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  eachDayOfInterval, 
  isSameMonth, 
  isSameDay, 
  isToday, 
  isWithinInterval,
  isBefore,
  parseISO
} from 'date-fns';
import { ChevronLeft, ChevronRight, Camera } from 'lucide-react';

const DEFAULT_IMAGE = "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&q=80&w=1000";

const WallCalendar = () => {
  // --- State ---
  const [currentDate, setCurrentDate] = useState(new Date());
  const [rangeStart, setRangeStart] = useState(null);
  const [rangeEnd, setRangeEnd] = useState(null);
  const [hoverDay, setHoverDay] = useState(null);
  const [notes, setNotes] = useState(() => {
    const saved = localStorage.getItem('calendar_notes');
    return saved ? JSON.parse(saved) : {};
  });
  const [heroImage, setHeroImage] = useState(() => {
    return localStorage.getItem('calendar_hero') || DEFAULT_IMAGE;
  });

  const fileInputRef = useRef(null);
  const monthKey = format(currentDate, 'yyyy-MM');

  // --- Persistence ---
  useEffect(() => {
    localStorage.setItem('calendar_notes', JSON.stringify(notes));
  }, [notes]);

  useEffect(() => {
    localStorage.setItem('calendar_hero', heroImage);
  }, [heroImage]);

  // --- Logic ---
  const handlePrevMonth = () => {
    setCurrentDate(subMonths(currentDate, 1));
    setRangeStart(null);
    setRangeEnd(null);
  };

  const handleNextMonth = () => {
    setCurrentDate(addMonths(currentDate, 1));
    setRangeStart(null);
    setRangeEnd(null);
  };

  const onDayClick = (day) => {
    if (!isSameMonth(day, currentDate)) return;

    if (!rangeStart || (rangeStart && rangeEnd)) {
      setRangeStart(day);
      setRangeEnd(null);
    } else {
      if (isBefore(day, rangeStart)) {
        setRangeEnd(rangeStart);
        setRangeStart(day);
      } else {
        setRangeEnd(day);
      }
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setHeroImage(reader.result);
      reader.readAsDataURL(file);
    }
  };

  // --- Grid Generation ---
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart, { weekStartsOn: 1 });
  const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const calendarDays = eachDayOfInterval({ start: startDate, end: endDate });

  const getDayClass = (day) => {
    const isCurrentMonth = isSameMonth(day, currentDate);
    if (!isCurrentMonth) return "text-gray-300 cursor-default";

    const isStart = rangeStart && isSameDay(day, rangeStart);
    const isEnd = rangeEnd && isSameDay(day, rangeEnd);
    const isSelected = rangeStart && rangeEnd && isWithinInterval(day, { start: rangeStart, end: rangeEnd });
    const isHoverRange = rangeStart && !rangeEnd && hoverDay && 
      ((isBefore(rangeStart, hoverDay) && isWithinInterval(day, { start: rangeStart, end: hoverDay })) ||
       (isBefore(hoverDay, rangeStart) && isWithinInterval(day, { start: hoverDay, end: rangeStart })));

    let classes = "relative h-10 w-full flex items-center justify-center cursor-pointer transition-colors ";
    
    if (isStart || isEnd) classes += "bg-blue-500 text-white rounded-full z-10";
    else if (isSelected || isHoverRange) {
      classes += "bg-blue-100 ";
      if (isSameDay(day, rangeStart) || (isHoverRange && isSameDay(day, rangeStart))) classes += "rounded-l-full";
      if (isSameDay(day, rangeEnd) || (isHoverRange && isSameDay(day, hoverDay))) classes += "rounded-r-full";
    }
    else classes += "hover:bg-blue-50";

    const dayOfWeek = day.getDay();
    if ((dayOfWeek === 0 || dayOfWeek === 6) && !isStart && !isEnd) classes += " text-blue-500 font-medium";
    if (isToday(day)) classes += " underline decoration-2 underline-offset-4 font-bold";

    return classes;
  };

  return (
    <div className="max-w-[480px] w-full bg-white rounded-2xl shadow-2xl overflow-hidden font-sans relative">
      {/* Decorative Spiral */}
      <div className="absolute top-0 left-0 w-full h-6 flex justify-around px-8 z-20">
        {[...Array(10)].map((_, i) => (
          <div key={i} className="w-3 h-6 bg-gray-400 rounded-full border-2 border-white -mt-3 shadow-sm" />
        ))}
      </div>

      {/* Top Panel: Hero Image */}
      <div className="relative h-64 overflow-hidden">
        <img src={heroImage} alt="Hero" className="w-full h-full object-cover" />
        
        {/* Blue Chevron Overlay */}
        <div 
          className="absolute bottom-0 right-0 bg-blue-600 text-white p-6 pl-12 flex flex-col items-end"
          style={{ clipPath: 'polygon(20% 0, 100% 0, 100% 100%, 0% 100%)' }}
        >
          <div className="flex items-center gap-2 mb-1">
            <button onClick={handlePrevMonth} className="hover:bg-blue-700 p-1 rounded-full transition-colors"><ChevronLeft size={20}/></button>
            <span className="text-2xl font-black uppercase tracking-tighter">{format(currentDate, 'MMMM')}</span>
            <button onClick={handleNextMonth} className="hover:bg-blue-700 p-1 rounded-full transition-colors"><ChevronRight size={20}/></button>
          </div>
          <span className="text-xl font-light opacity-80 leading-none">{format(currentDate, 'yyyy')}</span>
        </div>

        <button 
          onClick={() => fileInputRef.current?.click()}
          className="absolute bottom-4 left-4 p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/40 transition-all"
        >
          <Camera size={20} />
        </button>
        <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageUpload} />
      </div>

      {/* Bottom Panel */}
      <div className="p-6 flex flex-col md:flex-row gap-8">
        {/* Notes Section */}
        <div className="flex-1 order-2 md:order-1">
          <h3 className="text-[10px] uppercase tracking-widest text-gray-400 font-bold mb-2">Notes</h3>
          <div className="relative">
            <textarea
              className="w-full h-32 p-0 bg-transparent border-none focus:ring-0 resize-none leading-6 relative z-10"
              placeholder={`Add notes for ${format(currentDate, 'MMMM')}...`}
              value={notes[monthKey] || ''}
              onChange={(e) => setNotes({...notes, [monthKey]: e.target.value})}
              style={{
                backgroundImage: 'repeating-linear-gradient(transparent, transparent 23px, #e5e7eb 23px, #e5e7eb 24px)',
                backgroundAttachment: 'local'
              }}
            />
          </div>
          {rangeStart && (
            <div className="mt-4 inline-block px-3 py-1 bg-blue-50 text-blue-600 text-xs rounded-full font-medium">
              Selected: {format(rangeStart, 'MMM d')} {rangeEnd ? `– ${format(rangeEnd, 'MMM d')}` : ''}
            </div>
          )}
          <button 
            onClick={() => setCurrentDate(new Date())}
            className="mt-4 block text-[10px] uppercase font-bold text-blue-500 hover:text-blue-700"
          >
            Today
          </button>
        </div>

        {/* Calendar Grid */}
        <div className="flex-[1.5] order-1 md:order-2">
          <div className="grid grid-cols-7 mb-2">
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
              <div key={i} className={`text-center text-[10px] font-black ${i > 4 ? 'text-blue-500' : 'text-gray-800'}`}>
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-y-1">
            {calendarDays.map((day, i) => (
              <div 
                key={i} 
                className={getDayClass(day)}
                onClick={() => onDayClick(day)}
                onMouseEnter={() => setHoverDay(day)}
                onMouseLeave={() => setHoverDay(null)}
              >
                <span className="text-sm font-medium">{format(day, 'd')}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default WallCalendar;
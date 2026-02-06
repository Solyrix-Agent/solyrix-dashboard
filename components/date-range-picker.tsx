"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Calendar, ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface DateRangePickerProps {
  dateRange: [Date, Date];
  onDateRangeChange: (range: [Date, Date]) => void;
  minDate?: Date;
  maxDate?: Date;
  className?: string;
}

const QUICK_RANGES = [
  { label: "Today", days: 0 },
  { label: "Last 7 days", days: 7 },
  { label: "Last 14 days", days: 14 },
  { label: "Last 30 days", days: 30 },
  { label: "Last 90 days", days: 90 },
];

export function DateRangePicker({
  dateRange,
  onDateRangeChange,
  minDate,
  maxDate,
  className,
}: DateRangePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [hoveredDate, setHoveredDate] = useState<Date | null>(null);
  const [selectingStart, setSelectingStart] = useState(true);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const formatDateDisplay = (date: Date) => {
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    return { daysInMonth, startingDayOfWeek, year, month };
  };

  const handleDateClick = (date: Date) => {
    if (selectingStart) {
      onDateRangeChange([date, date]);
      setSelectingStart(false);
    } else {
      if (date < dateRange[0]) {
        onDateRangeChange([date, dateRange[0]]);
      } else {
        onDateRangeChange([dateRange[0], date]);
      }
      setSelectingStart(true);
    }
  };

  const handleQuickRange = (days: number) => {
    const end = new Date();
    end.setHours(23, 59, 59, 999);
    
    const start = new Date();
    if (days === 0) {
      start.setHours(0, 0, 0, 0);
    } else {
      start.setDate(start.getDate() - days + 1);
      start.setHours(0, 0, 0, 0);
    }
    
    onDateRangeChange([start, end]);
    setSelectingStart(true);
  };

  const handleReset = () => {
    if (minDate && maxDate) {
      const start = new Date(minDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(maxDate);
      end.setHours(23, 59, 59, 999);
      onDateRangeChange([start, end]);
    }
    setSelectingStart(true);
  };

  const isDateInRange = (date: Date) => {
    if (!dateRange[0] || !dateRange[1]) return false;
    const time = date.getTime();
    return time >= dateRange[0].getTime() && time <= dateRange[1].getTime();
  };

  const isDateStart = (date: Date) => {
    return dateRange[0] && date.toDateString() === dateRange[0].toDateString();
  };

  const isDateEnd = (date: Date) => {
    return dateRange[1] && date.toDateString() === dateRange[1].toDateString();
  };

  const isDateDisabled = (date: Date) => {
    if (minDate && date < minDate) return true;
    if (maxDate && date > maxDate) return true;
    return false;
  };

  const renderCalendar = () => {
    const { daysInMonth, startingDayOfWeek, year, month } = getDaysInMonth(currentMonth);
    const days = [];

    // Empty cells for days before month starts
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(<div key={`empty-${i}`} className="h-9" />);
    }

    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      const isDisabled = isDateDisabled(date);
      const isInRange = isDateInRange(date);
      const isStart = isDateStart(date);
      const isEnd = isDateEnd(date);
      const isToday = date.toDateString() === new Date().toDateString();

      days.push(
        <button
          key={day}
          onClick={() => !isDisabled && handleDateClick(date)}
          onMouseEnter={() => setHoveredDate(date)}
          disabled={isDisabled}
          className={cn(
            "h-9 w-9 rounded-md text-sm font-normal transition-all",
            "hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed",
            isToday && !isInRange && "border border-blue-500",
            isInRange && !isStart && !isEnd && "bg-blue-50",
            (isStart || isEnd) && "bg-blue-600 text-white hover:bg-blue-700",
            isDisabled && "hover:bg-transparent"
          )}
        >
          {day}
        </button>
      );
    }

    return days;
  };

  return (
    <div className={cn("relative", className)} ref={dropdownRef}>
      <Button
        onClick={() => setIsOpen(!isOpen)}
        variant="outline"
        className="h-9 bg-white border-slate-200 hover:bg-slate-50 hover:border-slate-300 text-slate-700 font-normal"
      >
        <Calendar className="w-4 h-4 mr-2 text-slate-500" />
        <span className="text-sm">
          {dateRange[0] && dateRange[1]
            ? `${formatDateDisplay(dateRange[0])} - ${formatDateDisplay(dateRange[1])}`
            : "Select date range"}
        </span>
      </Button>

      {isOpen && (
        <div className="absolute top-11 left-0 z-50 bg-white border border-slate-200 rounded-lg shadow-xl p-4 min-w-[680px]">
          <div className="flex gap-4">
            {/* Quick ranges sidebar */}
            <div className="flex flex-col gap-1 border-r border-slate-200 pr-4 min-w-[140px]">
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                Quick Select
              </div>
              {QUICK_RANGES.map((range) => (
                <button
                  key={range.label}
                  onClick={() => handleQuickRange(range.days)}
                  className="text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 rounded-md transition-colors"
                >
                  {range.label}
                </button>
              ))}
              <div className="border-t border-slate-200 mt-2 pt-2">
                <button
                  onClick={handleReset}
                  className="text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 rounded-md transition-colors w-full"
                >
                  All time
                </button>
              </div>
            </div>

            {/* Calendar */}
            <div className="flex-1">
              {/* Month navigation */}
              <div className="flex items-center justify-between mb-4">
                <button
                  onClick={() => {
                    const newMonth = new Date(currentMonth);
                    newMonth.setMonth(newMonth.getMonth() - 1);
                    setCurrentMonth(newMonth);
                  }}
                  className="p-1 hover:bg-slate-100 rounded-md transition-colors"
                >
                  <ChevronLeft className="w-5 h-5 text-slate-600" />
                </button>
                <div className="text-sm font-semibold text-slate-900">
                  {currentMonth.toLocaleDateString("en-US", {
                    month: "long",
                    year: "numeric",
                  })}
                </div>
                <button
                  onClick={() => {
                    const newMonth = new Date(currentMonth);
                    newMonth.setMonth(newMonth.getMonth() + 1);
                    setCurrentMonth(newMonth);
                  }}
                  className="p-1 hover:bg-slate-100 rounded-md transition-colors"
                >
                  <ChevronRight className="w-5 h-5 text-slate-600" />
                </button>
              </div>

              {/* Weekday headers */}
              <div className="grid grid-cols-7 gap-1 mb-2">
                {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => (
                  <div
                    key={day}
                    className="h-9 flex items-center justify-center text-xs font-semibold text-slate-500"
                  >
                    {day}
                  </div>
                ))}
              </div>

              {/* Calendar grid */}
              <div className="grid grid-cols-7 gap-1">{renderCalendar()}</div>

              {/* Footer */}
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-200">
                <div className="text-xs text-slate-500">
                  {selectingStart ? "Select start date" : "Select end date"}
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setIsOpen(false)}
                    className="h-8 text-slate-600 hover:text-slate-900"
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => setIsOpen(false)}
                    className="h-8 bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    Apply
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';

interface ActionItem {
  label: string;
  onClick?: () => void;
  to?: string;
  icon?: React.ReactNode;
}

interface ActionSplitButtonProps {
  actions: ActionItem[];
}

export const ActionSplitButton: React.FC<ActionSplitButtonProps> = ({ actions }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (actions.length === 0) return null;
  
  if (actions.length === 1) {
    const act = actions[0];
    if (act.to) {
      return (
        <Link
          to={act.to}
          className="bg-primary hover:bg-primary-hover text-white font-semibold px-3 py-1.5 rounded text-xs transition-all inline-block select-none"
        >
          {act.label}
        </Link>
      );
    }
    return (
      <button
        onClick={act.onClick}
        className="bg-primary hover:bg-primary-hover text-white font-semibold px-3 py-1.5 rounded text-xs transition-all inline-block select-none cursor-pointer"
      >
        {act.label}
      </button>
    );
  }

  const primary = actions[0];
  const secondary = actions.slice(1);

  return (
    <div className={`relative inline-flex items-stretch font-sans text-xs ${isOpen ? 'z-50' : 'z-10'}`} ref={dropdownRef}>
      {/* Primary Action Button */}
      {primary.to ? (
        <Link
          to={primary.to}
          className="bg-primary hover:bg-primary-hover text-white font-semibold px-3 py-1.5 rounded-l border-r border-primary/60 transition-all inline-flex items-center select-none"
        >
          {primary.label}
        </Link>
      ) : (
        <button
          onClick={primary.onClick}
          className="bg-primary hover:bg-primary-hover text-white font-semibold px-3 py-1.5 rounded-l border-r border-primary/60 transition-all inline-flex items-center cursor-pointer"
        >
          {primary.label}
        </button>
      )}

      {/* Dropdown Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="bg-primary hover:bg-primary-hover text-white px-2 py-1.5 rounded-r transition-all inline-flex items-center justify-center cursor-pointer"
      >
        <ChevronDown className={`w-3.5 h-3.5 transform transition-transform duration-200 ${isOpen ? 'rotate-180' : 'rotate-0'}`} />
      </button>

      {/* Floating Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-1.5 w-40 bg-card-bg border border-border rounded-lg shadow-xl py-1 z-50 overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150">
          {secondary.map((act, idx) => {
            if (act.to) {
              return (
                <Link
                  key={idx}
                  to={act.to}
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 text-text-muted hover:bg-input-solid hover:text-text-dark transition-all text-left w-full block font-sans"
                >
                  {act.icon}
                  <span>{act.label}</span>
                </Link>
              );
            }
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  if (act.onClick) act.onClick();
                  setIsOpen(false);
                }}
                className="flex items-center gap-2 px-3 py-2 text-text-muted hover:bg-input-solid hover:text-text-dark transition-all text-left w-full cursor-pointer font-sans"
              >
                {act.icon}
                <span>{act.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

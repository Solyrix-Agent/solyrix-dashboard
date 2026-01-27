'use client';

import React from 'react';
import { Bot } from 'lucide-react';

const Header: React.FC = () => {
  return (
    <div className="mb-4 flex items-center space-x-2">
      <Bot className="w-5 h-5 text-icon-sub-600" />
      <h1 className="text-lg font-medium leading-tight text-text-strong-950">Single-Prompt Agent</h1>
    </div>
  );
};

export default Header;
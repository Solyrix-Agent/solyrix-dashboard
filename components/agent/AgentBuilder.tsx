'use client';

import React from 'react';
import Header from './Header';
import LeftPanel from './LeftPanel';
import RightPanel from './RightPanel';
import { Button } from '@/components/ui/button';

const AgentBuilder: React.FC = () => {
  return (
    <div className="flex flex-col h-full w-full flex-1 rounded-md bg-white px-5 py-4 shadow-sm border border-slate-200">
      {/* Header */}
      <Header />

      <div className="flex h-full flex-grow flex-col gap-4 overflow-hidden">
        {/* Main Content */}
        <div className="flex flex-1 w-full flex-row gap-2 overflow-hidden">
          {/* Left Panel */}
          <LeftPanel />

          {/* Right Panel */}
          <RightPanel />
        </div>
      </div>
    </div>
  );
};

export default AgentBuilder;
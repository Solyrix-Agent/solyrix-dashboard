import React from 'react';
import { Bot, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface HeaderProps {
  onCreate: () => void;
  loading: boolean;
}

const Header: React.FC<HeaderProps> = ({ onCreate, loading }) => {
  return (
    <div className="mb-4 flex items-center justify-between">
      <div className="flex items-center space-x-2">
        <Bot className="w-5 h-5 text-icon-sub-600" />
        <h1 className="text-lg font-medium leading-tight text-text-strong-950">Single-Prompt Agent</h1>
      </div>
      <Button onClick={onCreate} disabled={loading}>
        {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
        Create Agent
      </Button>
    </div>
  );
};

export default Header;
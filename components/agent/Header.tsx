import React from 'react';
import { Bot, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface HeaderProps {
  onCreate: () => void;
  loading: boolean;
  buttonText?: string;
  title?: string;
}

const Header: React.FC<HeaderProps> = ({ onCreate, loading, buttonText = "Create Agent", title = "Single-Prompt Agent" }) => {
  return (
    <div className="mb-4 flex items-center justify-between">
      <div className="flex items-center space-x-2">
        <Bot className="w-5 h-5 text-icon-sub-600" />
        <h1 className="text-lg font-medium leading-tight text-text-strong-950">{title}</h1>
      </div>
      <Button onClick={onCreate} disabled={loading}>
        {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
        {buttonText}
      </Button>
    </div>
  );
};

export default Header;
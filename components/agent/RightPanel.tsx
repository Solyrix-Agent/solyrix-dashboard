// components/AgentBuilder/RightPanel.tsx
'use client';

import React from 'react';
import {
  Grid,
  Book,
  Volume2,
  Mic,
  Phone,
  CheckSquare,
  Shield,
  Webhook,
  Link,
  MoreHorizontal,
  Plus
} from 'lucide-react';
import AccordionSection from './AccordionSection';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';

const RightPanel: React.FC = () => {
  return (
    <div className="w-[400px] h-full border-l bg-white">
      <ScrollArea className="h-full">
        <div className="p-4 flex flex-col gap-1">

          {/* Functions Section */}
          <AccordionSection
            icon={<Grid size={18} className="text-muted-foreground" />}
            title="Functions"
            defaultOpen={true}
          >
            <div className="flex flex-col gap-4">
              <div className="text-xs text-muted-foreground">
                Enable your agent with capabilities such as calendar bookings, call termination, etc.
              </div>

              <div className="flex flex-col gap-2">
                {/* Function Item */}
                <div className="flex items-center justify-between p-2 rounded-md border bg-card hover:bg-accent/50 transition-colors group">
                  <div className="flex items-center gap-3 overflow-hidden">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                      <Phone size={16} />
                    </div>
                    <div className="flex flex-col truncate">
                      <span className="text-sm font-medium truncate">end_call</span>
                      <span className="text-[10px] text-muted-foreground truncate">System Function</span>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity">
                    <MoreHorizontal size={16} />
                  </Button>
                </div>
              </div>

              <Button variant="outline" size="sm" className="w-full gap-2 border-dashed">
                <Plus size={14} />
                <span>Add Function</span>
              </Button>
            </div>
          </AccordionSection>

          <Separator className="my-2 opacity-50" />

          {/* Other Sections */}
          <AccordionSection
            icon={<Book size={18} className="text-muted-foreground" />}
            title="Knowledge Base"
          />

          <AccordionSection
            icon={<Volume2 size={18} className="text-muted-foreground" />}
            title="Speech Settings"
          />

          <AccordionSection
            icon={<Mic size={18} className="text-muted-foreground" />}
            title="Transcribing"
          />

          <div className="h-20"></div>
        </div>
      </ScrollArea>
    </div>
  );
};

export default RightPanel;
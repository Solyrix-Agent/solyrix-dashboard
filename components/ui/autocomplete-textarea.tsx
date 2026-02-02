import React, { useState, useRef, useEffect } from 'react';
import { Textarea } from './textarea';
import { cn } from '@/lib/utils';
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";


interface AutocompleteTextareaProps extends React.ComponentProps<typeof Textarea> {
    suggestions: string[];
}

export function AutocompleteTextarea({
    suggestions,
    value,
    onChange,
    className,
    ...props
}: AutocompleteTextareaProps) {
    const [open, setOpen] = useState(false);
    const [inputValue, setInputValue] = useState("");
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const [cursorPosition, setCursorPosition] = useState({ top: 0, left: 0 });
    const [triggerIndex, setTriggerIndex] = useState<number | null>(null);

    // Helper to get caret coordinates - simplistic version
    // For a robust production app, a library like 'textarea-caret' is recommended.
    // Here we will use a naive approach or just position it relative to the textarea for now to avoid installing new deps without permission.
    // Actually, let's try to just Position it at the bottom/top of the textarea when active if precise positioning is too hard without libs.
    // But users want "autocomplete", usually at cursor.
    // I will use a simple "At cursor" estimation or just floating near the text area.

    const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const newVal = e.target.value;
        const caretPos = e.target.selectionStart;

        // Check for trigger character `[` before cursor
        // We look backwards from cursor until we find `[` or whitespace/newline
        let start = -1;
        for (let i = caretPos - 1; i >= 0; i--) {
            if (newVal[i] === '[') {
                start = i;
                break;
            }
            if (/\s/.test(newVal[i])) { // Stop at whitespace
                break;
            }
        }

        if (start !== -1) {
            // We found a potential trigger.
            // Check if there is a closing `]` before cursor (meaning tag is already closed)
            const textAfterTrigger = newVal.substring(start, caretPos);
            if (!textAfterTrigger.includes(']')) {
                setTriggerIndex(start);
                setInputValue(textAfterTrigger.substring(1)); // text after [
                setOpen(true);
            } else {
                setOpen(false);
                setTriggerIndex(null);
            }
        } else {
            setOpen(false);
            setTriggerIndex(null);
        }

        if (onChange) {
            onChange(e);
        }
    };

    const handleSelect = (suggestion: string) => {
        if (triggerIndex === null || !textareaRef.current) return;

        const currentVal = (value as string) || "";
        // Replace text from triggerIndex to current cursor with the suggestion
        // Note: suggestion typically includes brackets e.g. "[happy]" or just "happy" depending on list.
        // The user provided list has brackets: "[happy]".
        // But our trigger included the open bracket `[`.
        // So we should replace `[` + query with `suggestion`. 

        // BUT checking the user request: "emotions": ["[happy]", ...]
        // If user types `[hap`, and selects `[happy]`, we should replace `[hap` with `[happy]`.

        const caretPos = textareaRef.current.selectionStart;
        const before = currentVal.substring(0, triggerIndex);
        const after = currentVal.substring(caretPos);

        const newValue = before + suggestion + after;

        // Create a synthetic event to trigger onChange
        const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")?.set;
        if (nativeInputValueSetter) {
            nativeInputValueSetter.call(textareaRef.current, newValue);
        }

        const event = new Event('input', { bubbles: true });
        textareaRef.current.dispatchEvent(event);

        // Update state manually if the parent relies on the event we just fired
        if (onChange) {
            // Create a React synthetic event (mocking it relatively well)
            const syntheticEvent = {
                ...event,
                target: textareaRef.current,
                currentTarget: textareaRef.current,
                preventDefault: () => { },
                stopPropagation: () => { },
                nativeEvent: event,
            } as unknown as React.ChangeEvent<HTMLTextAreaElement>;
            onChange(syntheticEvent);
        }

        setOpen(false);
        setTriggerIndex(null);

        // Restore focus and move cursor
        setTimeout(() => {
            if (textareaRef.current) {
                textareaRef.current.focus();
                const newCursorPos = triggerIndex + suggestion.length;
                textareaRef.current.setSelectionRange(newCursorPos, newCursorPos);
            }
        }, 0);
    };

    return (
        <div className="relative w-full">
            <Textarea
                {...props}
                value={value}
                ref={textareaRef}
                onChange={handleInput}
                className={cn("", className)}
                onKeyDown={(e) => {
                    if (open) {
                        // Let the Command component handle keys if possible, 
                        // but since Command is in a Popover, we might need to trap keys.
                        // For simplicity in this v1, checking if we can just pass through.
                        if (e.key === 'Escape') {
                            setOpen(false);
                        }
                    }
                }}
            />
            {open && (
                <div className="absolute z-50 w-full max-w-[200px] bg-popover text-popover-foreground shadow-md rounded-md border mt-1" style={{ top: "100%" }}>
                    {/* 
                Positioning note: Ideally this follows the cursor. 
                Without a library, placing it below the textarea is a safe fallback.
             */}
                    <Command className="rounded-md h-auto max-h-[200px] overflow-hidden">
                        <CommandList>
                            <CommandEmpty>No results.</CommandEmpty>
                            <CommandGroup heading="Suggestions">
                                {suggestions.map((suggestion) => {
                                    // Filter locally if needed, but Command does fuzzy search usually.
                                    // We need to ensure we strip brackets for search if user typed "hap" matching "[happy]"
                                    // The fuzzy search might work fine.
                                    if (inputValue && !suggestion.toLowerCase().includes(inputValue.toLowerCase())) return null;

                                    return (
                                        <CommandItem
                                            key={suggestion}
                                            onSelect={() => handleSelect(suggestion)}
                                            className="cursor-pointer"
                                            value={suggestion}
                                        >
                                            {suggestion}
                                        </CommandItem>
                                    );
                                })}
                            </CommandGroup>
                        </CommandList>
                    </Command>
                </div>
            )}
        </div>
    );
}

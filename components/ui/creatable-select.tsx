"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Loader2, Plus, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SelectOption } from "@/lib/iam/dropdownOptions";

type CreatableSelectProps = {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder: string;
  searchPlaceholder?: string;
  canCreate?: boolean;
  createHint?: string;
  disabled?: boolean;
  onCreate?: (label: string) => Promise<SelectOption | null> | SelectOption | null;
};

export function CreatableSelect({
  value,
  onChange,
  options,
  placeholder,
  searchPlaceholder = "Search or type a new value...",
  canCreate = false,
  createHint = "Add new value",
  disabled = false,
  onCreate,
}: CreatableSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const normalizedSearch = search.trim().toLowerCase();
  const selectedOption = options.find((option) => option.id === value);
  const visibleOptions = useMemo(() => {
    if (!normalizedSearch) return options;

    return options.filter((option) =>
      option.label.toLowerCase().includes(normalizedSearch) ||
      option.id.toLowerCase().includes(normalizedSearch) ||
      option.description?.toLowerCase().includes(normalizedSearch)
    );
  }, [normalizedSearch, options]);

  const exactMatch = options.some((option) =>
    option.id.toLowerCase() === normalizedSearch ||
    option.label.toLowerCase() === normalizedSearch
  );
  const canAddSearch = canCreate && search.trim().length > 1 && !exactMatch;

  const handleCreate = async () => {
    if (!canAddSearch) return;

    const label = search.trim();
    setCreating(true);

    try {
      const createdOption = onCreate ? await onCreate(label) : { id: label, label };
      if (createdOption) {
        onChange(createdOption.id);
        setSearch("");
        setIsOpen(false);
      }
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="relative w-full" ref={dropdownRef}>
      <button
        type="button"
        disabled={disabled}
        className={cn(
          "flex min-h-10 w-full items-center justify-between rounded-xl border border-stone-200 bg-white px-3 py-2 text-left text-sm transition hover:bg-stone-50 focus:outline-none focus:ring-2 focus:ring-stone-950/10 disabled:cursor-not-allowed disabled:opacity-60",
          isOpen && "border-stone-950 ring-2 ring-stone-950/10"
        )}
        onClick={() => setIsOpen((current) => !current)}
      >
        <span className={selectedOption || value ? "text-stone-950" : "text-stone-400"}>
          {selectedOption?.label || value || placeholder}
        </span>
        <ChevronDown size={16} className="text-stone-400" />
      </button>

      {isOpen && (
        <div className="absolute z-[130] mt-1 w-full min-w-72 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl shadow-stone-950/10">
          <div className="border-b border-stone-100 bg-[#FBFAF6] p-2">
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-2.5 text-stone-400" />
              <input
                className="w-full rounded-xl border border-stone-200 py-2 pl-8 pr-3 text-sm outline-none focus:border-stone-950"
                placeholder={searchPlaceholder}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && canAddSearch) {
                    event.preventDefault();
                    void handleCreate();
                  }
                }}
              />
            </div>
          </div>
          <div className="max-h-64 overflow-y-auto p-1">
            {visibleOptions.map((option) => (
              <button
                key={option.id}
                type="button"
                className="block w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-amber-50"
                onClick={() => {
                  onChange(option.id);
                  setIsOpen(false);
                  setSearch("");
                }}
              >
                <span className="font-semibold text-stone-950">{option.label}</span>
                {option.description && <span className="block text-xs text-stone-500">{option.description}</span>}
              </button>
            ))}
            {canAddSearch && (
              <button
                type="button"
                disabled={creating}
                className="mt-1 flex w-full items-center gap-2 rounded-xl border border-dashed border-amber-300 bg-amber-50 px-3 py-2 text-left text-sm font-semibold text-amber-950 hover:bg-amber-100 disabled:opacity-60"
                onClick={() => void handleCreate()}
              >
                {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                {createHint}: <span>&quot;{search.trim()}&quot;</span>
              </button>
            )}
            {visibleOptions.length === 0 && !canAddSearch && (
              <div className="p-3 text-center text-sm text-stone-500">No matches</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
